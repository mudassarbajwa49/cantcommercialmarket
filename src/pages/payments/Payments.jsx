import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useDataCache } from '../../contexts/DataCacheContext';
import { reversePayment } from '../../services/paymentService';
import { useAuth } from '../../hooks/useAuth';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { CreditCard, Download, Ban, FileSpreadsheet, Plus } from 'lucide-react';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import SearchBar from '../../components/SearchBar';
import { generateReceiptPDF } from '../../utils/pdfExport';
import { exportToExcel } from '../../utils/csvExport';
import toast from 'react-hot-toast';

const Payments = () => {
  const { payments, paymentsLoading, fetchPayments, shops, owners } = useDataCache();
  const [searchTerm, setSearchTerm] = useState('');
  const { userProfile } = useAuth();
  
  const [isReverseModalOpen, setIsReverseModalOpen] = useState(false);
  const [paymentToReverse, setPaymentToReverse] = useState(null);
  const [reverseReason, setReverseReason] = useState('');
  const [reversing, setReversing] = useState(false);



  const filteredPayments = useMemo(() => {
    // Build maps for quick lookup
    const shopMap = {};
    shops.forEach(s => { shopMap[s.id] = s.shopNo; });
    const ownerMap = {};
    owners.forEach(o => { ownerMap[o.id] = o.fullName; });

    // Enrich payments with shopNo and ownerName
    const enrichedPayments = payments.map(p => ({
      ...p,
      shopNo: shopMap[p.shopId] || 'Unknown',
      ownerName: ownerMap[p.ownerId] || 'Unknown'
    }));

    return enrichedPayments.filter(p => {
      const term = searchTerm.toLowerCase();
      return (
        p.receiptNo?.toLowerCase().includes(term) ||
        p.shopNo?.toLowerCase().includes(term) ||
        p.ownerName?.toLowerCase().includes(term)
      );
    });
  }, [payments, shops, owners, searchTerm]);

  const handleExport = () => {
    exportToExcel(filteredPayments, 'payments_report');
  };

  const downloadReceipt = (payment) => {
    // Generate a basic receipt object based on the list data
    // In a real app, you might fetch full sale details, but this is enough for reprint
    generateReceiptPDF({
      receiptNo: payment.receiptNo,
      paymentDate: payment.paymentDate?.toDate?.() || new Date(payment.paymentDate),
      shopNo: payment.shopNo,
      ownerName: payment.ownerName,
      amount: payment.amount,
      paymentMethod: payment.paymentMethod,
      receivedBy: payment.receivedBy,
      remarks: payment.remarks
    }, true);
  };

  const initiateReversal = (payment) => {
    setPaymentToReverse(payment);
    setReverseReason('');
    setIsReverseModalOpen(true);
  };

  const handleReversePayment = async () => {
    if (!reverseReason.trim()) {
      toast.error('Please provide a reason for reversal.');
      return;
    }
    setReversing(true);
    try {
      await reversePayment(paymentToReverse.id, reverseReason, userProfile);
      toast.success('Payment reversed successfully');
      setIsReverseModalOpen(false);
      fetchPayments(true); // Force refresh cache
    } catch (err) {
      toast.error(err.message || 'Failed to reverse payment');
    } finally {
      setReversing(false);
    }
  };

  const columns = [
    { header: 'Receipt No', accessor: 'receiptNo', className: 'font-bold text-primary-700' },
    { header: 'Date', render: (row) => formatDate(row.paymentDate) },
    { header: 'Shop No', accessor: 'shopNo', className: 'font-medium' },
    { header: 'Owner', accessor: 'ownerName' },
    { header: 'Amount', render: (row) => formatCurrency(row.amount), className: 'font-bold text-slate-800' },
    { header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    { 
      header: 'Action', 
      render: (row) => (
        <div className="flex items-center gap-2">
          {row.status !== 'Reversed' && (
            <>
              <button 
                onClick={() => downloadReceipt(row)}
                className="p-1.5 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                title="Download Receipt"
              >
                <Download size={18} />
              </button>
              <button 
                onClick={() => initiateReversal(row)}
                className="p-1.5 text-danger-500 hover:bg-danger-50 rounded-lg transition-colors"
                title="Reverse Payment"
              >
                <Ban size={18} />
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-success-100 text-success-600 rounded-xl">
            <CreditCard size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Payments Ledger</h1>
            <p className="text-slate-500 text-sm font-medium">All received payments and receipts</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 font-medium shadow-sm transition-all"
          >
            <FileSpreadsheet size={18} className="text-success-600" /> Export
          </button>
          <Link 
            to="/payments/receive" 
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl hover:bg-slate-800 font-bold shadow-sm hover:shadow-md transition-all"
          >
            <Plus size={18} /> Receive Payment
          </Link>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <SearchBar 
          placeholder="Search by receipt, shop, or owner..." 
          onSearch={setSearchTerm} 
        />
      </div>

      {/* Data Table */}
      <DataTable 
        columns={columns} 
        data={filteredPayments} 
        loading={paymentsLoading} 
        emptyMessage="No payments found."
      />

      {/* Reverse Modal */}
      {isReverseModalOpen && paymentToReverse && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-danger-50 text-danger-600 rounded-full">
                  <Ban size={24} />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Reverse Payment</h3>
              </div>
              <p className="text-slate-600 text-sm mb-4">
                You are about to reverse receipt <strong>{paymentToReverse.receiptNo}</strong> for <strong>{formatCurrency(paymentToReverse.amount)}</strong>. This will deduct the amount from the shop's received total and reopen any linked installments.
              </p>
              
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Reason for Reversal <span className="text-danger-500">*</span></label>
              <textarea
                className="block w-full rounded-xl border border-slate-300 shadow-sm focus:border-danger-500 focus:ring-4 focus:ring-danger-500/20 p-3 text-sm transition-all hover:border-slate-400 bg-white"
                rows={3}
                placeholder="e.g. Cheque bounced, accidental entry..."
                value={reverseReason}
                onChange={(e) => setReverseReason(e.target.value)}
              />
            </div>
            
            <div className="p-5 bg-slate-50 flex justify-end gap-3 rounded-b-2xl border-t border-slate-100">
              <button
                onClick={() => setIsReverseModalOpen(false)}
                disabled={reversing}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleReversePayment}
                disabled={reversing || !reverseReason.trim()}
                className="px-4 py-2 text-sm font-medium text-white bg-danger-600 hover:bg-danger-700 rounded-xl focus:ring-2 focus:ring-offset-2 focus:ring-danger-500 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {reversing ? 'Reversing...' : 'Confirm Reversal'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Payments;
