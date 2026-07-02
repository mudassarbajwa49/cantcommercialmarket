// ============================================================
// shopService.js — Firestore CRUD for shops
// ============================================================
import {
  collection, doc, addDoc, getDocs, getDoc, updateDoc, deleteDoc,
  query, orderBy, where, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { COLLECTIONS, SHOP_STATUS, LOG_ACTION, LOG_MODULE } from '../utils/constants';
import { logActivity } from './activityLogService';

// --- Add Shop ---
export const addShop = async (shopData, userProfile) => {
  const data = {
    ...shopData,
    inventoryStatus: SHOP_STATUS.AVAILABLE,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdBy: userProfile?.uid,
    updatedBy: userProfile?.uid,
  };
  const ref = await addDoc(collection(db, COLLECTIONS.SHOPS), data);
  await logActivity({ action: LOG_ACTION.SHOP_ADDED, module: LOG_MODULE.SHOP, recordId: ref.id, newValue: shopData, performedBy: userProfile });
  return ref.id;
};

// --- Get All Shops ---
export const getAllShops = async () => {
  const snap = await getDocs(query(collection(db, COLLECTIONS.SHOPS), orderBy('shopNo', 'asc')));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

// --- Get Shops by Status ---
export const getShopsByStatus = async (status) => {
  const snap = await getDocs(query(collection(db, COLLECTIONS.SHOPS), where('inventoryStatus', '==', status)));
  let shops = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  // Sort in memory to avoid composite index requirement
  return shops.sort((a, b) => (a.shopNo || 0) - (b.shopNo || 0));
};

// --- Get Single Shop ---
export const getShopById = async (shopId) => {
  const snap = await getDoc(doc(db, COLLECTIONS.SHOPS, shopId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

// --- Update Shop ---
export const updateShop = async (shopId, updates, userProfile) => {
  const ref = doc(db, COLLECTIONS.SHOPS, shopId);
  const prev = await getDoc(ref);
  await updateDoc(ref, { ...updates, updatedAt: serverTimestamp(), updatedBy: userProfile?.uid });
  await logActivity({ action: LOG_ACTION.SHOP_EDITED, module: LOG_MODULE.SHOP, recordId: shopId, oldValue: prev.data(), newValue: updates, performedBy: userProfile });
};

// --- Update Shop Status ---
export const updateShopStatus = async (shopId, newStatus, extras = {}, userProfile) => {
  await updateDoc(doc(db, COLLECTIONS.SHOPS, shopId), {
    inventoryStatus: newStatus,
    ...extras,
    updatedAt: serverTimestamp(),
    updatedBy: userProfile?.uid,
  });
};

// --- Soft Delete (mark as Cancelled) ---
export const cancelShop = async (shopId, userProfile) => {
  await updateShop(shopId, { inventoryStatus: SHOP_STATUS.CANCELLED }, userProfile);
};

// --- Restore Shop (mark as Available) ---
export const restoreShop = async (shopId, userProfile) => {
  await updateShop(shopId, { inventoryStatus: SHOP_STATUS.AVAILABLE }, userProfile);
};

// --- Search Shops by shopNo or marketName ---
export const searchShops = async (term) => {
  const all = await getAllShops();
  const t = term.toLowerCase();
  return all.filter(
    (s) =>
      String(s.shopCode || '').toLowerCase().includes(t) ||
      String(s.use || '').toLowerCase().includes(t) ||
      String(s.shopNo || '').toLowerCase().includes(t)
  );
};
