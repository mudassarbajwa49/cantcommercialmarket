const { initializeApp } = require('firebase/app');
const { getFirestore, writeBatch, doc, collection, serverTimestamp } = require('firebase/firestore');
const fs = require('fs');

const firebaseConfig = {
  apiKey: "AIzaSyCBkCm7xXIlfPgOLmjMVYk_ouFDE-T4jic",
  authDomain: "cantcommercialmarket.firebaseapp.com",
  projectId: "cantcommercialmarket",
  storageBucket: "cantcommercialmarket.firebasestorage.app",
  messagingSenderId: "663131045229",
  appId: "1:663131045229:web:5da5466fbd0066a9856e64"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const pushData = async () => {
  try {
    const data = JSON.parse(fs.readFileSync('./src/data/shops_inventory.json', 'utf8'));
    const validShops = data.filter(row => row['Shop No.']);
    
    console.log(`Starting upload for ${validShops.length} shops...`);
    
    const batch = writeBatch(db);
    
    validShops.forEach((row) => {
      const shopRef = doc(collection(db, 'shops'));
      batch.set(shopRef, {
        shopNumber: `S-${row['Shop No.']}`,
        category: row['Use'] || 'Shop',
        locationSide: 'Inside', 
        dimensions: {
          length: row['Back / Depth (ft)'] ? Number(row['Back / Depth (ft)']) : 0,
          width: row['Front / Width (ft)'] ? Number(row['Front / Width (ft)']) : 0,
          totalArea: row['Calculated Area (sq ft)'] ? Number(row['Calculated Area (sq ft)']) : 0
        },
        demandedPrice: 0, 
        status: 'Available',
        remarks: row['Notes / Assumptions'] || '',
        addedBy: 'system_import',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    });

    await batch.commit();
    console.log(`Successfully uploaded ${validShops.length} shops to Firestore!`);
    process.exit(0);
  } catch (err) {
    console.error("Error uploading shops:", err);
    process.exit(1);
  }
};

pushData();
