const { initializeApp } = require('firebase/app');
const { getFirestore, collection, addDoc, getDocs, query, where, writeBatch, doc } = require('firebase/firestore');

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

const fixOwner = async () => {
  try {
    console.log("Checking for 'Cant Commercial Market' owner...");
    const ownerSnap = await getDocs(query(collection(db, 'owners'), where('fullName', '==', 'Cant Commercial Market')));
    
    let marketOwnerId = null;
    if (ownerSnap.empty) {
      console.log("Market Owner not found. Creating...");
      const newOwner = await addDoc(collection(db, 'owners'), {
        fullName: 'Cant Commercial Market',
        fatherName: 'Developer',
        cnic: '00000-0000000-0',
        phoneNumber: '0000-0000000',
        createdAt: new Date(),
        updatedAt: new Date(),
        type: 'developer'
      });
      marketOwnerId = newOwner.id;
      console.log("Created Market Owner with ID:", marketOwnerId);
    } else {
      marketOwnerId = ownerSnap.docs[0].id;
      console.log("Found existing Market Owner with ID:", marketOwnerId);
    }

    console.log("Fetching all shops...");
    const shopsSnap = await getDocs(collection(db, 'shops'));
    console.log(`Found ${shopsSnap.size} shops.`);

    const batch = writeBatch(db);
    let count = 0;

    shopsSnap.docs.forEach((docSnap) => {
      const data = docSnap.data();
      // If the shop is available or unsold, ensure it belongs to the market owner explicitly in the DB schema
      if (data.inventoryStatus === 'available' || !data.currentOwnerId) {
        batch.update(doc(db, 'shops', docSnap.id), {
          currentOwnerId: marketOwnerId,
          currentOwnerName: 'Cant Commercial Market'
        });
        count++;
      }
    });

    if (count > 0) {
      console.log(`Updating ${count} shops with the default Market Owner ID...`);
      await batch.commit();
      console.log("Successfully updated all default shops!");
    } else {
      console.log("No shops needed updating.");
    }
    
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
};

fixOwner();
