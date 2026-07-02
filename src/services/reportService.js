// ============================================================
// reportService.js — Fetching data for reports
// ============================================================
import { collection, getDocs, query, where, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { COLLECTIONS, SHOP_STATUS, PAYMENT_STATUS, INSTALLMENT_STATUS } from '../utils/constants';

/**
 * Helper to fetch all from a collection with simple ordering
 */
const fetchAll = async (collectionName, orderField = 'createdAt') => {
  const snap = await getDocs(query(collection(db, collectionName), orderBy(orderField, 'desc')));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};

export const getShopsReport = async (filters = {}) => {
  let q = collection(db, COLLECTIONS.SHOPS);
  
  if (filters.status && filters.status !== 'All') {
    q = query(q, where('status', '==', filters.status));
  }
  
  // Note: For complex filtering across multiple fields, Firestore requires composite indexes.
  // We'll fetch the base query and filter the rest in memory for flexibility, 
  // since market inventories are usually small enough for this.
  const snap = await getDocs(q);
  let shops = snap.docs.map(d => ({ id: d.id, ...d.data() }));

  if (filters.marketName) {
    shops = shops.filter(s => s.marketName?.toLowerCase().includes(filters.marketName.toLowerCase()));
  }
  if (filters.block) {
    shops = shops.filter(s => s.block?.toLowerCase().includes(filters.block.toLowerCase()));
  }

  // Fetch owners to attach names
  if (shops.length > 0) {
     const ownerSnap = await getDocs(collection(db, COLLECTIONS.OWNERS));
     const ownerMap = {};
     ownerSnap.docs.forEach(d => { ownerMap[d.id] = d.data().fullName; });
     
     shops = shops.map(s => ({
         ...s,
         ownerName: s.currentOwnerId ? (ownerMap[s.currentOwnerId] || 'Unknown') : '—'
     }));
  }

  return shops;
};

export const getPaymentsReport = async (filters = {}) => {
  let q = collection(db, COLLECTIONS.PAYMENTS);
  
  // Basic query
  q = query(q, orderBy('paymentDate', 'desc'));
  const snap = await getDocs(q);
  let payments = snap.docs.map(d => ({ id: d.id, ...d.data() }));

  // In-memory filters
  if (filters.startDate) {
      const start = new Date(filters.startDate);
      payments = payments.filter(p => {
          const pDate = p.paymentDate?.toDate ? p.paymentDate.toDate() : new Date(p.paymentDate);
          return pDate >= start;
      });
  }
  if (filters.endDate) {
      const end = new Date(filters.endDate);
      end.setHours(23, 59, 59, 999);
      payments = payments.filter(p => {
          const pDate = p.paymentDate?.toDate ? p.paymentDate.toDate() : new Date(p.paymentDate);
          return pDate <= end;
      });
  }
  if (filters.status && filters.status !== 'All') {
      payments = payments.filter(p => p.status === filters.status);
  }
  if (filters.paymentMethod && filters.paymentMethod !== 'All') {
      payments = payments.filter(p => p.paymentMethod === filters.paymentMethod);
  }

  // Attach shop and owner names
  if (payments.length > 0) {
      const [shopSnap, ownerSnap] = await Promise.all([
          getDocs(collection(db, COLLECTIONS.SHOPS)),
          getDocs(collection(db, COLLECTIONS.OWNERS))
      ]);
      const shopMap = {}; shopSnap.docs.forEach(d => { shopMap[d.id] = d.data().shopNo; });
      const ownerMap = {}; ownerSnap.docs.forEach(d => { ownerMap[d.id] = d.data().fullName; });
      
      payments = payments.map(p => ({
          ...p,
          shopNo: shopMap[p.shopId] || 'Unknown',
          ownerName: ownerMap[p.ownerId] || 'Unknown'
      }));
  }

  return payments;
};

export const getInstallmentsReport = async (filters = {}) => {
  // Fetch all installments and filter in memory
  const snap = await getDocs(query(collection(db, COLLECTIONS.INSTALLMENTS), orderBy('dueDate', 'asc')));
  let installments = snap.docs.map(d => ({ id: d.id, ...d.data() }));

  if (filters.status && filters.status !== 'All') {
      installments = installments.filter(i => i.status === filters.status);
  }
  if (filters.startDate) {
      const start = new Date(filters.startDate);
      installments = installments.filter(i => {
          const dDate = i.dueDate?.toDate ? i.dueDate.toDate() : new Date(i.dueDate);
          return dDate >= start;
      });
  }
  if (filters.endDate) {
      const end = new Date(filters.endDate);
      end.setHours(23, 59, 59, 999);
      installments = installments.filter(i => {
          const dDate = i.dueDate?.toDate ? i.dueDate.toDate() : new Date(i.dueDate);
          return dDate <= end;
      });
  }

  // Attach names
  if (installments.length > 0) {
      const [shopSnap, ownerSnap] = await Promise.all([
          getDocs(collection(db, COLLECTIONS.SHOPS)),
          getDocs(collection(db, COLLECTIONS.OWNERS))
      ]);
      const shopMap = {}; shopSnap.docs.forEach(d => { shopMap[d.id] = d.data().shopNo; });
      const ownerMap = {}; ownerSnap.docs.forEach(d => { ownerMap[d.id] = d.data().fullName; });
      
      installments = installments.map(i => ({
          ...i,
          shopNo: shopMap[i.shopId] || 'Unknown',
          ownerName: ownerMap[i.ownerId] || 'Unknown'
      }));
  }

  return installments;
};

export const getSalesByStatus = async (status) => {
  const q = query(collection(db, COLLECTIONS.SALES), where('status', '==', status));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};

export const getDashboardStats = async () => {
    // A simplified dashboard stats fetcher. For large datasets, consider Cloud Functions.
    const [shopsSnap, salesSnap, paymentsSnap, ownersSnap] = await Promise.all([
        getDocs(collection(db, COLLECTIONS.SHOPS)),
        getDocs(collection(db, COLLECTIONS.SALES)),
        getDocs(collection(db, COLLECTIONS.PAYMENTS)),
        getDocs(collection(db, COLLECTIONS.OWNERS))
    ]);

    const shops = shopsSnap.docs.map(d => d.data());
    const sales = salesSnap.docs.map(d => d.data());
    const payments = paymentsSnap.docs.map(d => d.data());

    const stats = {
        totalShops: shops.length,
        availableShops: shops.filter(s => s.inventoryStatus === 'available').length,
        reservedShops: shops.filter(s => s.inventoryStatus === 'reserved').length,
        // Count sold shops from sales records — more reliable than inventoryStatus field.
        // A shop sold on installments with pending balance still counts as sold.
        soldShops: (() => {
          const soldShopIds = new Set();
          sales.forEach(s => {
            if (s.saleStatus !== 'Cancelled') {
              soldShopIds.add(s.shopId);
            }
          });
          return soldShopIds.size;
        })(),
        transferredShops: shops.filter(s => s.inventoryStatus === 'transferred').length,
        
        shopsWithPending: (() => {
          const shopIds = new Set();
          sales.forEach(s => {
            if (s.saleStatus !== 'Cancelled' && s.saleStatus !== 'Transferred' && Number(s.pendingAmount) > 0) {
              shopIds.add(s.shopId);
            }
          });
          return shopIds.size;
        })(),
        
        totalSaleAmount: sales.reduce((sum, s) => sum + (Number(s.netSalePrice) || 0), 0),
        totalReceivedAmount: sales.reduce((sum, s) => sum + (Number(s.receivedAmount) || 0), 0),
        totalPendingAmount: sales.reduce((sum, s) => sum + (Number(s.pendingAmount) || 0), 0),
        
        totalOwners: ownersSnap.size,
        
        todayReceived: 0,
        thisMonthReceived: 0
    };

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const monthStr = todayStr.substring(0, 7);

    payments.forEach(p => {
        if (p.status === PAYMENT_STATUS.REVERSED) return;
        const pDate = p.paymentDate?.toDate ? p.paymentDate.toDate() : new Date(p.paymentDate);
        const dateStr = pDate.toISOString().split('T')[0];
        
        if (dateStr === todayStr) stats.todayReceived += Number(p.amount) || 0;
        if (dateStr.substring(0, 7) === monthStr) stats.thisMonthReceived += Number(p.amount) || 0;
    });

    return stats;
};
