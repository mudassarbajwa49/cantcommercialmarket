import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { getShopById, updateShop } from '../../services/shopService';
import { useAuth } from '../../hooks/useAuth';
import FormInput from '../../components/FormInput';
import FormSelect from '../../components/FormSelect';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Store, Hash, MapPin, Maximize, Banknote, Loader2, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

const EditShop = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { userProfile } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  useEffect(() => {
    const fetchShop = async () => {
      try {
        const data = await getShopById(id);
        if (data) {
          reset({
            shopCode: data.shopCode || '',
            marketName: 'Cant Commercial Market',
            totalPrice: data.totalPrice || '',
            notes: data.notes || ''
          });
        } else {
          toast.error("Shop not found");
          navigate('/shops');
        }
      } catch (err) {
        toast.error("Failed to load shop");
      } finally {
        setLoading(false);
      }
    };
    fetchShop();
  }, [id, reset, navigate]);

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      const payload = {
        ...data,
        totalPrice: Number(data.totalPrice) || 0
      };
      
      await updateShop(id, payload, userProfile);
      toast.success('Shop updated successfully');
      navigate(`/shops/${id}`);
    } catch (err) {
      toast.error(err.message || 'Failed to update shop');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen />;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate(`/shops/${id}`)}
          className="p-2 bg-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-300 border border-slate-300 rounded-xl transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Edit Shop</h1>
          <p className="text-slate-500 text-sm font-medium">Update commercial property details</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
        <form onSubmit={handleSubmit(onSubmit)} className="divide-y divide-slate-100">
          
          <div className="p-6 md:p-8 space-y-6">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Store size={20} className="text-primary-500" /> General Information
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormInput
                id="shopCode"
                label="Shop Code"
                leftIcon={Hash}
                error={errors.shopCode}
                {...register('shopCode', { required: 'Shop code is required' })}
                disabled={true}
              />
              <FormInput
                id="marketName"
                label="Market Name"
                leftIcon={Store}
                error={errors.marketName}
                {...register('marketName')}
                disabled={true}
              />
            </div>
          </div>

          <div className="p-6 md:p-8 space-y-6 bg-slate-50/50">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Maximize size={20} className="text-primary-500" /> Metrics & Pricing
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormInput
                id="totalPrice"
                label="Total Price (Rs.)"
                type="number"
                leftIcon={Banknote}
                error={errors.totalPrice}
                {...register('totalPrice')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Remarks / Description</label>
              <textarea
                className="block w-full rounded-xl border border-slate-300 shadow-sm focus:border-primary-500 focus:ring-4 focus:ring-primary-500/20 p-3 text-sm transition-all hover:border-slate-400 bg-white"
                rows={3}
                {...register('notes')}
              />
            </div>
          </div>

          <div className="p-6 md:p-8 bg-slate-50 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate(`/shops/${id}`)}
              disabled={saving}
              className="px-6 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 text-sm font-bold text-white bg-slate-900 border border-transparent rounded-xl hover:bg-slate-800 shadow-sm transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {saving ? <Loader2 size={18} className="animate-spin" /> : <Store size={18} />}
              {saving ? 'Saving...' : 'Update Shop'}
            </button>
          </div>
        </form>
      </div>

    </div>
  );
};

export default EditShop;
