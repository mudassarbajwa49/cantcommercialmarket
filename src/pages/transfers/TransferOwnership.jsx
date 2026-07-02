import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { getShopsByStatus } from '../../services/shopService';
import { getAllOwners, getOwnerById } from '../../services/ownerService';
import { transferOwnership } from '../../services/transferService';
import { uploadDocument } from '../../services/documentService';
import { useAuth } from '../../hooks/useAuth';
import { SHOP_STATUS, SALE_STATUS, PAYMENT_TYPE, INSTALLMENT_FREQUENCY } from '../../utils/constants';
import FormInput from '../../components/FormInput';
import FormSelect from '../../components/FormSelect';
import FormDatePicker from '../../components/FormDatePicker';
import FileUpload from '../../components/FileUpload';
import { ArrowRightLeft, Store, User, Banknote, Calendar, FileText, Loader2, ArrowLeft, CheckCircle2, Calculator } from 'lucide-react';
import toast from 'react-hot-toast';
import { getSaleByShopId } from '../../services/saleService';
import { formatCurrency } from '../../utils/formatters';

const TransferOwnership = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { userProfile } = useAuth();
  
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(true);
  
  const [shops, setShops] = useState([]);
  const [owners, setOwners] = useState([]);
  
  const [selectedShopData, setSelectedShopData] = useState(null);
  const [oldOwnerData, setOldOwnerData] = useState(null);
  const [activeSale, setActiveSale] = useState(null);
  const [documentFile, setDocumentFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const preSelectedShopId = location.state?.shopId || '';

  const { register, handleSubmit, control, setValue, formState: { errors } } = useForm({
    defaultValues: {
      shopId: preSelectedShopId,
      newOwnerId: '',
      transferFee: '0',
      paymentStatus: 'Not Applicable',
      transferDate: new Date().toISOString().split('T')[0],
      remarks: '',
      netSalePrice: '',
      downPayment: '',
      paymentType: PAYMENT_TYPE.FULL,
      installmentDurationMonths: 12,
      installmentFrequency: INSTALLMENT_FREQUENCY.MONTHLY,
      installmentStartDate: '',
    }
  });

  const selectedShopId = useWatch({ control, name: 'shopId' });
  const selectedNewOwnerId = useWatch({ control, name: 'newOwnerId' });
  const paymentType = useWatch({ control, name: 'paymentType' });
  const netSalePrice = useWatch({ control, name: 'netSalePrice' });
  const downPayment = useWatch({ control, name: 'downPayment' });
  const duration = useWatch({ control, name: 'installmentDurationMonths' });
  const frequency = useWatch({ control, name: 'installmentFrequency' });

  const calculateInstallmentAmount = () => {
    const net = Number(netSalePrice) || 0;
    const down = Number(downPayment) || 0;
    const dur = Number(duration) || 1;
    if (net <= down) return 0;
    const remaining = net - down;
    let numPayments = dur;
    if (frequency === INSTALLMENT_FREQUENCY.QUARTERLY) {
      numPayments = Math.max(1, Math.floor(dur / 3));
    }
    return (remaining / numPayments).toFixed(2);
  };

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [sold, transferred, reserved, allOwners] = await Promise.all([
          getShopsByStatus(SHOP_STATUS.SOLD),
          getShopsByStatus(SHOP_STATUS.TRANSFERRED),
          getShopsByStatus(SHOP_STATUS.RESERVED),
          getAllOwners()
        ]);
        
        // Only allow transferring reserved shops if co-owners/owners are already assigned
        const transferrableReserved = reserved.filter(s => s.currentOwnerId);
        
        setShops([...sold, ...transferred, ...transferrableReserved]);
        setOwners(allOwners);
      } catch (err) {
        toast.error("Failed to load necessary data");
      } finally {
        setFetchingData(false);
      }
    };
    fetchInitialData();
  }, []);

  useEffect(() => {
    const fetchShopDetails = async () => {
      if (!selectedShopId) {
        setSelectedShopData(null);
        setOldOwnerData(null);
        setActiveSale(null);
        return;
      }
      
      try {
        const shop = shops.find(s => s.id === selectedShopId);
        setSelectedShopData(shop);
        
        if (shop && shop.currentOwnerId) {
          const owner = await getOwnerById(shop.currentOwnerId);
          setOldOwnerData(owner);
          
          const sales = await getSaleByShopId(shop.id);
          const active = sales.find(s => s.saleStatus !== 'Cancelled');
          setActiveSale(active || null);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchShopDetails();
  }, [selectedShopId, shops]);

  const onSubmit = async (data) => {
    if (!oldOwnerData) {
      toast.error("Cannot transfer a shop that doesn't have a current owner.");
      return;
    }
    if (data.newOwnerId === oldOwnerData.id) {
      toast.error("New owner cannot be the same as the current owner.");
      return;
    }

    setLoading(true);
    setUploadProgress(0);
    
    try {
      let documentIds = [];
      
      // Upload document if provided
      if (documentFile) {
        const uploadResult = await uploadDocument(
          documentFile,
          {
            documentType: 'Transfer Agreement',
            relatedModule: 'transfer',
            relatedId: 'temp', // Will update later if needed, or link just by the ID returned
            remarks: 'Uploaded during ownership transfer'
          },
          userProfile,
          (pct) => setUploadProgress(pct)
        );
        documentIds.push(uploadResult.id);
      }

      let instAmount = 0;
      if (data.paymentType === PAYMENT_TYPE.INSTALLMENTS) {
        instAmount = calculateInstallmentAmount();
        if (instAmount <= 0) {
          throw new Error("Invalid installment calculation. Check price and duration.");
        }
      }

      const payload = {
        shopId: data.shopId,
        oldOwnerId: oldOwnerData.id,
        newOwnerId: data.newOwnerId,
        transferDate: new Date(data.transferDate),
        transferFee: Number(data.transferFee),
        paymentStatus: data.paymentStatus,
        remarks: data.remarks,
        documentIds,
        // Sale fields
        netSalePrice: Number(data.netSalePrice),
        downPayment: Number(data.downPayment),
        paymentType: data.paymentType,
        installmentDurationMonths: Number(data.installmentDurationMonths),
        installmentAmount: instAmount,
        installmentStartDate: data.installmentStartDate,
        installmentFrequency: data.installmentFrequency
      };

      await transferOwnership(payload, userProfile);
      toast.success('Ownership transferred successfully!');
      navigate(`/shops/${data.shopId}`);
    } catch (err) {
      toast.error(err.message || 'Failed to transfer ownership');
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  if (fetchingData) return <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary-600" /></div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      
      {/* Header */}
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="p-2 bg-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-300 border border-slate-300 rounded-xl transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Transfer Ownership</h1>
          <p className="text-slate-500 text-sm font-medium">Transfer a sold property to a new owner</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
        <form onSubmit={handleSubmit(onSubmit)} className="divide-y divide-slate-100">
          
          {/* 1. Property Selection */}
          <div className="p-6 md:p-8 space-y-6">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs">1</span>
              Select Property
            </h3>
            
            <FormSelect
              id="shopId"
              label="Select Property"
              options={shops.map(s => ({ value: s.id, label: `${s.shopNo} (${s.marketName})` }))}
              leftIcon={Store}
              error={errors.shopId}
              {...register('shopId', { required: 'Shop selection is required' })}
            />
            
            {/* Context Box */}
            {selectedShopData && oldOwnerData && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-xs text-slate-500 uppercase font-bold mb-2">Current Owner</p>
                  <p className="font-bold text-slate-900">{oldOwnerData.fullName}</p>
                  <p className="text-sm text-slate-600">CNIC: {oldOwnerData.cnic}</p>
                </div>
                {activeSale && (
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <p className="text-xs text-slate-500 uppercase font-bold mb-2">Sale Status</p>
                    <p className="font-bold text-slate-900">{activeSale.saleStatus}</p>
                    {activeSale.pendingAmount > 0 && (
                      <p className="text-sm text-danger-600 font-medium">Pending Dues: {formatCurrency(activeSale.pendingAmount)}</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 2. New Owner & Transfer Details */}
          <div className="p-6 md:p-8 space-y-6 bg-slate-50/50">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs">2</span>
              New Owner & Transfer Details
            </h3>
            
            <FormSelect
              id="newOwnerId"
              label="Select New Owner (Transferee)"
              options={owners
                .filter(o => o.id !== oldOwnerData?.id)
                .map(o => ({ value: o.id, label: `${o.fullName} (${o.cnic})` }))}
              leftIcon={User}
              error={errors.newOwnerId}
              {...register('newOwnerId', { required: 'New owner selection is required' })}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormInput
                id="transferFee"
                label="Transfer Fee (Rs.)"
                type="number"
                leftIcon={Banknote}
                error={errors.transferFee}
                {...register('transferFee', { 
                  required: 'Transfer fee is required. Enter 0 if none.',
                  min: { value: 0, message: 'Cannot be negative' }
                })}
              />
              <FormDatePicker
                id="transferDate"
                label="Transfer Date"
                error={errors.transferDate}
                {...register('transferDate', { required: 'Date is required' })}
              />
            </div>
            
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-sm font-bold text-slate-800 mb-4">Resale Pricing (New Sale terms)</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormInput
                  id="netSalePrice"
                  label="Resale Price (Rs.)"
                  type="number"
                  leftIcon={Banknote}
                  error={errors.netSalePrice}
                  {...register('netSalePrice', { 
                    required: 'Sale price is required',
                    min: { value: 1, message: 'Must be > 0' }
                  })}
                />
                <FormInput
                  id="downPayment"
                  label="Received Down Payment"
                  type="number"
                  leftIcon={Banknote}
                  error={errors.downPayment}
                  {...register('downPayment', { 
                    required: 'Down payment is required',
                    min: { value: 0, message: 'Cannot be negative' }
                  })}
                />
              </div>

              <div className="flex gap-4 p-4 mt-6 bg-primary-50 rounded-xl border border-primary-100">
                 <Calculator size={24} className="text-primary-600 shrink-0" />
                 <div className="text-sm">
                   <p className="text-primary-900 font-medium mb-1">Remaining Balance for New Owner:</p>
                   <p className="text-2xl font-bold text-primary-700">
                      {Number(netSalePrice || 0) - Number(downPayment || 0) > 0 
                        ? (Number(netSalePrice || 0) - Number(downPayment || 0)).toLocaleString() 
                        : '0'} Rs.
                   </p>
                 </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-sm font-bold text-slate-800 mb-4">Payment Plan for New Owner</h4>
              
              <div className="max-w-xs mb-6">
                <FormSelect
                  id="paymentType"
                  label="Payment Plan Type"
                  options={[
                    { value: PAYMENT_TYPE.FULL, label: 'Lump Sum (Cash)' },
                    { value: PAYMENT_TYPE.INSTALLMENTS, label: 'Installments' }
                  ]}
                  {...register('paymentType', { required: 'Payment type required' })}
                />
              </div>

              {paymentType === PAYMENT_TYPE.INSTALLMENTS && (
                <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-6 animate-in fade-in slide-in-from-top-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <FormSelect
                      id="installmentFrequency"
                      label="Frequency"
                      options={[
                        { value: INSTALLMENT_FREQUENCY.MONTHLY, label: 'Monthly' },
                        { value: INSTALLMENT_FREQUENCY.QUARTERLY, label: 'Quarterly' }
                      ]}
                      {...register('installmentFrequency')}
                    />
                    <FormInput
                      id="installmentDurationMonths"
                      label="Duration (Months)"
                      type="number"
                      error={errors.installmentDurationMonths}
                      {...register('installmentDurationMonths', { 
                        required: 'Duration required',
                        min: { value: 1, message: 'Min 1 month' }
                      })}
                    />
                    <FormDatePicker
                      id="installmentStartDate"
                      label="First Installment Date"
                      error={errors.installmentStartDate}
                      {...register('installmentStartDate', { required: 'Start date is required for installments' })}
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
                      <span className="font-bold text-slate-700">Initial Installment Estimate:</span>
                      <span className="text-xl font-bold text-primary-600">
                        ~{Number(calculateInstallmentAmount()).toLocaleString()} Rs. / {frequency === 'Monthly' ? 'month' : 'quarter'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Remarks / Reason (Optional)</label>
              <textarea
                className="block w-full rounded-xl border border-slate-300 shadow-sm focus:border-primary-500 focus:ring-4 focus:ring-primary-500/20 p-3 text-sm transition-all hover:border-slate-400 bg-white"
                rows={2}
                placeholder="E.g. Sold on open market, inherited..."
                {...register('remarks')}
              />
            </div>
          </div>

          {/* 3. Documentation */}
          <div className="p-6 md:p-8 space-y-6">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs">3</span>
              Documentation (Optional)
            </h3>
            <p className="text-sm text-slate-500 mb-2">Upload the scanned transfer agreement or NOC document.</p>
            
            <FileUpload 
              file={documentFile} 
              setFile={setDocumentFile}
              accept=".pdf,.jpg,.jpeg,.png,.webp"
            />
            
            {loading && documentFile && (
              <div className="w-full bg-slate-200 rounded-full h-1.5 mt-4">
                <div 
                  className="bg-slate-900 h-1.5 rounded-full transition-all duration-300" 
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
            )}
          </div>

          {/* Actions */}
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
              disabled={loading || !selectedShopId || !selectedNewOwnerId}
              className="px-6 py-2.5 text-sm font-bold text-white bg-slate-900 border border-transparent rounded-xl hover:bg-slate-800 shadow-sm transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <ArrowRightLeft size={18} />}
              {loading ? 'Processing...' : 'Complete Transfer'}
            </button>
          </div>
        </form>
      </div>

    </div>
  );
};

export default TransferOwnership;
