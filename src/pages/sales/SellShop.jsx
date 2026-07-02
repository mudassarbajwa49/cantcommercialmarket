import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { getShopsByStatus } from '../../services/shopService';
import { getAllOwners, addOwner } from '../../services/ownerService';
import { createSale } from '../../services/saleService';
import { useAuth } from '../../hooks/useAuth';
import { SHOP_STATUS, PAYMENT_TYPE, INSTALLMENT_FREQUENCY } from '../../utils/constants';
import FormInput from '../../components/FormInput';
import FormSelect from '../../components/FormSelect';
import FormDatePicker from '../../components/FormDatePicker';
import { Store, User, Banknote, Calendar, Calculator, Loader2, ArrowLeft, ArrowRight, Handshake } from 'lucide-react';
import toast from 'react-hot-toast';

const SellShop = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { userProfile } = useAuth();
  
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(true);
  const [shops, setShops] = useState([]);
  const [owners, setOwners] = useState([]);
  const [isNewBuyer, setIsNewBuyer] = useState(false);
  
  // Try to prepopulate shopId if coming from ShopDetail
  const preSelectedShopId = location.state?.shopId || '';

  const { register, handleSubmit, control, setValue, formState: { errors } } = useForm({
    defaultValues: {
      shopId: preSelectedShopId,
      ownerId: '',
      paymentType: PAYMENT_TYPE.FULL,
      saleDate: new Date().toISOString().split('T')[0],
      netSalePrice: '',
      downPayment: '',
      installmentDurationMonths: 12,
      installmentFrequency: INSTALLMENT_FREQUENCY.MONTHLY,
      installmentStartDate: '',
      remarks: '',
      // Dealer fields
      dealerName: '',
      dealerCommission: '',
      // New Buyer Fields
      newBuyerName: '',
      newBuyerCnic: '',
      newBuyerPhone: '',
      newBuyerFatherName: ''
    }
  });

  const selectedShopId = useWatch({ control, name: 'shopId' });
  const paymentType = useWatch({ control, name: 'paymentType' });
  const netSalePrice = useWatch({ control, name: 'netSalePrice' });
  const downPayment = useWatch({ control, name: 'downPayment' });
  const duration = useWatch({ control, name: 'installmentDurationMonths' });
  const frequency = useWatch({ control, name: 'installmentFrequency' });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [availableShops, reservedShops, allOwners] = await Promise.all([
          getShopsByStatus(SHOP_STATUS.AVAILABLE),
          getShopsByStatus(SHOP_STATUS.RESERVED),
          getAllOwners()
        ]);
        
        const saleableShops = [...availableShops, ...reservedShops];
        setShops(saleableShops);
        setOwners(allOwners);

        // Auto-fill price if shop selected
        if (preSelectedShopId) {
          const shop = saleableShops.find(s => s.id === preSelectedShopId);
          if (shop) {
            setValue('netSalePrice', shop.totalPrice || '');
          }
        }
      } catch (err) {
        toast.error("Failed to load form data");
      } finally {
        setFetchingData(false);
      }
    };
    fetchData();
  }, [preSelectedShopId, setValue]);

  // Handle auto-fill price when shop changes
  useEffect(() => {
    if (selectedShopId && !preSelectedShopId) {
      const shop = shops.find(s => s.id === selectedShopId);
      if (shop && !netSalePrice) {
        setValue('netSalePrice', shop.totalPrice || '');
      }
    }
  }, [selectedShopId, shops, setValue, netSalePrice, preSelectedShopId]);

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

  const onSubmit = async (data) => {
    // Validation
    const net = Number(data.netSalePrice);
    const down = Number(data.downPayment);
    if (down > net) {
      toast.error("Down payment cannot be greater than Net Sale Price");
      return;
    }

    if (!isNewBuyer && !data.ownerId) {
      toast.error("Please select an existing buyer.");
      return;
    }

    if (isNewBuyer && (!data.newBuyerName || !data.newBuyerCnic || !data.newBuyerPhone)) {
      toast.error("Please fill all required new buyer details.");
      return;
    }
    
    setLoading(true);
    try {
      let instAmount = 0;
      if (data.paymentType === PAYMENT_TYPE.INSTALLMENTS) {
        instAmount = calculateInstallmentAmount();
        if (instAmount <= 0) {
          throw new Error("Invalid installment calculation. Check price and duration.");
        }
      }

      let finalOwnerId = data.ownerId;
      if (isNewBuyer) {
        finalOwnerId = await addOwner({
          fullName: data.newBuyerName,
          cnic: data.newBuyerCnic,
          phoneNumber: data.newBuyerPhone,
          fatherName: data.newBuyerFatherName || ''
        }, userProfile);
      }

      const salePayload = {
        ...data,
        ownerId: finalOwnerId,
        installmentAmount: instAmount
      };

      const saleId = await createSale(salePayload, userProfile);
      toast.success('Sale recorded successfully!');
      navigate(`/shops/${data.shopId}`);
    } catch (err) {
      toast.error(err.message || 'Failed to record sale');
    } finally {
      setLoading(false);
    }
  };

  const onError = (errors) => {
    console.error("Form validation errors:", errors);
    // Find the first error message and toast it
    const firstErrorKey = Object.keys(errors)[0];
    if (firstErrorKey) {
      toast.error(errors[firstErrorKey].message || `Please fill required field: ${firstErrorKey}`);
    } else {
      toast.error("Please fill all required fields correctly.");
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
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Create Sale Agreement</h1>
          <p className="text-slate-500 text-sm font-medium">Sell a shop to an owner</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
        <form onSubmit={handleSubmit(onSubmit, onError)} className="divide-y divide-slate-100">
          
          {/* 1. Selection */}
          <div className="p-6 md:p-8 space-y-6">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs">1</span>
              Select Property & Buyer
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormSelect
                id="shopId"
                label="Select Available Shop"
                options={shops.map(s => ({ value: s.id, label: `${s.shopCode} (${s.marketName}) - Rs. ${s.totalPrice || 'N/A'}` }))}
                leftIcon={Store}
                error={errors.shopId}
                {...register('shopId', { required: 'Shop selection is required' })}
              />
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-slate-700">Buyer Type</label>
                  <button
                    type="button"
                    onClick={() => setIsNewBuyer(!isNewBuyer)}
                    className="text-primary-600 text-sm font-bold hover:underline"
                  >
                    {isNewBuyer ? 'Select Existing Buyer' : '+ Register New Buyer'}
                  </button>
                </div>
                
                {isNewBuyer ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <FormInput
                      id="newBuyerName"
                      label="Full Name *"
                      leftIcon={User}
                      {...register('newBuyerName')}
                    />
                    <FormInput
                      id="newBuyerCnic"
                      label="CNIC *"
                      placeholder="XXXXX-XXXXXXX-X"
                      {...register('newBuyerCnic')}
                    />
                    <FormInput
                      id="newBuyerPhone"
                      label="Phone Number *"
                      {...register('newBuyerPhone')}
                    />
                    <FormInput
                      id="newBuyerFatherName"
                      label="Father's Name"
                      {...register('newBuyerFatherName')}
                    />
                  </div>
                ) : (
                  <FormSelect
                    id="ownerId"
                    label="Select Existing Buyer"
                    options={owners.map(o => ({ value: o.id, label: `${o.fullName} (${o.cnic})` }))}
                    leftIcon={User}
                    error={errors.ownerId}
                    {...register('ownerId')}
                  />
                )}
              </div>
            </div>
            {owners.length === 0 && !isNewBuyer && (
              <p className="text-sm text-warning-600 bg-warning-50 p-3 rounded-xl border border-warning-200 mt-4">
                No buyers found. Please click "+ Register New Buyer" to add one directly!
              </p>
            )}
          </div>

          {/* 2. Pricing & Dates */}
          <div className="p-6 md:p-8 space-y-6 bg-slate-50/50">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs">2</span>
              Pricing & Sale Date
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <FormInput
                id="netSalePrice"
                label="Net Sale Price (Rs.)"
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
              <FormDatePicker
                id="saleDate"
                label="Sale Date"
                error={errors.saleDate}
                {...register('saleDate', { required: 'Sale date is required' })}
              />
            </div>

            <div className="flex gap-4 p-4 bg-primary-50 rounded-xl border border-primary-100">
               <Calculator size={24} className="text-primary-600 shrink-0" />
               <div className="text-sm">
                 <p className="text-primary-900 font-medium mb-1">Remaining Balance:</p>
                 <p className="text-2xl font-bold text-primary-700">
                    {Number(netSalePrice || 0) - Number(downPayment || 0) > 0 
                      ? (Number(netSalePrice || 0) - Number(downPayment || 0)).toLocaleString() 
                      : '0'} Rs.
                 </p>
               </div>
            </div>
          </div>

          {/* 3. Payment Plan */}
          <div className="p-6 md:p-8 space-y-6">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs">3</span>
              Payment Plan
            </h3>
            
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
                  <p className="text-xs text-slate-500 font-medium px-2">
                    * Installment amounts will automatically adjust if the buyer pays more or less than the expected amount.
                  </p>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Remarks / Terms (Optional)</label>
              <textarea
                className="block w-full rounded-xl border border-slate-300 shadow-sm focus:border-primary-500 focus:ring-4 focus:ring-primary-500/20 p-3 text-sm transition-all hover:border-slate-400 bg-white"
                rows={3}
                placeholder="Any special conditions for this sale..."
                {...register('remarks')}
              />
            </div>
          </div>

          {/* 4. Property Dealer */}
          <div className="p-6 md:p-8 space-y-6 bg-slate-50/50">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs">4</span>
              Property Dealer <span className="text-sm font-normal text-slate-500">(Optional)</span>
            </h3>
            <p className="text-xs text-slate-500 -mt-4">Fill this section if the sale was arranged through a property dealer.</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormInput
                id="dealerName"
                label="Dealer / Agent Name"
                placeholder="e.g. Ali Property Services"
                leftIcon={Handshake}
                {...register('dealerName')}
              />
              <FormInput
                id="dealerCommission"
                label="Commission Amount (Rs.)"
                type="number"
                placeholder="e.g. 50000"
                leftIcon={Banknote}
                {...register('dealerCommission', {
                  min: { value: 0, message: 'Cannot be negative' }
                })}
              />
            </div>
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
              disabled={loading || (!isNewBuyer && owners.length === 0)}
              className="px-6 py-2.5 text-sm font-bold text-white bg-slate-900 border border-transparent rounded-xl hover:bg-slate-800 shadow-sm transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={18} />}
              {loading ? 'Processing...' : 'Confirm Sale'}
            </button>
          </div>
        </form>
      </div>

    </div>
  );
};

export default SellShop;
