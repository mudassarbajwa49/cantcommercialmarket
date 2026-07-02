import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { getAllShops } from '../../services/shopService';
import { getAllOwners } from '../../services/ownerService';
import { useAuth } from '../../hooks/useAuth';
import { SHOP_STATUS, COLLECTIONS } from '../../utils/constants';
import FormSelect from '../../components/FormSelect';
import FormDatePicker from '../../components/FormDatePicker';
import { UserPlus, Store, User, ArrowLeft, Loader2, Info, Lock, CheckCircle2 } from 'lucide-react';
import { db } from '../../firebase/config';
import { collection, addDoc, serverTimestamp, writeBatch, doc } from 'firebase/firestore';
import { logActivity } from '../../services/activityLogService';
import { LOG_ACTION, LOG_MODULE } from '../../utils/constants';
import toast from 'react-hot-toast';


const AllocateShop = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { userProfile } = useAuth();

  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(true);
  const [shops, setShops] = useState([]);
  const [owners, setOwners] = useState([]);
  
  // Multiple Shop Selection States
  const preSelectedShopId = location.state?.shopId || '';
  const [selectedShopIds, setSelectedShopIds] = useState(preSelectedShopId ? [preSelectedShopId] : []);
  const [shopSearch, setShopSearch] = useState('');

  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: {
      ownerId: '',
      allocationDate: new Date().toISOString().split('T')[0],
      shopStatusAfterAllocation: 'available',
      notes: ''
    }
  });

  const shopStatusAfterAllocation = watch('shopStatusAfterAllocation');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [allShops, allOwners] = await Promise.all([
          getAllShops(),
          getAllOwners()
        ]);
        // Only allow allocating available shops
        setShops(allShops.filter(s => s.inventoryStatus === SHOP_STATUS.AVAILABLE));
        setOwners(allOwners);
      } catch (err) {
        toast.error('Failed to load data');
      } finally {
        setFetchingData(false);
      }
    };
    fetchData();
  }, []);

  const handleToggleShop = (shopId) => {
    setSelectedShopIds(prev => 
      prev.includes(shopId) 
        ? prev.filter(id => id !== shopId) 
        : [...prev, shopId]
    );
  };

  const filteredShopsToSelect = shops.filter(shop => 
    shop.shopCode?.toLowerCase().includes(shopSearch.toLowerCase()) ||
    shop.marketName?.toLowerCase().includes(shopSearch.toLowerCase())
  );

  const isAllVisibleSelected = filteredShopsToSelect.length > 0 && 
    filteredShopsToSelect.every(s => selectedShopIds.includes(s.id));

  const handleToggleAllVisible = () => {
    if (isAllVisibleSelected) {
      // Remove all visible from selection
      const visibleIds = filteredShopsToSelect.map(s => s.id);
      setSelectedShopIds(prev => prev.filter(id => !visibleIds.includes(id)));
    } else {
      // Add all visible to selection
      const visibleIds = filteredShopsToSelect.map(s => s.id);
      setSelectedShopIds(prev => [...new Set([...prev, ...visibleIds])]);
    }
  };

  const onSubmit = async (data) => {
    if (selectedShopIds.length === 0) {
      toast.error('Please select at least one shop to allocate.');
      return;
    }

    setLoading(true);
    try {
      // Determine status: 'available' stays available, 'on-hold' maps to 'reserved'
      const newStatus = data.shopStatusAfterAllocation === 'on-hold'
        ? SHOP_STATUS.RESERVED
        : SHOP_STATUS.AVAILABLE;

      const batch = writeBatch(db);

      for (const shopId of selectedShopIds) {
        // 1. Update shop's status & owner
        const shopRef = doc(db, COLLECTIONS.SHOPS, shopId);
        batch.update(shopRef, {
          inventoryStatus: newStatus,
          currentOwnerId: data.ownerId,
          allocationDate: data.allocationDate,
          allocatedBy: userProfile?.uid,
          updatedAt: serverTimestamp(),
          updatedBy: userProfile?.uid
        });

        // 2. Create ownership record
        const ownershipRef = doc(collection(db, COLLECTIONS.SHOP_OWNERSHIPS));
        batch.set(ownershipRef, {
          shopId,
          ownerId: data.ownerId,
          type: 'allocation',
          shopStatus: newStatus,
          notes: data.notes || '',
          startDate: data.allocationDate,
          isActive: true,
          createdAt: serverTimestamp(),
          createdBy: userProfile?.uid
        });
      }

      await batch.commit();

      // 3. Log the activities in parallel
      await Promise.all(selectedShopIds.map(shopId => 
        logActivity({
          action: 'Shop Allocated',
          module: LOG_MODULE.SHOP,
          recordId: shopId,
          newValue: { ownerId: data.ownerId, type: 'partner-allocation', shopStatus: newStatus },
          performedBy: userProfile
        })
      ));

      toast.success(
        selectedShopIds.length > 1
          ? `Successfully allocated ${selectedShopIds.length} shops!`
          : newStatus === SHOP_STATUS.RESERVED
            ? 'Shop allocated and put On Hold (Reserved)!'
            : 'Shop successfully allocated to partner/owner!'
      );
      
      // Navigate to the list or first selected shop
      if (selectedShopIds.length === 1) {
        navigate(`/shops/${selectedShopIds[0]}`);
      } else {
        navigate('/shops');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to allocate shop');
    } finally {
      setLoading(false);
    }
  };

  if (fetchingData) return <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary-600" /></div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">

      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/shops')}
          className="p-2 bg-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-300 border border-slate-300 rounded-xl transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Allocate Shop to Partner</h1>
          <p className="text-slate-500 text-sm font-medium">Assign shop ownership without marking it as sold</p>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4 flex items-start gap-3">
        <Info size={20} className="text-purple-600 shrink-0 mt-0.5" />
        <div className="text-sm text-purple-800">
          <p className="font-bold mb-1">What is Shop Allocation?</p>
          <p>Use this for initial partner setups where shops are divided between co-owners. The shop remains <strong>Available</strong> for sale — allocation only records who the responsible partner is. When the shop is eventually sold, the sale will be recorded separately.</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
        <form onSubmit={handleSubmit(onSubmit)} className="divide-y divide-slate-100">

          <div className="p-6 md:p-8 space-y-6">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Store size={20} className="text-purple-500" /> Select Shops & Partner
            </h3>

            {/* Search and Multiple Shop Selection */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="block text-sm font-medium text-slate-700">
                  Select Shop(s) to Allocate <span className="text-danger-500">*</span>
                </label>
                {selectedShopIds.length > 0 && (
                  <span className="text-xs font-bold text-purple-700 bg-purple-50 border border-purple-200 px-2.5 py-1 rounded-full">
                    {selectedShopIds.length} Selected
                  </span>
                )}
              </div>
              
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Search available shops..."
                  value={shopSearch}
                  onChange={(e) => setShopSearch(e.target.value)}
                  className="block w-full rounded-xl border border-slate-300 shadow-sm focus:border-primary-500 focus:ring-4 focus:ring-primary-500/20 p-2.5 text-sm transition-all hover:border-slate-400 bg-white"
                />
                
                {filteredShopsToSelect.length > 1 && (
                  <button
                    type="button"
                    onClick={handleToggleAllVisible}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold rounded-xl border border-slate-200 shrink-0 transition-colors"
                  >
                    {isAllVisibleSelected ? 'Deselect Visible' : 'Select Visible'}
                  </button>
                )}
              </div>

              <div className="border border-slate-200 rounded-xl max-h-60 overflow-y-auto divide-y divide-slate-100 bg-slate-50/50 p-2 space-y-1">
                {filteredShopsToSelect.length === 0 ? (
                  <p className="text-center py-6 text-sm text-slate-400">No available shops found matching search.</p>
                ) : (
                  filteredShopsToSelect.map(shop => {
                    const isSelected = selectedShopIds.includes(shop.id);
                    return (
                      <label 
                        key={shop.id}
                        className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all hover:bg-white ${
                          isSelected ? 'bg-white border border-purple-200 shadow-sm' : ''
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleShop(shop.id)}
                          className="rounded text-purple-600 focus:ring-purple-500/20 w-4 h-4 cursor-pointer"
                        />
                        <div className="text-sm">
                          <p className="font-bold text-slate-800">{shop.shopCode || shop.shopNo}</p>
                          <p className="text-xs text-slate-500">{shop.marketName} • {shop.use || 'Commercial Shop'}</p>
                        </div>
                      </label>
                    );
                  })
                )}
              </div>

              {selectedShopIds.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedShopIds.map(id => {
                    const shop = shops.find(s => s.id === id);
                    if (!shop) return null;
                    return (
                      <span 
                        key={id} 
                        className="inline-flex items-center gap-1 bg-purple-50 border border-purple-200 text-purple-700 text-xs font-bold px-2 py-1 rounded-lg"
                      >
                        {shop.shopCode || shop.shopNo}
                        <button 
                          type="button" 
                          onClick={() => handleToggleShop(id)}
                          className="hover:text-purple-900 font-extrabold focus:outline-none ml-0.5"
                        >
                          ×
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            <FormSelect
              id="ownerId"
              label="Assign to Partner / Owner"
              options={owners.map(o => ({ value: o.id, label: `${o.fullName} (${o.cnic})` }))}
              leftIcon={User}
              error={errors.ownerId}
              {...register('ownerId', { required: 'Please select an owner' })}
            />

            <FormDatePicker
              id="allocationDate"
              label="Allocation Date"
              error={errors.allocationDate}
              {...register('allocationDate', { required: 'Date is required' })}
            />

            <div className="pt-4 border-t border-slate-100 space-y-3">
              <label className="block text-sm font-medium text-slate-700">Shop Status After Allocation</label>
              <div className="grid grid-cols-2 gap-3">
                <label className={`flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                  shopStatusAfterAllocation === 'available'
                    ? 'border-green-500 bg-green-50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}>
                  <input
                    type="radio"
                    value="available"
                    className="hidden"
                    {...register('shopStatusAfterAllocation')}
                  />
                  <CheckCircle2 size={20} className={shopStatusAfterAllocation === 'available' ? 'text-green-500' : 'text-slate-300'} />
                  <div>
                    <p className="font-bold text-sm text-slate-800">Still Available</p>
                    <p className="text-xs text-slate-500">Can still be sold to buyers</p>
                  </div>
                </label>
                <label className={`flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                  shopStatusAfterAllocation === 'on-hold'
                    ? 'border-orange-500 bg-orange-50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}>
                  <input
                    type="radio"
                    value="on-hold"
                    className="hidden"
                    {...register('shopStatusAfterAllocation')}
                  />
                  <Lock size={20} className={shopStatusAfterAllocation === 'on-hold' ? 'text-orange-500' : 'text-slate-300'} />
                  <div>
                    <p className="font-bold text-sm text-slate-800">On Hold</p>
                    <p className="text-xs text-slate-500">Reserved, not for sale yet</p>
                  </div>
                </label>
              </div>
              {shopStatusAfterAllocation === 'on-hold' && (
                <p className="text-xs text-orange-600 bg-orange-50 border border-orange-200 rounded-lg p-2 font-medium">
                  ⚠ Selected shops will be marked as <strong>Reserved</strong> and will not appear in the available-for-sale list.
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes (Optional)</label>
              <textarea
                className="block w-full rounded-xl border border-slate-300 shadow-sm focus:border-primary-500 focus:ring-4 focus:ring-primary-500/20 p-3 text-sm transition-all hover:border-slate-400 bg-white"
                rows={2}
                placeholder="E.g. Allocation for co-owners' project share..."
                {...register('notes')}
              />
            </div>
          </div>

          <div className="p-6 md:p-8 bg-slate-50 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/shops')}
              disabled={loading}
              className="px-6 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 text-sm font-bold text-white bg-purple-600 border border-transparent rounded-xl hover:bg-purple-700 shadow-sm transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <UserPlus size={18} />}
              {loading ? 'Allocating...' : 'Allocate Shops'}
            </button>
          </div>

        </form>
      </div>

    </div>
  );
};

export default AllocateShop;

