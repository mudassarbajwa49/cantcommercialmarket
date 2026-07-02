import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { addOwner } from '../../services/ownerService';
import { useAuth } from '../../hooks/useAuth';
import FormInput from '../../components/FormInput';
import { User, Phone, MapPin, Hash, Briefcase, Loader2, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

const AddOwner = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { userProfile } = useAuth();
  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const id = await addOwner(data, userProfile);
      toast.success('Owner added successfully');
      navigate(`/owners/${id}`);
    } catch (err) {
      toast.error(err.message || 'Failed to add owner');
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate('/owners')}
          className="p-2 bg-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-300 border border-slate-300 rounded-xl transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Add New Owner</h1>
          <p className="text-slate-500 text-sm font-medium">Enter details for the shop buyer/owner</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
        <form onSubmit={handleSubmit(onSubmit)} className="divide-y divide-slate-100">
          
          <div className="p-6 md:p-8 space-y-6">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <User size={20} className="text-primary-500" /> Personal Information
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormInput
                id="fullName"
                label="Full Name"
                placeholder="e.g. John Doe"
                leftIcon={User}
                error={errors.fullName}
                {...register('fullName', { required: 'Name is required' })}
              />
              <FormInput
                id="fatherName"
                label="Father / Husband Name"
                placeholder="e.g. Richard Doe"
                leftIcon={User}
                error={errors.fatherName}
                {...register('fatherName', { required: 'Father name is required' })}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormInput
                id="cnic"
                label="CNIC Number"
                placeholder="00000-0000000-0"
                leftIcon={Hash}
                error={errors.cnic}
                {...register('cnic', { 
                  required: 'CNIC is required',
                  pattern: { value: /^[0-9+ -]+$/, message: 'Invalid format' }
                })}
              />
              <FormInput
                id="occupation"
                label="Occupation"
                placeholder="e.g. Businessman"
                leftIcon={Briefcase}
                {...register('occupation')}
              />
            </div>
          </div>

          <div className="p-6 md:p-8 space-y-6 bg-slate-50/50">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Phone size={20} className="text-primary-500" /> Contact Details
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormInput
                id="phoneNumber"
                label="Phone Number"
                placeholder="0300 1234567"
                leftIcon={Phone}
                error={errors.phoneNumber}
                {...register('phoneNumber', { required: 'Phone is required' })}
              />
              <FormInput
                id="alternatePhone"
                label="Alternate Phone (Optional)"
                placeholder="0300 7654321"
                leftIcon={Phone}
                {...register('alternatePhone')}
              />
            </div>

            <FormInput
              id="address"
              label="Permanent Address"
              placeholder="House No, Street, City..."
              leftIcon={MapPin}
              error={errors.address}
              {...register('address', { required: 'Address is required' })}
            />
          </div>

          <div className="p-6 md:p-8 bg-slate-50 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/owners')}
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
              {loading ? <Loader2 size={18} className="animate-spin" /> : <User size={18} />}
              {loading ? 'Saving...' : 'Save Owner'}
            </button>
          </div>
        </form>
      </div>

    </div>
  );
};

export default AddOwner;
