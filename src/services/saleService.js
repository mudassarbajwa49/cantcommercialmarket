// ============================================================
// saleService.js — Firestore sale records
// ============================================================
import {
  collection, doc, addDoc, getDocs, getDoc, updateDoc,
  query, where, orderBy, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import {
  COLLECTIONS, SHOP_STATUS, SALE_STATUS, PAYMENT_TYPE,
  LOG_ACTION, LOG_MODULE,
} from '../utils/constants';
import { updateShopStatus } from './shopService';
import { createInstallmentSchedule } from './installmentService';
import { logActivity } from './activityLogService';

/**
 * Create a sale record, update shop status, generate installments if needed.
 */
export const createSale = async (saleData, userProfile) => {
  const {
    shopId, ownerId, paymentType, downPayment, netSalePrice,
    installmentDurationMonths, installmentAmount, installmentStartDate, installmentFrequency,
  } = saleData;

  const initialReceived = Number(downPayment) || 0;
  const pending         = Number(netSalePrice) - initialReceived;

  const data = {
    ...saleData,
    receivedAmount: initialReceived,
    pendingAmount:  pending,
    saleStatus:
      initialReceived >= Number(netSalePrice)
        ? SALE_STATUS.FULLY_PAID
        : pending > 0
        ? SALE_STATUS.PENDING
        : SALE_STATUS.ACTIVE,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdBy: userProfile?.uid,
    updatedBy: userProfile?.uid,
  };

  const ref = await addDoc(collection(db, COLLECTIONS.SALES), data);
  const saleId = ref.id;

  // Update shop status → Sold
  await updateShopStatus(shopId, SHOP_STATUS.SOLD, { currentOwnerId: ownerId, saleId }, userProfile);

  // Create ownership record
  await addDoc(collection(db, COLLECTIONS.SHOP_OWNERSHIPS), {
    shopId, ownerId, saleId,
    type:      'sale',
    startDate: saleData.saleDate || serverTimestamp(),
    isActive:  true,
    createdAt: serverTimestamp(),
  });

  // Create installment schedule if payment type is Installments
  if (paymentType === PAYMENT_TYPE.INSTALLMENTS) {
    await createInstallmentSchedule({
      saleId, shopId, ownerId,
      totalAmount: Number(netSalePrice) - initialReceived,
      startDate:   installmentStartDate,
      duration:    Number(installmentDurationMonths),
      amount:      Number(installmentAmount),
      frequency:   installmentFrequency,
    });
  }

  await logActivity({
    action: LOG_ACTION.SHOP_SOLD, module: LOG_MODULE.SALE,
    recordId: saleId, newValue: saleData, performedBy: userProfile,
  });

  return saleId;
};

export const getSaleById = async (saleId) => {
  const snap = await getDoc(doc(db, COLLECTIONS.SALES, saleId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

export const getSaleByShopId = async (shopId) => {
  const snap = await getDocs(query(collection(db, COLLECTIONS.SALES), where('shopId', '==', shopId)));
  const sales = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return sales.sort((a, b) => {
    const timeA = a.createdAt?.toMillis?.() || a.createdAt || 0;
    const timeB = b.createdAt?.toMillis?.() || b.createdAt || 0;
    return timeB - timeA; // sort descending
  });
};

export const getSalesByOwnerId = async (ownerId) => {
  const snap = await getDocs(query(collection(db, COLLECTIONS.SALES), where('ownerId', '==', ownerId)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const getAllSales = async () => {
  const snap = await getDocs(query(collection(db, COLLECTIONS.SALES), orderBy('createdAt', 'desc')));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

/**
 * Recalculate and update sale received/pending from payment records.
 */
export const recalculateSaleAmounts = async (saleId) => {
  const { getPaymentsBySaleId } = await import('./paymentService');
  const payments = await getPaymentsBySaleId(saleId);
  const received = payments
    .filter((p) => p.status !== 'Reversed')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const saleSnap = await getDoc(doc(db, COLLECTIONS.SALES, saleId));
  const sale     = saleSnap.data();
  const pending  = Number(sale.netSalePrice) - received;
  const status   = received >= Number(sale.netSalePrice) ? SALE_STATUS.FULLY_PAID : SALE_STATUS.PENDING;

  await updateDoc(doc(db, COLLECTIONS.SALES, saleId), {
    receivedAmount: received,
    pendingAmount:  pending < 0 ? 0 : pending,
    saleStatus:     status,
    updatedAt:      serverTimestamp(),
  });
};
