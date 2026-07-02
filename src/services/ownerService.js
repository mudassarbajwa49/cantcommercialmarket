// ============================================================
// ownerService.js — Firestore CRUD for owners/buyers
// ============================================================
import {
  collection, doc, addDoc, getDocs, getDoc, updateDoc,
  query, orderBy, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { COLLECTIONS, LOG_ACTION, LOG_MODULE } from '../utils/constants';
import { logActivity } from './activityLogService';

export const addOwner = async (ownerData, userProfile) => {
  const data = {
    ...ownerData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdBy: userProfile?.uid,
    updatedBy: userProfile?.uid,
  };
  const ref = await addDoc(collection(db, COLLECTIONS.OWNERS), data);
  await logActivity({ action: LOG_ACTION.OWNER_ADDED, module: LOG_MODULE.OWNER, recordId: ref.id, newValue: ownerData, performedBy: userProfile });
  return ref.id;
};

export const getAllOwners = async () => {
  const snap = await getDocs(query(collection(db, COLLECTIONS.OWNERS), orderBy('fullName', 'asc')));
  let owners = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  try {
    const salesSnap = await getDocs(collection(db, COLLECTIONS.SALES));
    const ownerShopCount = {};
    salesSnap.docs.forEach(doc => {
      const sale = doc.data();
      if (sale.saleStatus !== 'Cancelled') {
        ownerShopCount[sale.ownerId] = (ownerShopCount[sale.ownerId] || 0) + 1;
      }
    });
    owners = owners.map(o => ({
      ...o,
      totalShops: ownerShopCount[o.id] || 0
    }));
  } catch (err) {
    console.error("Failed to fetch sales for owner counts", err);
  }

  return owners;
};

export const getOwnerById = async (ownerId) => {
  const snap = await getDoc(doc(db, COLLECTIONS.OWNERS, ownerId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

export const updateOwner = async (ownerId, updates, userProfile) => {
  const ref = doc(db, COLLECTIONS.OWNERS, ownerId);
  const prev = await getDoc(ref);
  await updateDoc(ref, { ...updates, updatedAt: serverTimestamp(), updatedBy: userProfile?.uid });
  await logActivity({ action: LOG_ACTION.OWNER_EDITED, module: LOG_MODULE.OWNER, recordId: ownerId, oldValue: prev.data(), newValue: updates, performedBy: userProfile });
};

export const searchOwners = async (term) => {
  const all = await getAllOwners();
  const t = term.toLowerCase();
  return all.filter(
    (o) =>
      (o.fullName    || '').toLowerCase().includes(t) ||
      (o.fatherName  || '').toLowerCase().includes(t) ||
      (o.cnic        || '').replace(/-/g, '').includes(t.replace(/-/g, '')) ||
      (o.phoneNumber || '').includes(t) ||
      (o.alternatePhone || '').includes(t)
  );
};
