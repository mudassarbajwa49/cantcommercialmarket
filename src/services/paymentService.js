// ============================================================
// paymentService.js — Payment records and receipt generation
// ============================================================
import {
  collection, doc, addDoc, getDocs, getDoc, updateDoc,
  query, where, orderBy, serverTimestamp, getCountFromServer,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import {
  COLLECTIONS, PAYMENT_STATUS, LOG_ACTION, LOG_MODULE,
} from '../utils/constants';
import { generateReceiptNumber } from '../utils/receiptGenerator';
import { applyPaymentToInstallment } from './installmentService';
import { recalculateSaleAmounts } from './saleService';
import { logActivity } from './activityLogService';

/**
 * Generate next receipt sequence number from Firestore count.
 */
const getNextReceiptSequence = async () => {
  const snap = await getCountFromServer(collection(db, COLLECTIONS.PAYMENTS));
  return snap.data().count + 1;
};

/**
 * Receive a payment and optionally link to installment(s).
 */
export const receivePayment = async (paymentData, installmentIds = [], userProfile) => {
  const {
    shopId, saleId, ownerId, amount,
    paymentDate, paymentMethod, bankName, chequeNo, transactionId, remarks,
  } = paymentData;

  // Generate unique receipt number
  const seq       = await getNextReceiptSequence();
  const receiptNo = generateReceiptNumber(seq);

  const data = {
    receiptNo,
    shopId, saleId, ownerId,
    amount:        Number(amount),
    paymentDate:   paymentDate || serverTimestamp(),
    paymentMethod: paymentMethod || 'Cash',
    bankName:      bankName      || '',
    chequeNo:      chequeNo      || '',
    transactionId: transactionId || '',
    receivedBy:    userProfile?.name || '',
    receivedById:  userProfile?.uid  || '',
    remarks:       remarks || '',
    status:        PAYMENT_STATUS.ACTIVE,
    reversedBy:    null,
    reversedAt:    null,
    reverseReason: null,
    createdAt:     serverTimestamp(),
    createdBy:     userProfile?.uid,
    linkedInstallments: installmentIds,
  };

  const ref       = await addDoc(collection(db, COLLECTIONS.PAYMENTS), data);
  const paymentId = ref.id;

  // Save receipt record
  await addDoc(collection(db, COLLECTIONS.RECEIPTS), {
    paymentId, receiptNo, shopId, saleId, ownerId,
    amount: Number(amount),
    generatedAt: serverTimestamp(),
    generatedBy: userProfile?.uid,
  });

  // Apply to installments
  if (installmentIds.length > 0) {
    let remaining = Number(amount);
    for (const instId of installmentIds) {
      if (remaining <= 0) break;
      const instSnap = await getDoc(doc(db, COLLECTIONS.INSTALLMENTS, instId));
      if (!instSnap.exists()) continue;
      const inst = instSnap.data();
      const toPay = Math.min(remaining, inst.remainingAmount || inst.amount);
      await applyPaymentToInstallment(instId, toPay, paymentId, userProfile);
      remaining -= toPay;
    }
  }

  // Recalculate sale amounts and redistribute remaining balance across installments
  if (saleId) {
    await recalculateSaleAmounts(saleId);
    const { redistributeRemainingBalance } = await import('./installmentService');
    await redistributeRemainingBalance(saleId);
  }

  // Save edit history entry
  await addDoc(collection(db, COLLECTIONS.PAYMENT_EDIT_HISTORIES), {
    paymentId,
    action:    'created',
    amount:    Number(amount),
    performedBy: userProfile?.uid,
    performedAt: serverTimestamp(),
  });

  await logActivity({
    action: LOG_ACTION.PAYMENT_RECEIVED, module: LOG_MODULE.PAYMENT,
    recordId: paymentId, newValue: { receiptNo, amount, paymentMethod },
    performedBy: userProfile,
  });

  return { paymentId, receiptNo };
};

/**
 * Reverse a payment (Developer/Admin only). Marks as Reversed, does NOT delete.
 */
export const reversePayment = async (paymentId, reason, userProfile) => {
  const ref  = doc(db, COLLECTIONS.PAYMENTS, paymentId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Payment not found.');
  const payment = snap.data();

  await updateDoc(ref, {
    status:        PAYMENT_STATUS.REVERSED,
    reversedBy:    userProfile?.uid,
    reversedAt:    serverTimestamp(),
    reverseReason: reason,
    updatedAt:     serverTimestamp(),
  });

  // Recalculate sale
  if (payment.saleId) await recalculateSaleAmounts(payment.saleId);

  // Log history
  await addDoc(collection(db, COLLECTIONS.PAYMENT_EDIT_HISTORIES), {
    paymentId,
    action:      'reversed',
    reason,
    performedBy: userProfile?.uid,
    performedAt: serverTimestamp(),
  });

  await logActivity({
    action: LOG_ACTION.PAYMENT_REVERSED, module: LOG_MODULE.PAYMENT,
    recordId: paymentId, newValue: { status: 'Reversed', reason },
    performedBy: userProfile,
  });
};

export const getPaymentsBySaleId = async (saleId) => {
  const snap = await getDocs(query(collection(db, COLLECTIONS.PAYMENTS), where('saleId', '==', saleId)));
  const payments = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return payments.sort((a, b) => (b.createdAt?.toMillis?.() || b.createdAt || 0) - (a.createdAt?.toMillis?.() || a.createdAt || 0));
};

export const getPaymentsByShopId = async (shopId) => {
  const snap = await getDocs(query(collection(db, COLLECTIONS.PAYMENTS), where('shopId', '==', shopId)));
  const payments = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return payments.sort((a, b) => (b.createdAt?.toMillis?.() || b.createdAt || 0) - (a.createdAt?.toMillis?.() || a.createdAt || 0));
};

export const getPaymentsByOwnerId = async (ownerId) => {
  const snap = await getDocs(query(collection(db, COLLECTIONS.PAYMENTS), where('ownerId', '==', ownerId)));
  const payments = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return payments.sort((a, b) => (b.createdAt?.toMillis?.() || b.createdAt || 0) - (a.createdAt?.toMillis?.() || a.createdAt || 0));
};

export const getAllPayments = async () => {
  const snap = await getDocs(query(collection(db, COLLECTIONS.PAYMENTS), orderBy('createdAt', 'desc')));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const getPaymentById = async (paymentId) => {
  const snap = await getDoc(doc(db, COLLECTIONS.PAYMENTS, paymentId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};
