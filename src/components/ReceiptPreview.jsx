import React from 'react';
import { formatCurrency, formatDate } from '../utils/formatters';
import { generateReceiptPDF } from '../utils/pdfExport';
import { Download } from 'lucide-react';

const ReceiptPreview = ({ receiptData }) => {
  if (!receiptData) return null;

  const handleDownload = () => {
    generateReceiptPDF(receiptData, true);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm max-w-md w-full mx-auto">
      {/* Header */}
      <div className="bg-slate-900 text-white p-5 text-center relative">
        <h3 className="font-bold text-lg tracking-tight">{receiptData.marketName || 'Real Estate Market'}</h3>
        <p className="text-primary-100 text-sm mt-1">Payment Receipt</p>
      </div>

      {/* Body */}
      <div className="p-5 space-y-4">
        {/* Receipt Header Info */}
        <div className="flex justify-between items-center pb-4 border-b border-slate-100">
          <div>
            <p className="text-xs text-slate-400 font-medium uppercase">Receipt No</p>
            <p className="font-bold text-slate-800">{receiptData.receiptNo || '—'}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400 font-medium uppercase">Date</p>
            <p className="font-medium text-slate-700">{formatDate(receiptData.paymentDate)}</p>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-sm">
          <div>
            <p className="text-slate-500 text-xs">Shop No</p>
            <p className="font-medium text-slate-900">{receiptData.shopNo || '—'}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs">Owner Name</p>
            <p className="font-medium text-slate-900">{receiptData.ownerName || '—'}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs">Payment Method</p>
            <p className="font-medium text-slate-900">{receiptData.paymentMethod || 'Cash'}</p>
          </div>
          {(receiptData.bankName || receiptData.chequeNo || receiptData.transactionId) && (
            <div>
              <p className="text-slate-500 text-xs">Ref / Txn ID</p>
              <p className="font-medium text-slate-900 line-clamp-1 text-ellipsis">
                {receiptData.chequeNo || receiptData.transactionId || receiptData.bankName}
              </p>
            </div>
          )}
        </div>

        {/* Amounts Box */}
        <div className="bg-slate-50 rounded-xl p-4 mt-2 space-y-2 border border-slate-100">
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-600">Total Sale Price</span>
            <span className="font-medium text-slate-900">{formatCurrency(receiptData.totalSalePrice)}</span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-600">Total Received</span>
            <span className="font-medium text-slate-900">{formatCurrency(receiptData.totalReceived)}</span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-600">Remaining Balance</span>
            <span className="font-medium text-slate-900">{formatCurrency(receiptData.remainingBalance)}</span>
          </div>
          <div className="pt-2 mt-2 border-t border-slate-200 flex justify-between items-center">
            <span className="font-bold text-slate-800">Amount Paid</span>
            <span className="font-bold text-primary-600 text-lg">{formatCurrency(receiptData.amount)}</span>
          </div>
        </div>

        {receiptData.remarks && (
          <div className="text-sm pt-2">
            <span className="text-slate-500">Remarks: </span>
            <span className="text-slate-700 italic">{receiptData.remarks}</span>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="p-4 bg-slate-50 border-t border-slate-100">
        <button 
          onClick={handleDownload}
          className="w-full py-2.5 bg-white border border-slate-300 text-slate-700 font-medium rounded-xl hover:bg-slate-100 transition-colors flex items-center justify-center gap-2 shadow-sm"
        >
          <Download size={18} className="text-primary-600" /> Download PDF Receipt
        </button>
      </div>
    </div>
  );
};

export default ReceiptPreview;
