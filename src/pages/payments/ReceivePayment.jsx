import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { getShopsByStatus, getShopById } from '../../services/shopService';
import { getSaleByShopId } from '../../services/saleService';
import { receivePayment } from '../../services/paymentService';
import { useAuth } from '../../hooks/useAuth';
import { SHOP_STATUS, SALE_STATUS } from '../../utils/constants';
import FormInput from '../../components/FormInput';
import FormSelect from '../../components/FormSelect';
import FormDatePicker from '../../components/FormDatePicker';
import ReceiptPreview from '../../components/ReceiptPreview';
import { CreditCard, Store, Banknote, Calendar, Loader2, ArrowLeft, ArrowRight, FileText } from 'lucide-react';
import toast from 'react-hot-toast';

const ReceivePayment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { userProfile } = useAuth();
  
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(true);
  const [soldShops, setSoldShops] = useState([]);
  const [preSelectedShop, setPreSelectedShop] = useState(null);
  const [activeSale, setActiveSale] = useState(null);
  const [receiptData, setReceiptData] = useState(null);
  
  const preSelectedShopId = location.state?.shopId || '';
  const preSelectedInstallmentIds = location.state?.installmentIds || [];
  const preSelectedAmount = location.state?.amount || '';

  const { register, handleSubmit, control, setValue, formState: { errors } } = useForm({
    defaultValues: {
      shopId: preSelectedShopId,
      amount: preSelectedAmount,
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMethod: 'Cash',
      bankName: '',
      chequeNo: '',
      transactionId: '',
      remarks: ''
    }
  });

  const selectedShopId = useWatch({ control, name: 'shopId' });
  const paymentMethod = useWatch({ control, name: 'paymentMethod' });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [sold, transferred] = await Promise.all([
          getShopsByStatus(SHOP_STATUS.SOLD),
          getShopsByStatus(SHOP_STATUS.TRANSFERRED)
        ]);
        const all = [...sold, ...transferred];
        setSoldShops(all);

        // If navigated from a specific shop, find it and set as selected
        if (preSelectedShopId) {
          const found = all.find(s => s.id === preSelectedShopId);
          if (found) {
            setPreSelectedShop(found);
          } else {
            // Fallback: fetch directly in case status changed
            const fetched = await getShopById(preSelectedShopId);
            if (fetched) setPreSelectedShop(fetched);
          }
        }
      } catch (err) {
        toast.error("Failed to load shops");
      } finally {
        setFetchingData(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const fetchSaleDetails = async () => {
      if (!selectedShopId) {
        setActiveSale(null);
        return;
      }
      try {
        const sales = await getSaleByShopId(selectedShopId);
        // Find the active or pending sale for this shop
        const active = sales.find(s => s.saleStatus !== SALE_STATUS.FULLY_PAID && s.saleStatus !== 'Cancelled');
        setActiveSale(active || null);
      } catch (err) {
        console.error(err);
      }
    };
    fetchSaleDetails();
  }, [selectedShopId]);

  const onSubmit = async (data) => {
    if (!activeSale) {
      toast.error("No active sale found for this shop. Cannot receive payment.");
      return;
    }
    
    setLoading(true);
    try {
      const payload = {
        shopId: data.shopId,
        saleId: activeSale.id,
        ownerId: activeSale.ownerId,
        amount: Number(data.amount),
        paymentDate: new Date(data.paymentDate),
        paymentMethod: data.paymentMethod,
        bankName: data.bankName,
        chequeNo: data.chequeNo,
        transactionId: data.transactionId,
        remarks: data.remarks,
      };

      const result = await receivePayment(payload, preSelectedInstallmentIds, userProfile);
      toast.success('Payment received successfully!');
      
      // Setup receipt data for preview
      const shop = soldShops.find(s => s.id === data.shopId);
      setReceiptData({
        receiptNo: result.receiptNo,
        paymentDate: data.paymentDate,
        shopNo: shop?.shopNo,
        ownerName: 'Sale Owner', // In a real app, fetch owner name
        amount: Number(data.amount),
        paymentMethod: data.paymentMethod,
        totalSalePrice: activeSale.netSalePrice,
        totalReceived: Number(activeSale.receivedAmount) + Number(data.amount),
        remainingBalance: Math.max(0, Number(activeSale.pendingAmount) - Number(data.amount)),
        receivedBy: userProfile.name,
        remarks: data.remarks,
        marketName: shop?.marketName,
        bankName: data.bankName,
        chequeNo: data.chequeNo,
        transactionId: data.transactionId,
      });

    } catch (err) {
      toast.error(err.message || 'Failed to process payment');
      setLoading(false);
    }
  };

  if (fetchingData) return <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary-600" /></div>;

  if (receiptData) {
    return (
      <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-8">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-success-100 text-success-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <CreditCard size={32} />
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900">Payment Successful!</h2>
          <p className="text-slate-500">Receipt <span className="font-bold text-slate-700">{receiptData.receiptNo}</span> has been generated.</p>
        </div>

        <ReceiptPreview receiptData={receiptData} />

        <div className="flex justify-center gap-4">
          <button 
            onClick={() => navigate('/payments')}
            className="px-6 py-2.5 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors shadow-sm"
          >
            Go to Ledger
          </button>
          <button 
            onClick={() => navigate(`/shops/${receiptData.shopId || activeSale?.shopId}`)}
            className="px-6 py-2.5 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors shadow-sm"
          >
            View Shop Details
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      
      {/* Header */}
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="p-2 bg-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-300 border border-slate-300 rounded-xl transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Receive Payment</h1>
          <p className="text-slate-500 text-sm font-medium">Record a new payment or installment</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden flex flex-col md:flex-row">
        
        {/* Left Side: Summary (if sale selected) */}
        <div className="w-full md:w-1/3 bg-slate-50 p-6 md:p-8 border-b md:border-b-0 md:border-r border-slate-200">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-6">Payment Summary</h3>
          
          {!activeSale ? (
            <div className="text-center py-12 text-slate-400">
              <Store size={48} className="mx-auto mb-3 opacity-20" />
              <p className="text-sm font-medium">Select a shop to view its pending balance.</p>
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in">
              <div>
                <p className="text-xs text-slate-500 font-medium mb-1">Total Sale Price</p>
                <p className="font-bold text-slate-900 text-lg">{Number(activeSale.netSalePrice).toLocaleString()} Rs.</p>
              </div>
              <div className="pt-4 border-t border-slate-200/60">
                <p className="text-xs text-slate-500 font-medium mb-1">Total Received</p>
                <p className="font-bold text-success-600 text-lg">{Number(activeSale.receivedAmount).toLocaleString()} Rs.</p>
              </div>
              <div className="pt-4 border-t border-slate-200/60">
                <p className="text-xs text-slate-500 font-medium mb-1">Total Pending</p>
                <p className="font-bold text-danger-600 text-2xl tracking-tight">{Number(activeSale.pendingAmount).toLocaleString()} Rs.</p>
              </div>
              {preSelectedInstallmentIds.length > 0 && (
                <div className="mt-4 p-3 bg-primary-50 rounded-xl border border-primary-100 text-sm text-primary-800">
                  <span className="font-bold">Note:</span> This payment will be applied to {preSelectedInstallmentIds.length} selected installment(s).
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Side: Form */}
        <div className="w-full md:w-2/3">
          <form onSubmit={handleSubmit(onSubmit)} className="divide-y divide-slate-100">
            
            <div className="p-6 md:p-8 space-y-6">
              {/* When navigated from a shop, show a locked label instead of dropdown */}
              {preSelectedShopId && preSelectedShop ? (
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-slate-700">Shop</label>
                  <div className="flex items-center gap-3 p-3 bg-slate-100 border border-slate-200 rounded-xl">
                    <Store size={18} className="text-slate-400" />
                    <span className="font-bold text-slate-800">
                      {preSelectedShop.shopCode || preSelectedShop.shopNo} — {preSelectedShop.marketName}
                    </span>
                    <span className="ml-auto text-xs text-slate-500 font-medium bg-white border border-slate-200 px-2 py-0.5 rounded-full">Auto-selected</span>
                  </div>
                </div>
              ) : (
                <FormSelect
                  id="shopId"
                  label="Select Shop (Sold Properties Only)"
                  options={soldShops.map(s => ({ value: s.id, label: `${s.shopCode || s.shopNo} — ${s.marketName}` }))}
                  leftIcon={Store}
                  error={errors.shopId}
                  {...register('shopId', { required: 'Shop selection is required' })}
                />
              )}
              
              {activeSale && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <FormInput
                      id="amount"
                      label="Payment Amount (Rs.)"
                      type="number"
                      leftIcon={Banknote}
                      error={errors.amount}
                      {...register('amount', { 
                        required: 'Amount is required',
                        min: { value: 1, message: 'Must be > 0' },
                        validate: (val) => Number(val) <= Number(activeSale.pendingAmount) || 'Amount exceeds pending balance'
                      })}
                    />
                    <FormDatePicker
                      id="paymentDate"
                      label="Payment Date"
                      error={errors.paymentDate}
                      {...register('paymentDate', { required: 'Date is required' })}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <FormSelect
                      id="paymentMethod"
                      label="Payment Method"
                      options={[
                        { value: 'Cash', label: 'Cash' },
                        { value: 'Bank Transfer', label: 'Bank Transfer' },
                        { value: 'Cheque', label: 'Cheque' },
                        { value: 'Pay Order', label: 'Pay Order' }
                      ]}
                      error={errors.paymentMethod}
                      {...register('paymentMethod', { required: 'Payment method is required' })}
                    />
                    
                    {['Bank Transfer', 'Cheque', 'Pay Order'].includes(paymentMethod) && (
                      <FormInput
                        id="bankName"
                        label="Bank Name"
                        placeholder="e.g. Meezan Bank"
                        error={errors.bankName}
                        {...register('bankName', { required: 'Bank name required for this method' })}
                      />
                    )}
                  </div>
                  
                  {['Bank Transfer'].includes(paymentMethod) && (
                    <FormInput
                      id="transactionId"
                      label="Transaction ID / Ref"
                      placeholder="e.g. IBFT-123456789"
                      {...register('transactionId')}
                    />
                  )}
                  {['Cheque', 'Pay Order'].includes(paymentMethod) && (
                    <FormInput
                      id="chequeNo"
                      label="Cheque / PO Number"
                      placeholder="e.g. 00000000"
                      {...register('chequeNo', { required: 'Number required' })}
                    />
                  )}

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Remarks (Optional)</label>
                    <textarea
                      className="block w-full rounded-xl border border-slate-300 shadow-sm focus:border-primary-500 focus:ring-4 focus:ring-primary-500/20 p-3 text-sm transition-all hover:border-slate-400 bg-white"
                      rows={2}
                      placeholder="E.g. Installment for Jan 2026..."
                      {...register('remarks')}
                    />
                  </div>
                </>
              )}
            </div>

            <div className="p-6 md:p-8 bg-slate-50 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => navigate(-1)}
                disabled={loading}
                className="px-6 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !activeSale}
                className="px-6 py-2.5 text-sm font-bold text-white bg-slate-900 border border-transparent rounded-xl hover:bg-slate-800 shadow-sm transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <FileText size={18} />}
                {loading ? 'Processing...' : 'Generate Receipt'}
              </button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
};

export default ReceivePayment;
