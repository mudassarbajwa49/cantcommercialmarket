// ============================================================
// userService.js — Firestore user management (Developer only)
// ============================================================
import {
  collection, doc, getDocs, getDoc, setDoc, updateDoc,
  query, orderBy, serverTimestamp,
} from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '../firebase/config';
import { COLLECTIONS, ROLES, USER_STATUS } from '../utils/constants';
import { logActivity } from './activityLogService';
import { LOG_ACTION, LOG_MODULE } from '../utils/constants';

/**
 * Create a new user in Firebase Auth + Firestore.
 * Only Developer can call this.
 */
export const createUser = async (userData, createdByProfile) => {
  const { email, password, name, role } = userData;

  // Create in Firebase Auth
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const uid = userCredential.user.uid;

  // Save profile in Firestore
  const profile = {
    uid,
    name:      name.trim(),
    email:     email.trim().toLowerCase(),
    role:      role || ROLES.MANAGER,
    status:    USER_STATUS.ACTIVE,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdBy: createdByProfile?.uid || 'system',
  };
  await setDoc(doc(db, COLLECTIONS.USERS, uid), profile);

  await logActivity({
    action:   LOG_ACTION.USER_CREATED,
    module:   LOG_MODULE.USER,
    recordId: uid,
    newValue: { name, email, role },
    performedBy: createdByProfile,
  });

  return { id: uid, ...profile };
};

/**
 * Get all users.
 */
export const getAllUsers = async () => {
  const snap = await getDocs(query(collection(db, COLLECTIONS.USERS), orderBy('createdAt', 'desc')));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

/**
 * Get a single user by UID.
 */
export const getUserById = async (uid) => {
  const snap = await getDoc(doc(db, COLLECTIONS.USERS, uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

/**
 * Update user role (Developer only).
 */
export const updateUserRole = async (uid, newRole, updatedByProfile) => {
  const ref = doc(db, COLLECTIONS.USERS, uid);
  const prev = await getDoc(ref);
  await updateDoc(ref, { role: newRole, updatedAt: serverTimestamp() });
  await logActivity({
    action:   LOG_ACTION.USER_ROLE_CHANGED,
    module:   LOG_MODULE.USER,
    recordId: uid,
    oldValue: { role: prev.data()?.role },
    newValue: { role: newRole },
    performedBy: updatedByProfile,
  });
};

/**
 * Update user status (active/inactive/blocked). Developer only.
 */
export const updateUserStatus = async (uid, newStatus, updatedByProfile) => {
  const ref = doc(db, COLLECTIONS.USERS, uid);
  const prev = await getDoc(ref);
  await updateDoc(ref, { status: newStatus, updatedAt: serverTimestamp() });
  await logActivity({
    action:   LOG_ACTION.USER_STATUS_CHANGED,
    module:   LOG_MODULE.USER,
    recordId: uid,
    oldValue: { status: prev.data()?.status },
    newValue: { status: newStatus },
    performedBy: updatedByProfile,
  });
};

/**
 * Update user name/email.
 */
export const updateUserProfile = async (uid, updates, updatedByProfile) => {
  await updateDoc(doc(db, COLLECTIONS.USERS, uid), {
    ...updates,
    updatedAt: serverTimestamp(),
    updatedBy: updatedByProfile?.uid,
  });
};
