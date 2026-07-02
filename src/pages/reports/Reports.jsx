import React, { useState, useEffect } from 'react';
import { getDashboardStats, getPaymentsReport, getSalesByStatus } from '../../services/reportService';
import { getOverdueInstallments } from '../../services/installmentService';
import { exportToExcel } from '../../utils/csvExport';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { BarChart3, Download, Banknote, Store, TrendingUp, Calendar, AlertTriangle, FileSpreadsheet } from 'lucide-react';
import LoadingSpinner from '../../components/LoadingSpinner';

const Reports = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  
  // Data for quick exports
  const [overdueInstallments, setOverdueInstallments] = useState([]);
  const [recentPayments, setRecentPayments] = useState([]);
  const [activeSales, setActiveSales] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [dashStats, overdue, payments, sales] = await Promise.all([
        getDashboardStats(),
        getOverdueInstallments(),
        getPaymentsReport(),
        getSalesByStatus('Active')
      ]);
      
      setStats(dashStats);
      setOverdueInstallments(overdue);
      setRecentPayments(payments.slice(0, 50)); // Last 50 for quick view
      setActiveSales(sales);
    } catch (err) {
      console.error("Failed to fetch reports", err);
    } finally {
      setLoading(false);
    }
  };

  const handleExportOverdue = () => {
    exportToExcel(overdueInstallments, 'overdue_installments_report');
  };

  const handleExportPayments = () => {
    exportToExcel(recentPayments, 'recent_payments_report');
  };
  
  const handleExportSales = () => {
    exportToExcel(activeSales, 'active_sales_report');
  };

  if (loading) return <LoadingSpinner fullScreen />;
  if (!stats) return <div className="p-8 text-center">Failed to load reports data.</div>;

  return (
    <div className="space-y-6 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-100 text-indigo-600 rounded-xl">
            <BarChart3 size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Reports & Analytics</h1>
            <p className="text-slate-500 text-sm font-medium">Financial insights and data exports</p>
          </div>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-success-50 text-success-600 rounded-lg">
              <Banknote size={20} />
            </div>
            <h3 className="font-bold text-slate-700">Total Collection</h3>
          </div>
          <p className="text-3xl font-extrabold text-slate-900">{formatCurrency(stats.totalReceivedAmount)}</p>
          <div className="mt-4 text-sm text-slate-500 flex justify-between border-t border-slate-100 pt-3">
            <span>This Month</span>
            <span className="font-bold text-success-600">{formatCurrency(stats.thisMonthReceived)}</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-warning-50 text-warning-600 rounded-lg">
              <TrendingUp size={20} />
            </div>
            <h3 className="font-bold text-slate-700">Pending Dues</h3>
          </div>
          <p className="text-3xl font-extrabold text-slate-900">{formatCurrency(stats.totalPendingAmount)}</p>
          <div className="mt-4 text-sm text-slate-500 flex justify-between border-t border-slate-100 pt-3">
            <span>Overdue Amount</span>
            <span className="font-bold text-danger-600">
              {formatCurrency(overdueInstallments.reduce((sum, i) => sum + Number(i.remainingAmount), 0))}
            </span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-primary-50 text-primary-600 rounded-lg">
              <Store size={20} />
            </div>
            <h3 className="font-bold text-slate-700">Property Status</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-500">Available Inventory</span>
              <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">{stats.availableShops}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-500">Sold / Transferred</span>
              <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">{stats.soldShops}</span>
            </div>
            <div className="flex justify-between items-center text-sm pt-2 border-t border-slate-100">
              <span className="text-slate-700 font-medium">Total Properties</span>
              <span className="font-bold text-primary-600">{stats.totalShops}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Exports Section */}
      <h2 className="text-xl font-bold text-slate-900 mt-8 mb-4">Quick Exports</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Overdue Report */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between hover:border-danger-300 transition-colors">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <AlertTriangle className="text-danger-500" size={24} />
              <h3 className="font-bold text-slate-800 text-lg">Defaulters List</h3>
            </div>
            <p className="text-sm text-slate-500 mb-6">
              Export a list of all currently overdue installments including owner details and amounts.
            </p>
          </div>
          <button 
            onClick={handleExportOverdue}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-danger-50 text-danger-700 font-bold rounded-xl hover:bg-danger-100 transition-colors"
          >
            <FileSpreadsheet size={18} /> Export Excel ({overdueInstallments.length})
          </button>
        </div>

        {/* Payments Report */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between hover:border-success-300 transition-colors">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <Calendar className="text-success-500" size={24} />
              <h3 className="font-bold text-slate-800 text-lg">Recent Receipts</h3>
            </div>
            <p className="text-sm text-slate-500 mb-6">
              Export the ledger of recently received payments, methods, and receipt numbers.
            </p>
          </div>
          <button 
            onClick={handleExportPayments}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-success-50 text-success-700 font-bold rounded-xl hover:bg-success-100 transition-colors"
          >
            <FileSpreadsheet size={18} /> Export Excel ({recentPayments.length})
          </button>
        </div>

        {/* Active Sales Report */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between hover:border-primary-300 transition-colors">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <Store className="text-primary-500" size={24} />
              <h3 className="font-bold text-slate-800 text-lg">Active Sales</h3>
            </div>
            <p className="text-sm text-slate-500 mb-6">
              Export all ongoing sale agreements with their total value and remaining balances.
            </p>
          </div>
          <button 
            onClick={handleExportSales}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-primary-50 text-primary-700 font-bold rounded-xl hover:bg-primary-100 transition-colors"
          >
            <FileSpreadsheet size={18} /> Export Excel ({activeSales.length})
          </button>
        </div>

      </div>

    </div>
  );
};

export default Reports;
