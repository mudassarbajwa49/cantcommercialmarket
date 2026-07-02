const { initializeApp } = require('firebase/app');
const { getFirestore, writeBatch, doc, collection, serverTimestamp, getDocs } = require('firebase/firestore');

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

const buildShop = (num) => {
  let sizeCategory, sizeShown, front, back, area, notes;
  
  if (num === 1) {
    sizeCategory = "Special / irregular";
    sizeShown = "Not specified in schedule";
    front = null; back = null; area = 2356;
    notes = "Shop schedule gives area only; front/back dimensions are not explicitly written.";
  } else if (num === 3 || num === 4) {
    sizeCategory = "Narrow 11x28";
    sizeShown = "11' x 28'";
    front = 11; back = 28; area = 308;
    notes = "Schedule group: 3-4.";
  } else if (num === 52) {
    sizeCategory = "Large 46x28";
    sizeShown = "46' x 28'";
    front = 46; back = 28; area = 1288;
    notes = "Separate shop in schedule.";
  } else if (num === 86) {
    sizeCategory = "Special / irregular";
    sizeShown = "Not specified in schedule";
    front = null; back = null; area = 1348;
    notes = "Shop schedule gives area only; front/back dimensions are not explicitly written.";
  } else if (num === 87) {
    sizeCategory = "Special / irregular";
    sizeShown = "Not specified in schedule";
    front = null; back = null; area = 1824;
    notes = "Shop schedule gives area only; front/back dimensions are not explicitly written.";
  } else if (num === 88) {
    sizeCategory = "Special / irregular";
    sizeShown = "Not specified in schedule";
    front = null; back = null; area = 2216;
    notes = "Shop schedule gives area only; front/back dimensions are not explicitly written.";
  } else {
    // Standard 12x28
    sizeCategory = "Standard 12x28";
    sizeShown = "12' x 28'";
    front = 12; back = 28; area = 336;
    notes = "Included in schedule group: 2, 5-38, 41-51, 53-85, 89-142.";
  }

  return {
    shopNo: num,
    shopCode: `SHOP-${String(num).padStart(3, '0')}`,
    marketName: "Cant Commercial Market",
    use: "Shop",
    sizeCategory,
    sizeShown,
    frontWidthFt: front,
    backDepthFt: back,
    areaAsPerScheduleSqFt: area,
    calculatedAreaSqFt: area,
    varianceSqFt: 0,
    currentOwnerName: "Cant Commercial Market",
    currentOwnerType: "owner of mareket",
    saleStatus: "unsold",
    rentStatus: "not_rented",
    inventoryStatus: "available",
    paymentStatus: "pending",
    totalPrice: null,
    paidAmount: 0,
    remainingAmount: null,
    buyerName: null,
    buyerContact: null,
    buyerCnic: null,
    tenantName: null,
    tenantContact: null,
    tenantCnic: null,
    monthlyRent: null,
    advanceAmount: null,
    agreementStartDate: null,
    agreementEndDate: null,
    documents: [],
    ownerHistory: [],
    notes,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
};

const run = async () => {
  try {
    // 1. Delete existing shops
    console.log("Deleting existing shops...");
    const existingSnap = await getDocs(collection(db, 'shops'));
    let delBatch = writeBatch(db);
    let delCount = 0;
    existingSnap.docs.forEach(docSnap => {
      delBatch.delete(docSnap.ref);
      delCount++;
    });
    await delBatch.commit();
    console.log(`Deleted ${delCount} old shops.`);

    // 2. Insert new shops
    let shopsToInsert = [];
    for (let i = 1; i <= 142; i++) {
      if (i === 39 || i === 40) continue;
      shopsToInsert.push(buildShop(i));
    }
    
    console.log(`Prepared ${shopsToInsert.length} shops for insertion.`);
    
    let insertBatch = writeBatch(db);
    let totalArea = 0;
    shopsToInsert.forEach(s => {
      totalArea += s.calculatedAreaSqFt;
      const ref = doc(collection(db, 'shops'));
      insertBatch.set(ref, s);
    });

    await insertBatch.commit();
    console.log(`Inserted 140 shops. Total Area Validation: ${totalArea} (Expected: 54336)`);

    // 3. Insert facilities
    console.log("Inserting facilities...");
    let facBatch = writeBatch(db);
    facBatch.set(doc(collection(db, 'facilities')), {
      plotNo: 39, use: "Public Toilet", sizeShown: "14' x 28'", frontWidthFt: 14, backDepthFt: 28, areaSqFt: 392,
      notes: "This is not a shop and must not be counted in shop inventory."
    });
    facBatch.set(doc(collection(db, 'facilities')), {
      plotNo: 40, use: "Masjid", sizeShown: "42' x 28'", frontWidthFt: 42, backDepthFt: 28, areaSqFt: 1176,
      notes: "This is not a shop and must not be counted in shop inventory."
    });
    await facBatch.commit();

    // 4. Insert marketSummary
    console.log("Inserting market summary...");
    await writeBatch(db).set(doc(collection(db, 'marketSummary'), 'main'), {
      marketName: "Cant Commercial Market",
      totalShops: 140,
      totalShopAreaSqFt: 54336,
      standard12x28Shops: 133,
      narrow11x28Shops: 2,
      large46x28Shops: 1,
      specialIrregularShops: 4,
      excludedPlotNumbers: [39, 40],
      excludedPlotDetails: "Public Toilet and Masjid",
      parkingAreaSqFt: 23308,
      roadsAreaSqFt: 40137,
      masjidAreaSqFt: 1176,
      publicToiletAreaSqFt: 392,
      grandTotalAreaSqFt: 119349,
      grandTotalAreaText: "21 kanal 18 marla 213 sq ft"
    }).commit();

    console.log("Seeding complete!");
    process.exit(0);
  } catch(e) {
    console.error("Error: ", e);
    process.exit(1);
  }
};

run();
