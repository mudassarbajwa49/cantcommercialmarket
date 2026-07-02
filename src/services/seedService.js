import { collection, addDoc, serverTimestamp, writeBatch, doc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { COLLECTIONS, SHOP_STATUS, LOG_ACTION, LOG_MODULE } from '../utils/constants';
import { logActivity } from './activityLogService';
import shopsData from '../data/shops_inventory.json';

export const seedShopInventory = async (userProfile, onProgress) => {
  // Filter out any empty rows or summary rows if present
  const validShops = shopsData.filter(row => row['Shop No.']);
  
  if (validShops.length === 0) throw new Error("No valid shop data found in JSON.");

  // Firestore batches support up to 500 operations
  const batch = writeBatch(db);
  
  validShops.forEach((row, index) => {
    const shopRef = doc(collection(db, COLLECTIONS.SHOPS));
    
    // Format the data mapping based on the Excel headers
    const shopDoc = {
      shopNumber: `S-${row['Shop No.']}`,
      category: row['Use'] || 'Shop',
      locationSide: 'Inside', // Default since it wasn't in the Excel
      dimensions: {
        length: row['Back / Depth (ft)'] ? Number(row['Back / Depth (ft)']) : 0,
        width: row['Front / Width (ft)'] ? Number(row['Front / Width (ft)']) : 0,
        totalArea: row['Calculated Area (sq ft)'] ? Number(row['Calculated Area (sq ft)']) : 0
      },
      demandedPrice: 0, // Needs to be updated manually later
      status: SHOP_STATUS.AVAILABLE,
      remarks: row['Notes / Assumptions'] || '',
      addedBy: userProfile?.uid || 'system',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    batch.set(shopRef, shopDoc);
    
    if (onProgress) {
      onProgress(Math.round(((index + 1) / validShops.length) * 100));
    }
  });

  // Commit the batch
  await batch.commit();

  // Log the activity
  await logActivity({
    action: LOG_ACTION.SHOP_ADDED,
    module: LOG_MODULE.SYSTEM,
    recordId: 'BATCH_IMPORT',
    newValue: { count: validShops.length },
    performedBy: userProfile
  });

  return validShops.length;
};
