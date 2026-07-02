import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getOwnerById } from '../../services/ownerService';
import { getSalesByOwnerId } from '../../services/saleService';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { User, Phone, MapPin, Hash, Briefcase, Store, Calendar, Banknote, ArrowLeft, Loader2 } from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import toast from 'react-hot-toast';

const OwnerDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [owner, setOwner] = useState(null);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOwnerDetails = async () => {
      setLoading(true);
      try {
        const ownerData = await getOwnerById(id);
        if (!ownerData) {
          toast.error("Owner not found");
          navigate('/owners');
          return;
        }
        setOwner(ownerData);

        const salesData = await getSalesByOwnerId(id);
        setSales(salesData);
      } catch (err) {
        toast.error("Failed to load owner details");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchOwnerDetails();
  }, [id, navigate]);

  if (loading) return <LoadingSpinner fullScreen />;
  if (!owner) return null;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/owners')}
            className="p-2 bg-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-300 border border-slate-300 rounded-xl transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-secondary-100 text-secondary-600 rounded-full flex items-center justify-center font-bold text-xl">
              {owner.fullName.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{owner.fullName}</h1>
              <p className="text-slate-500 text-sm font-medium">Owner Profile</p>
            </div>
          </div>
        </div>
        
        {/* Placeholder for future edit functionality if needed */}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column - Personal Details */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <User size={20} className="text-secondary-500" /> Personal Details
              </h2>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <p className="text-sm font-medium text-slate-500 flex items-center gap-1.5 mb-1"><User size={14}/> Father / Husband Name</p>
                <p className="font-semibold text-slate-900">{owner.fatherName}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500 flex items-center gap-1.5 mb-1"><Hash size={14}/> CNIC Number</p>
                <p className="font-semibold text-slate-900">{owner.cnic}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500 flex items-center gap-1.5 mb-1"><Briefcase size={14}/> Occupation</p>
                <p className="font-semibold text-slate-900">{owner.occupation || '—'}</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Phone size={20} className="text-secondary-500" /> Contact Info
              </h2>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <p className="text-sm font-medium text-slate-500 flex items-center gap-1.5 mb-1"><Phone size={14}/> Phone Number</p>
                <p className="font-semibold text-slate-900">{owner.phoneNumber}</p>
              </div>
              {owner.alternatePhone && (
                <div>
                  <p className="text-sm font-medium text-slate-500 flex items-center gap-1.5 mb-1"><Phone size={14}/> Alternate Phone</p>
                  <p className="font-semibold text-slate-900">{owner.alternatePhone}</p>
                </div>
              )}
              <div>
                <p className="text-sm font-medium text-slate-500 flex items-center gap-1.5 mb-1"><MapPin size={14}/> Address</p>
                <p className="font-semibold text-slate-900 leading-relaxed">{owner.address}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Owned Properties & Sales */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col h-full">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Store size={20} className="text-primary-500" /> Owned Properties & Sales
              </h2>
              <span className="bg-primary-100 text-primary-700 text-xs font-bold px-2.5 py-1 rounded-full">
                {sales.length} Records
              </span>
            </div>
            
            <div className="p-6 flex-1 flex flex-col">
              {sales.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
                  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4 text-slate-400">
                    <Store size={32} />
                  </div>
                  <h3 className="text-base font-semibold text-slate-700">No Properties Found</h3>
                  <p className="text-sm text-slate-500 mt-1 max-w-sm">This owner currently does not have any active or past sales records linked to their account.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {sales.map((sale) => (
                    <div key={sale.id} className="border border-slate-200 rounded-xl p-5 hover:border-primary-300 hover:shadow-sm transition-all group">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-slate-50 rounded-lg group-hover:bg-primary-50 text-slate-500 group-hover:text-primary-600 transition-colors">
                            <Store size={20} />
                          </div>
                          <div>
                            <Link to={`/shops/${sale.shopId}`} className="font-bold text-lg text-slate-900 hover:text-primary-600 hover:underline">
                              View Shop
                            </Link>
                            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                              <Calendar size={12} /> {formatDate(sale.saleDate)}
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={sale.saleStatus} />
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
                        <div>
                          <p className="text-xs text-slate-500 mb-1">Payment Type</p>
                          <p className="font-medium text-slate-900 text-sm">{sale.paymentType}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 mb-1">Net Price</p>
                          <p className="font-medium text-slate-900 text-sm">{formatCurrency(sale.netSalePrice)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 mb-1">Received</p>
                          <p className="font-medium text-success-600 text-sm">{formatCurrency(sale.receivedAmount)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 mb-1">Pending</p>
                          <p className="font-medium text-danger-600 text-sm">{formatCurrency(sale.pendingAmount)}</p>
                        </div>
                      </div>

                      {sale.paymentType === 'Installments' && (
                        <div className="mt-4 pt-4 border-t border-slate-100 flex justify-end">
                          <Link 
                            to={`/installments/${sale.id}`}
                            className="text-sm font-bold text-primary-600 hover:text-primary-700 bg-primary-50 px-4 py-2 rounded-lg transition-colors"
                          >
                            View Installment Schedule
                          </Link>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default OwnerDetail;
