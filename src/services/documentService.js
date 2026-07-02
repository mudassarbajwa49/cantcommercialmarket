// ============================================================
// documentService.js — Firebase Storage upload & Firestore metadata
// ============================================================
import {
  collection, doc, addDoc, getDocs, getDoc, deleteDoc,
  query, where, orderBy, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import {
  COLLECTIONS, LOG_ACTION, LOG_MODULE,
  ALLOWED_FILE_TYPES, MAX_FILE_SIZE_BYTES,
} from '../utils/constants';
import { logActivity } from './activityLogService';

/**
 * Build the module path (Optional: kept for organization or metadata if needed)
 */
export const buildStoragePath = (module, relatedId, documentType, fileName) => {
  const typeSlug = documentType.toLowerCase().replace(/\s+/g, '-');
  const moduleMap = {
    owner:    `owners/${relatedId}/${typeSlug}/${fileName}`,
    shop:     `shops/${relatedId}/documents/${fileName}`,
    sale:     `sales/${relatedId}/agreements/${fileName}`,
    payment:  `payments/${relatedId}/receipts/${fileName}`,
    transfer: `transfers/${relatedId}/documents/${fileName}`,
  };
  return moduleMap[module] || `misc/${relatedId}/${fileName}`;
};

/**
 * Validate file before upload.
 */
export const validateFile = (file) => {
  if (!ALLOWED_FILE_TYPES.includes(file.type)) {
    throw new Error(`File type not allowed. Allowed types: PDF, JPG, PNG, WEBP`);
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(`File too large. Maximum size is ${MAX_FILE_SIZE_BYTES / 1024} KB for database string storage.`);
  }
};

/**
 * Convert File to Base64 String
 */
const fileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });
};

/**
 * Upload a file by converting it to Base64 and saving to Firestore.
 * @param {File}   file
 * @param {Object} meta  { documentType, relatedModule, relatedId, remarks }
 * @param {Object} userProfile
 * @param {Function} onProgress  (percent) => void
 */
export const uploadDocument = async (file, meta, userProfile, onProgress) => {
  validateFile(file);

  if (onProgress) onProgress(10); // Start

  const fileName = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
  const storagePath = buildStoragePath(meta.relatedModule, meta.relatedId, meta.documentType, fileName);

  try {
    if (onProgress) onProgress(40); // Reading...
    
    const base64String = await fileToBase64(file);
    
    if (onProgress) onProgress(70); // Saving to DB...

    const docData = {
      documentType:  meta.documentType,
      relatedModule: meta.relatedModule,
      relatedId:     meta.relatedId,
      fileName,
      originalName:  file.name,
      fileUrl:       base64String, // Store base64 directly as URL
      storagePath,   // Kept for legacy compatibility if needed
      mimeType:      file.type,
      fileSize:      file.size,
      remarks:       meta.remarks || '',
      uploadedBy:    userProfile?.uid  || '',
      uploaderName:  userProfile?.name || '',
      uploadedAt:    serverTimestamp(),
    };

    const ref = await addDoc(collection(db, COLLECTIONS.DOCUMENTS), docData);
    
    await logActivity({
      action: LOG_ACTION.DOCUMENT_UPLOADED, module: LOG_MODULE.DOCUMENT,
      recordId: ref.id, newValue: { fileName, documentType: meta.documentType },
      performedBy: userProfile,
    });
    
    if (onProgress) onProgress(100); // Done
    return { id: ref.id, ...docData };
  } catch (err) {
    console.error("String Upload Error:", err);
    throw err;
  }
};

export const getDocumentsByRelatedId = async (relatedId) => {
  const snap = await getDocs(
    query(collection(db, COLLECTIONS.DOCUMENTS), where('relatedId', '==', relatedId), orderBy('uploadedAt', 'desc'))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const getDocumentsByModule = async (relatedModule, relatedId) => {
  const snap = await getDocs(
    query(
      collection(db, COLLECTIONS.DOCUMENTS),
      where('relatedModule', '==', relatedModule),
      where('relatedId', '==', relatedId),
      orderBy('uploadedAt', 'desc')
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const deleteDocument = async (docId, storagePath, userProfile) => {
  // Delete Firestore record (storage deletion no longer needed since it's a string in the doc)
  await deleteDoc(doc(db, COLLECTIONS.DOCUMENTS, docId));
  await logActivity({
    action: LOG_ACTION.DOCUMENT_DELETED, module: LOG_MODULE.DOCUMENT,
    recordId: docId, performedBy: userProfile,
  });
};

export const getAllDocuments = async () => {
  const snap = await getDocs(query(collection(db, COLLECTIONS.DOCUMENTS), orderBy('uploadedAt', 'desc')));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};
