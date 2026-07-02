import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { getAllShops } from '../services/shopService';
import { getAllSales } from '../services/saleService';
import { getAllOwners } from '../services/ownerService';
import { getDashboardStats } from '../services/reportService';
import { getOverdueInstallments } from '../services/installmentService';
import { getAllPayments } from '../services/paymentService';
import { getAllDocuments } from '../services/documentService';
import { getActivityLogs } from '../services/activityLogService';
import { getAllUsers } from '../services/userService';

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

const DataCacheContext = createContext(null);

export const DataCacheProvider = ({ children }) => {
  // Cache stores: { data, timestamp }
  const cache = useRef({});

  const isFresh = (key) => {
    const entry = cache.current[key];
    if (!entry) return false;
    return Date.now() - entry.timestamp < CACHE_TTL_MS;
  };

  const get = (key) => cache.current[key]?.data ?? null;

  const set = (key, data) => {
    cache.current[key] = { data, timestamp: Date.now() };
  };

  const invalidate = (key) => {
    delete cache.current[key];
  };

  const invalidateAll = () => {
    cache.current = {};
  };

  // State
  const [shops, setShops] = useState([]);
  const [sales, setSales] = useState([]);
  const [owners, setOwners] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [overdueInstallments, setOverdueInstallments] = useState([]);
  const [payments, setPayments] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [users, setUsers] = useState([]);

  // Loading States
  const [isInitializing, setIsInitializing] = useState(true);
  const [shopsLoading, setShopsLoading] = useState(false);
  const [salesLoading, setSalesLoading] = useState(false);
  const [ownersLoading, setOwnersLoading] = useState(false);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [activityLogsLoading, setActivityLogsLoading] = useState(false);
  const [usersLoading, setUsersLoading] = useState(false);

  // Fetchers
  const fetchShops = useCallback(async (force = false) => {
    if (!force && isFresh('shops')) return get('shops');
    setShopsLoading(true);
    try {
      const data = await getAllShops();
      set('shops', data);
      setShops(data);
      return data;
    } finally { setShopsLoading(false); }
  }, []);

  const fetchSales = useCallback(async (force = false) => {
    if (!force && isFresh('sales')) return get('sales');
    setSalesLoading(true);
    try {
      const data = await getAllSales();
      set('sales', data);
      setSales(data);
      return data;
    } finally { setSalesLoading(false); }
  }, []);

  const fetchOwners = useCallback(async (force = false) => {
    if (!force && isFresh('owners')) return get('owners');
    setOwnersLoading(true);
    try {
      const data = await getAllOwners();
      set('owners', data);
      setOwners(data);
      return data;
    } finally { setOwnersLoading(false); }
  }, []);

  const fetchDashboard = useCallback(async (force = false) => {
    if (!force && isFresh('dashboard')) return get('dashboard');
    setDashboardLoading(true);
    try {
      const [stats, overdue] = await Promise.all([getDashboardStats(), getOverdueInstallments()]);
      const payload = { stats, overdue };
      set('dashboard', payload);
      setDashboardStats(stats);
      setOverdueInstallments(overdue);
      return payload;
    } finally { setDashboardLoading(false); }
  }, []);

  const fetchPayments = useCallback(async (force = false) => {
    if (!force && isFresh('payments')) return get('payments');
    setPaymentsLoading(true);
    try {
      const data = await getAllPayments();
      set('payments', data);
      setPayments(data);
      return data;
    } finally { setPaymentsLoading(false); }
  }, []);

  const fetchDocuments = useCallback(async (force = false) => {
    if (!force && isFresh('documents')) return get('documents');
    setDocumentsLoading(true);
    try {
      const data = await getAllDocuments();
      set('documents', data);
      setDocuments(data);
      return data;
    } finally { setDocumentsLoading(false); }
  }, []);

  const fetchActivityLogs = useCallback(async (force = false) => {
    if (!force && isFresh('activityLogs')) return get('activityLogs');
    setActivityLogsLoading(true);
    try {
      const data = await getActivityLogs();
      set('activityLogs', data);
      setActivityLogs(data);
      return data;
    } finally { setActivityLogsLoading(false); }
  }, []);

  const fetchUsers = useCallback(async (force = false) => {
    if (!force && isFresh('users')) return get('users');
    setUsersLoading(true);
    try {
      const data = await getAllUsers();
      set('users', data);
      setUsers(data);
      return data;
    } finally { setUsersLoading(false); }
  }, []);

  // Global Initializer
  const initializeAllData = useCallback(async (force = false) => {
    if (!force && isFresh('initialized')) return;
    setIsInitializing(true);
    try {
      await Promise.all([
        fetchShops(force),
        fetchSales(force),
        fetchOwners(force),
        fetchDashboard(force),
        fetchPayments(force),
        fetchDocuments(force),
        fetchActivityLogs(force),
        fetchUsers(force)
      ]);
      set('initialized', true);
    } catch (err) {
      console.error('Failed to initialize application data', err);
    } finally {
      setIsInitializing(false);
    }
  }, [fetchShops, fetchSales, fetchOwners, fetchDashboard, fetchPayments, fetchDocuments, fetchActivityLogs, fetchUsers]);

  return (
    <DataCacheContext.Provider value={{
      isInitializing, initializeAllData,
      shops, shopsLoading, fetchShops,
      sales, salesLoading, fetchSales,
      owners, ownersLoading, fetchOwners,
      dashboardStats, overdueInstallments, dashboardLoading, fetchDashboard,
      payments, paymentsLoading, fetchPayments,
      documents, documentsLoading, fetchDocuments,
      activityLogs, activityLogsLoading, fetchActivityLogs,
      users, usersLoading, fetchUsers,
      invalidate, invalidateAll
    }}>
      {children}
    </DataCacheContext.Provider>
  );
};

export const useDataCache = () => {
  const ctx = useContext(DataCacheContext);
  if (!ctx) throw new Error('useDataCache must be used within DataCacheProvider');
  return ctx;
};
