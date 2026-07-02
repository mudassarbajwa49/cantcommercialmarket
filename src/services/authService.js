// ============================================================
// authService.js — Firebase Authentication operations
// ============================================================
import {
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { COLLECTIONS, USER_STATUS } from '../utils/constants';

/**
 * Login with email and password.
 * Also checks user status in Firestore — blocks inactive/blocked users.
 */
export const loginUser = async (email, password) => {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  const uid = userCredential.user.uid;

  // Fetch user profile from Firestore
  const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, uid));
  if (!userDoc.exists()) {
    await signOut(auth);
    throw new Error('User profile not found. Please contact the developer.');
  }

  const profile = userDoc.data();
  if (profile.status === USER_STATUS.INACTIVE) {
    await signOut(auth);
    throw new Error('Your account is inactive. Please contact the developer.');
  }
  if (profile.status === USER_STATUS.BLOCKED) {
    await signOut(auth);
    throw new Error('Your account has been blocked. Please contact the developer.');
  }

  return { user: userCredential.user, profile };
};

/**
 * Logout current user.
 */
export const logoutUser = () => signOut(auth);

/**
 * Send password reset email.
 */
export const resetPassword = (email) => sendPasswordResetEmail(auth, email);

/**
 * Get user Firestore profile by UID.
 */
export const getUserProfile = async (uid) => {
  const snap = await getDoc(doc(db, COLLECTIONS.USERS, uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

/**
 * Change current user's password (requires re-authentication).
 */
export const changePassword = async (currentPassword, newPassword) => {
  const user       = auth.currentUser;
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, newPassword);
};
