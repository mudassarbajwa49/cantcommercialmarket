import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { addShop } from '../../services/shopService';
import { useAuth } from '../../hooks/useAuth';
import FormInput from '../../components/FormInput';
import FormSelect from '../../components/FormSelect';
import { Store, Hash, MapPin, Maximize, Banknote, Loader2, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

const AddShop = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { userProfile } = useAuth();
  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      // Convert numbers
      const payload = {
        ...data,
        calculatedAreaSqFt: Number(data.calculatedAreaSqFt) || 0,
        totalPrice: Number(data.totalPrice) || 0,
        inventoryStatus: 'available',
      };
      
      const id = await addShop(payload, userProfile);
      toast.success('Shop added successfully');
      navigate(`/shops/${id}`);
    } catch (err) {
      toast.error(err.message || 'Failed to add shop');
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate('/shops')}
          className="p-2 bg-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-300 border border-slate-300 rounded-xl transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Add New Shop</h1>
          <p className="text-slate-500 text-sm font-medium">Enter details for the new commercial property</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
        <form onSubmit={handleSubmit(onSubmit)} className="divide-y divide-slate-100">
          
          {/* General Info */}
          <div className="p-6 md:p-8 space-y-6">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Store size={20} className="text-primary-500" /> General Information
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormInput
                id="shopNumber"
                label="Shop Number"
                placeholder="e.g. S-101"
                leftIcon={Hash}
                error={errors.shopNumber}
                {...register('shopNumber', { required: 'Shop number is required' })}
              />
              <FormInput
                id="marketName"
                label="Market Name"
                placeholder="e.g. Center Point"
                leftIcon={Store}
                error={errors.marketName}
                {...register('marketName')}
              />
            </div>

            <div className="grid grid-cols-1 gap-6">
              <FormInput
                id="calculatedAreaSqFt"
                label="Total Area (Sq Ft)"
                type="number"
                placeholder="e.g. 450"
                leftIcon={Maximize}
                error={errors.calculatedAreaSqFt}
                {...register('calculatedAreaSqFt', { 
                  required: 'Area is required',
                  min: { value: 1, message: 'Must be > 0' }
                })}
              />
              <FormInput
                id="totalPrice"
                label="Total Price (Rs.)"
                type="number"
                placeholder="e.g. 5000000"
                leftIcon={Banknote}
                error={errors.totalPrice}
                {...register('totalPrice', { 
                  required: 'Price is required',
                  min: { value: 1, message: 'Must be > 0' }
                })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Remarks / Description</label>
              <textarea
                className="block w-full rounded-xl border border-slate-300 shadow-sm focus:border-primary-500 focus:ring-4 focus:ring-primary-500/20 p-3 text-sm transition-all hover:border-slate-400 bg-white"
                rows={3}
                placeholder="Any special features or notes..."
                {...register('remarks')}
              />
            </div>
          </div>

          {/* Actions */}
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
              className="px-6 py-2.5 text-sm font-bold text-white bg-slate-900 border border-transparent rounded-xl hover:bg-slate-800 shadow-sm transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <Store size={18} />}
              {loading ? 'Saving...' : 'Save Shop'}
            </button>
          </div>
        </form>
      </div>

    </div>
  );
};

export default AddShop;
