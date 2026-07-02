// ============================================================
// installmentService.js — Installment schedule management
// ============================================================
import {
  collection, doc, addDoc, getDocs, getDoc, updateDoc,
  query, where, orderBy, serverTimestamp, Timestamp, writeBatch
} from 'firebase/firestore';
import { db } from '../firebase/config';
import {
  COLLECTIONS, INSTALLMENT_STATUS, INSTALLMENT_FREQUENCY, LOG_ACTION, LOG_MODULE,
} from '../utils/constants';
import { logActivity } from './activityLogService';
import { addMonths, addQuarters, parseISO, isAfter } from 'date-fns';

/**
 * Generate installment schedule for a sale.
 */
export const createInstallmentSchedule = async ({
  saleId, shopId, ownerId, totalAmount, startDate, duration, amount, frequency,
}) => {
  const installments = [];
  let currentDate = typeof startDate === 'string' ? parseISO(startDate) : new Date(startDate);

  for (let i = 1; i <= duration; i++) {
    const isLast = i === duration;
    // Last installment absorbs rounding difference
    const instAmount = isLast
      ? totalAmount - amount * (duration - 1)
      : amount;

    const dueDate = new Date(currentDate);

    installments.push({
      saleId, shopId, ownerId,
      installmentNo: i,
      dueDate:       Timestamp.fromDate(dueDate),
      amount:        Number(instAmount.toFixed(2)),
      paidAmount:    0,
      remainingAmount: Number(instAmount.toFixed(2)),
      status:        INSTALLMENT_STATUS.PENDING,
      paidDate:      null,
      paymentIds:    [],
      remarks:       '',
      createdAt:     serverTimestamp(),
      updatedAt:     serverTimestamp(),
    });

    // Advance date
    if (frequency === INSTALLMENT_FREQUENCY.MONTHLY) {
      currentDate = addMonths(currentDate, 1);
    } else if (frequency === INSTALLMENT_FREQUENCY.QUARTERLY) {
      currentDate = addQuarters(currentDate, 1);
    } else {
      currentDate = addMonths(currentDate, 1); // default monthly
    }
  }

  // Batch add all installments (Firestore batches support up to 500 writes)
  const batch = writeBatch(db);
  const collRef = collection(db, COLLECTIONS.INSTALLMENTS);
  
  for (const inst of installments) {
    const docRef = doc(collRef);
    batch.set(docRef, inst);
  }
  
  await batch.commit();

  return installments.length;
};

export const getInstallmentsBySaleId = async (saleId) => {
  const snap = await getDocs(query(collection(db, COLLECTIONS.INSTALLMENTS), where('saleId', '==', saleId)));
  const installments = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return installments.sort((a, b) => (a.installmentNo || 0) - (b.installmentNo || 0));
};

export const getInstallmentsByShopId = async (shopId) => {
  const snap = await getDocs(query(collection(db, COLLECTIONS.INSTALLMENTS), where('shopId', '==', shopId)));
  const installments = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return installments.sort((a, b) => (a.installmentNo || 0) - (b.installmentNo || 0));
};

/**
 * Get all overdue installments across all shops.
 */
export const getOverdueInstallments = async () => {
  const snap = await getDocs(collection(db, COLLECTIONS.INSTALLMENTS));
  const now = new Date();
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((inst) => {
      const due = inst.dueDate?.toDate?.() || new Date(inst.dueDate);
      return isAfter(now, due) && inst.status !== INSTALLMENT_STATUS.PAID;
    });
};

/**
 * Apply a payment to an installment.
 */
export const applyPaymentToInstallment = async (installmentId, paymentAmount, paymentId, userProfile) => {
  const ref  = doc(db, COLLECTIONS.INSTALLMENTS, installmentId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;

  const inst          = snap.data();
  const newPaid       = (inst.paidAmount || 0) + paymentAmount;
  const newRemaining  = Math.max(0, inst.amount - newPaid);
  const now           = new Date();

  let status;
  if (newPaid >= inst.amount) {
    status = INSTALLMENT_STATUS.PAID;
  } else if (newPaid > 0) {
    status = INSTALLMENT_STATUS.PARTIAL_PAID;
  } else {
    status = isAfter(now, inst.dueDate?.toDate?.() || new Date(inst.dueDate))
      ? INSTALLMENT_STATUS.OVERDUE
      : INSTALLMENT_STATUS.PENDING;
  }

  await updateDoc(ref, {
    paidAmount:      newPaid,
    remainingAmount: newRemaining,
    status,
    paidDate:        status === INSTALLMENT_STATUS.PAID ? serverTimestamp() : inst.paidDate,
    paymentIds:      [...(inst.paymentIds || []), paymentId],
    updatedAt:       serverTimestamp(),
  });

  await logActivity({
    action: LOG_ACTION.INSTALLMENT_UPDATED, module: LOG_MODULE.INSTALLMENT,
    recordId: installmentId, newValue: { paidAmount: newPaid, status },
    performedBy: userProfile,
  });
};

/**
 * Auto-update overdue statuses for a sale's installments.
 */
export const refreshInstallmentStatuses = async (saleId) => {
  const installments = await getInstallmentsBySaleId(saleId);
  const now = new Date();
  for (const inst of installments) {
    if (inst.status === INSTALLMENT_STATUS.PAID) continue;
    const due = inst.dueDate?.toDate?.() || new Date(inst.dueDate);
    if (isAfter(now, due) && inst.status !== INSTALLMENT_STATUS.PARTIAL_PAID && inst.paidAmount < inst.amount) {
      await updateDoc(doc(db, COLLECTIONS.INSTALLMENTS, inst.id), {
        status:    INSTALLMENT_STATUS.OVERDUE,
        updatedAt: serverTimestamp(),
      });
    }
  }
};

/**
 * Redistribute the sale's remaining balance equally across all unpaid installments.
 * If the sale is fully paid (pendingAmount <= 0), all remaining installments are auto-marked Paid.
 */
export const redistributeRemainingBalance = async (saleId) => {
  const { recalculateSaleAmounts } = await import('./saleService');
  await recalculateSaleAmounts(saleId);
  
  const saleSnap = await getDoc(doc(db, COLLECTIONS.SALES, saleId));
  if (!saleSnap.exists()) return;
  const sale = saleSnap.data();

  const installments = await getInstallmentsBySaleId(saleId);
  const activeInsts = installments.filter(i => i.status !== INSTALLMENT_STATUS.PAID && i.status !== 'Cancelled');
  
  if (activeInsts.length === 0) return;

  const batch = writeBatch(db);

  // --- FULLY PAID: mark all remaining installments as Paid ---
  if (Number(sale.pendingAmount) <= 0) {
    for (const inst of activeInsts) {
      const instRef = doc(db, COLLECTIONS.INSTALLMENTS, inst.id);
      batch.update(instRef, {
        status:          INSTALLMENT_STATUS.PAID,
        remainingAmount: 0,
        paidDate:        serverTimestamp(),
        updatedAt:       serverTimestamp(),
      });
    }
    await batch.commit();
    return;
  }

  // --- PARTIAL: redistribute remaining balance equally ---
  const newRemainingPerInst = sale.pendingAmount / activeInsts.length;

  for (const inst of activeInsts) {
    const instRef = doc(db, COLLECTIONS.INSTALLMENTS, inst.id);
    const newAmount = (inst.paidAmount || 0) + newRemainingPerInst;
    batch.update(instRef, {
      remainingAmount: Number(newRemainingPerInst.toFixed(2)),
      amount:          Number(newAmount.toFixed(2)),
      updatedAt:       serverTimestamp(),
    });
  }
  await batch.commit();
};
