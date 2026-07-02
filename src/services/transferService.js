// ============================================================
// transferService.js — Ownership transfer management
// ============================================================
import {
  collection, doc, addDoc, getDocs, getDoc, updateDoc,
  query, where, orderBy, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { COLLECTIONS, SHOP_STATUS, LOG_ACTION, LOG_MODULE } from '../utils/constants';
import { logActivity } from './activityLogService';

/**
 * Transfer shop ownership from old owner to new owner.
 * Preserves full history.
 */
export const transferOwnership = async (transferData, userProfile) => {
  const { 
    shopId, oldOwnerId, newOwnerId, transferDate, transferFee, paymentStatus, remarks, documentIds,
    netSalePrice, downPayment, paymentType, installmentDurationMonths, installmentAmount, installmentStartDate, installmentFrequency
  } = transferData;

  const { getSaleByShopId, createSale } = await import('./saleService');

  // 1. Mark old active sale as TRANSFERRED
  const oldSales = await getSaleByShopId(shopId);
  const activeSale = oldSales.find(s => s.saleStatus !== 'Cancelled' && s.saleStatus !== 'Transferred');
  if (activeSale) {
    await updateDoc(doc(db, COLLECTIONS.SALES, activeSale.id), {
      saleStatus: 'Transferred',
      updatedAt: serverTimestamp(),
      updatedBy: userProfile?.uid
    });
  }

  // 2. Create transfer record (historical tracking)
  const data = {
    shopId, oldOwnerId, newOwnerId,
    transferDate: transferDate || serverTimestamp(),
    transferFee:  Number(transferFee) || 0,
    paymentStatus: paymentStatus || 'Not Applicable',
    remarks:       remarks || '',
    documentIds:   documentIds || [],
    createdBy:     userProfile?.uid,
    createdAt:     serverTimestamp(),
  };
  const ref        = await addDoc(collection(db, COLLECTIONS.OWNERSHIP_TRANSFERS), data);
  const transferId = ref.id;

  // 3. Deactivate old ownership record
  const oldOwnershipSnap = await getDocs(
    query(collection(db, COLLECTIONS.SHOP_OWNERSHIPS), where('shopId', '==', shopId), where('isActive', '==', true))
  );
  for (const d of oldOwnershipSnap.docs) {
    await updateDoc(d.ref, { isActive: false, endDate: serverTimestamp() });
  }

  // 4. Create new Sale (handles SHOP_OWNERSHIPS, Installments, and Shop inventoryStatus update)
  await createSale({
    shopId,
    ownerId: newOwnerId,
    saleDate: transferDate,
    netSalePrice,
    downPayment,
    paymentType,
    installmentDurationMonths,
    installmentAmount,
    installmentStartDate,
    installmentFrequency
  }, userProfile);

  await logActivity({
    action: LOG_ACTION.OWNER_TRANSFERRED, module: LOG_MODULE.TRANSFER,
    recordId: transferId, newValue: { shopId, oldOwnerId, newOwnerId, transferFee, netSalePrice },
    performedBy: userProfile,
  });

  // Re-update inventory status to Transferred specifically just so reports see it as a transfer
  await updateDoc(doc(db, COLLECTIONS.SHOPS, shopId), {
    inventoryStatus: SHOP_STATUS.TRANSFERRED
  });

  return transferId;
};

export const getTransfersByShopId = async (shopId) => {
  const snap = await getDocs(
    query(collection(db, COLLECTIONS.OWNERSHIP_TRANSFERS), where('shopId', '==', shopId), orderBy('createdAt', 'desc'))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const getAllTransfers = async () => {
  const snap = await getDocs(query(collection(db, COLLECTIONS.OWNERSHIP_TRANSFERS), orderBy('createdAt', 'desc')));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const getOwnershipHistoryByShopId = async (shopId) => {
  const snap = await getDocs(
    query(collection(db, COLLECTIONS.SHOP_OWNERSHIPS), where('shopId', '==', shopId), orderBy('startDate', 'desc'))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};
