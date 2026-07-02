// ============================================================
// activityLogService.js — Log all important actions
// ============================================================
import { collection, addDoc, getDocs, query, orderBy, limit, where, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { COLLECTIONS } from '../utils/constants';

/**
 * Log an activity entry.
 * @param {Object} params
 * @param {string} params.action       - LOG_ACTION constant
 * @param {string} params.module       - LOG_MODULE constant
 * @param {string} params.recordId     - ID of the affected record
 * @param {Object} params.oldValue     - Previous value (optional)
 * @param {Object} params.newValue     - New value (optional)
 * @param {Object} params.performedBy  - User profile { uid, name, email, role }
 * @param {string} params.notes        - Extra notes (optional)
 */
export const logActivity = async ({
  action,
  module,
  recordId = '',
  oldValue = null,
  newValue = null,
  performedBy = null,
  notes = '',
}) => {
  try {
    await addDoc(collection(db, COLLECTIONS.ACTIVITY_LOGS), {
      action,
      module,
      recordId,
      oldValue:  oldValue  ? JSON.stringify(oldValue)  : null,
      newValue:  newValue  ? JSON.stringify(newValue)  : null,
      userId:    performedBy?.uid   || 'system',
      userName:  performedBy?.name  || 'System',
      userEmail: performedBy?.email || '',
      role:      performedBy?.role  || '',
      notes,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    // Never let logging failures crash the app
    console.warn('[ActivityLog] Failed to log activity:', err.message);
  }
};

/**
 * Get all activity logs (paginated, most recent first).
 */
export const getActivityLogs = async (limitCount = 200) => {
  const snap = await getDocs(
    query(collection(db, COLLECTIONS.ACTIVITY_LOGS), orderBy('createdAt', 'desc'), limit(limitCount))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

/**
 * Get activity logs for a specific module/recordId.
 */
export const getActivityLogsForRecord = async (recordId) => {
  const snap = await getDocs(
    query(
      collection(db, COLLECTIONS.ACTIVITY_LOGS),
      where('recordId', '==', recordId),
      orderBy('createdAt', 'desc')
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

/**
 * Log a technical/system-level event (Developer-only view).
 */
export const logTechnical = async (message, data = {}, performedBy = null) => {
  try {
    await addDoc(collection(db, COLLECTIONS.TECHNICAL_LOGS), {
      message,
      data: JSON.stringify(data),
      userId:   performedBy?.uid   || 'system',
      userName: performedBy?.name  || 'System',
      role:     performedBy?.role  || '',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('[TechnicalLog] Failed:', err.message);
  }
};
