import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { getAllShops } from '../services/shopService';
import { getAllSales } from '../services/saleService';
import { getAllOwners } from '../services/ownerService';
import { getDashboardStats } from '../services/reportService';
import { getOverdueInstallments } from '../services/installmentService';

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

  // ---- Shops ----
  const [shops, setShops] = useState([]);
  const [shopsLoading, setShopsLoading] = useState(false);

  const fetchShops = useCallback(async (force = false) => {
    if (!force && isFresh('shops')) {
      setShops(get('shops'));
      return get('shops');
    }
    setShopsLoading(true);
    try {
      const data = await getAllShops();
      set('shops', data);
      setShops(data);
      return data;
    } finally {
      setShopsLoading(false);
    }
  }, []);

  // ---- Sales ----
  const [sales, setSales] = useState([]);
  const [salesLoading, setSalesLoading] = useState(false);

  const fetchSales = useCallback(async (force = false) => {
    if (!force && isFresh('sales')) {
      setSales(get('sales'));
      return get('sales');
    }
    setSalesLoading(true);
    try {
      const data = await getAllSales();
      set('sales', data);
      setSales(data);
      return data;
    } finally {
      setSalesLoading(false);
    }
  }, []);

  // ---- Owners ----
  const [owners, setOwners] = useState([]);
  const [ownersLoading, setOwnersLoading] = useState(false);

  const fetchOwners = useCallback(async (force = false) => {
    if (!force && isFresh('owners')) {
      setOwners(get('owners'));
      return get('owners');
    }
    setOwnersLoading(true);
    try {
      const data = await getAllOwners();
      set('owners', data);
      setOwners(data);
      return data;
    } finally {
      setOwnersLoading(false);
    }
  }, []);

  // ---- Dashboard Stats ----
  const [dashboardStats, setDashboardStats] = useState(null);
  const [overdueInstallments, setOverdueInstallments] = useState([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  const fetchDashboard = useCallback(async (force = false) => {
    if (!force && isFresh('dashboard')) {
      const cached = get('dashboard');
      setDashboardStats(cached.stats);
      setOverdueInstallments(cached.overdue);
      return cached;
    }
    setDashboardLoading(true);
    try {
      const [stats, overdue] = await Promise.all([
        getDashboardStats(),
        getOverdueInstallments()
      ]);
      const payload = { stats, overdue };
      set('dashboard', payload);
      setDashboardStats(stats);
      setOverdueInstallments(overdue);
      return payload;
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  return (
    <DataCacheContext.Provider value={{
      // Shops
      shops, shopsLoading, fetchShops,
      // Sales
      sales, salesLoading, fetchSales,
      // Owners
      owners, ownersLoading, fetchOwners,
      // Dashboard
      dashboardStats, overdueInstallments, dashboardLoading, fetchDashboard,
      // Cache control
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
