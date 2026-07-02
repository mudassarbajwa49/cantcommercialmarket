import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getShopById, cancelShop, restoreShop } from '../../services/shopService';
import { getSaleByShopId } from '../../services/saleService';
import { getOwnerById } from '../../services/ownerService';
import { useAuth } from '../../hooks/useAuth';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { SHOP_STATUS, SALE_STATUS } from '../../utils/constants';
import { Store, Edit, Ban, FileText, User as UserIcon, 
  MapPin, Maximize, Banknote, Calendar, RefreshCw, UserPlus
} from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import ConfirmModal from '../../components/ConfirmModal';
import toast from 'react-hot-toast';

const ShopDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { userProfile } = useAuth();
  
  const [shop, setShop] = useState(null);
  const [owner, setOwner] = useState(null);
  const [sale, setSale] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    fetchShopData();
  }, [id]);

  const fetchShopData = async () => {
    setLoading(true);
    try {
      const shopData = await getShopById(id);
      if (!shopData) {
        toast.error("Shop not found");
        navigate('/shops');
        return;
      }
      setShop(shopData);

      // If sold, fetch sale and owner details
      if (shopData.currentOwnerId) {
        const ownerData = await getOwnerById(shopData.currentOwnerId);
        setOwner(ownerData);
      }
      if (shopData.saleId) {
        const sales = await getSaleByShopId(id);
        if (sales && sales.length > 0) {
          setSale(sales[0]); // Get the most recent active sale
        }
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load shop details");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelShop = async () => {
    setCancelling(true);
    try {
      await cancelShop(id, userProfile);
      toast.success("Shop cancelled successfully");
      setIsCancelModalOpen(false);
      fetchShopData();
    } catch (err) {
      toast.error("Failed to cancel shop");
    } finally {
      setCancelling(false);
    }
  };

  const handleRestoreShop = async () => {
    setCancelling(true);
    try {
      await restoreShop(id, userProfile);
      toast.success("Shop reactivated successfully");
      setIsRestoreModalOpen(false);
      fetchShopData();
    } catch (err) {
      toast.error("Failed to reactivate shop");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen />;
  if (!shop) return null;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-white border border-slate-200 text-slate-700 rounded-xl shadow-sm">
            <Store size={28} />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Shop {shop.shopCode}</h1>
            </div>
            <p className="text-slate-500 font-medium">{shop.marketName} • {shop.sizeCategory}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <StatusBadge status={shop.inventoryStatus} />
          {(shop.inventoryStatus === SHOP_STATUS.AVAILABLE || shop.inventoryStatus === SHOP_STATUS.RESERVED) && (
            <Link
              to="/sales/new"
              state={{ shopId: shop.id }}
              className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl shadow-sm hover:bg-slate-800 hover:shadow transition-all"
            >
              Sell Shop
            </Link>
          )}

          {(shop.inventoryStatus === SHOP_STATUS.SOLD || 
            shop.inventoryStatus === SHOP_STATUS.TRANSFERRED || 
            (shop.inventoryStatus === SHOP_STATUS.RESERVED && shop.currentOwnerId)) && (
            <Link
              to="/transfers/new"
              state={{ shopId: shop.id }}
              className="px-4 py-2 bg-purple-600 text-white font-bold rounded-xl shadow-sm hover:bg-purple-700 hover:shadow transition-all"
            >
              Transfer Shop
            </Link>
          )}
          
          <Link
            to={`/shops/${shop.id}/edit`}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl shadow-sm hover:bg-slate-50 transition-all flex items-center gap-2"
          >
            <Edit size={16} /> Edit
          </Link>
          
          {shop.inventoryStatus !== SHOP_STATUS.CANCELLED && shop.inventoryStatus === SHOP_STATUS.AVAILABLE && (
            <button
              onClick={() => setIsCancelModalOpen(true)}
              className="p-2 bg-slate-200 text-slate-800 hover:bg-slate-300 font-bold border border-slate-300 rounded-xl shadow-sm transition-all"
              title="Cancel Shop"
            >
              <Ban size={20} className="text-danger-500"/>
            </button>
          )}

          {shop.inventoryStatus === SHOP_STATUS.CANCELLED && (
            <button
              onClick={() => setIsRestoreModalOpen(true)}
              className="p-2 bg-slate-900 text-white font-bold border border-transparent rounded-xl shadow-sm hover:bg-slate-800 transition-all flex items-center gap-2 px-4"
              title="Reactivate Shop"
            >
              <RefreshCw size={16} /> Reactivate
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column - Shop Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <FileText size={20} className="text-primary-500" /> Property Details
              </h2>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-y-6 gap-x-4">
                <div>
                  <p className="text-sm font-medium text-slate-500 flex items-center gap-1.5 mb-1"><Hash size={14}/> Shop No</p>
                  <p className="font-semibold text-slate-900">{shop.shopNo}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500 flex items-center gap-1.5 mb-1"><Store size={14}/> Market</p>
                  <p className="font-semibold text-slate-900">{shop.marketName}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500 flex items-center gap-1.5 mb-1"><Maximize size={14}/> Area (Sq Ft)</p>
                  <p className="font-semibold text-slate-900">{shop.calculatedAreaSqFt}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500 flex items-center gap-1.5 mb-1"><Banknote size={14}/> Total Price</p>
                  <p className="text-2xl font-bold text-slate-900 tracking-tight">{formatCurrency(shop.totalPrice)}</p>
                </div>
              </div>
              
              {shop.remarks && (
                <div className="mt-6 pt-4 border-t border-slate-100">
                  <p className="text-sm font-medium text-slate-500 mb-1">Remarks</p>
                  <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-xl">{shop.remarks}</p>
                </div>
              )}
            </div>
          </div>
          
          {/* Active Sale Information (If sold) */}
          {sale && (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Banknote size={20} className="text-success-500" /> Sale Agreement
                </h2>
                <StatusBadge status={sale.saleStatus} />
              </div>
              <div className="p-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-y-6 gap-x-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Property Type / Category</p>
                    <p className="text-lg font-bold text-slate-900">{shop.use || '—'}</p>
                  </div>
                   <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Sale Date</p>
                    <p className="font-semibold text-slate-900">{formatDate(sale.saleDate)}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Net Price</p>
                    <p className="font-semibold text-slate-900">{formatCurrency(sale.netSalePrice)}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Received</p>
                    <p className="font-bold text-success-600">{formatCurrency(sale.receivedAmount)}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Pending</p>
                    <p className="font-bold text-danger-600">{formatCurrency(sale.pendingAmount)}</p>
                  </div>
                </div>
                
                {sale.paymentType === 'Installments' && (
                  <div className="mt-6">
                    <Link 
                      to={`/installments/${sale.id}`}
                      className="inline-flex items-center justify-center w-full py-2 bg-primary-50 text-primary-700 font-bold rounded-xl hover:bg-primary-100 transition-colors"
                    >
                      View Installment Schedule
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Owner Details */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <UserIcon size={20} className="text-primary-500" /> Current Owner
              </h2>
            </div>
            
            {owner ? (
              <div className="p-6 space-y-4">
                <div className="text-center pb-4 border-b border-slate-100">
                  <div className="w-16 h-16 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center mx-auto mb-3">
                    <span className="text-xl font-bold">{owner.fullName.charAt(0)}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{owner.fullName}</h3>
                  <p className="text-sm text-slate-500">{owner.phoneNumber}</p>
                </div>
                
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium">Father Name</span>
                    <span className="text-slate-900 font-medium text-right">{owner.fatherName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium">CNIC</span>
                    <span className="text-slate-900 font-medium text-right">{owner.cnic}</span>
                  </div>
                  <div className="flex justify-between pt-2 mt-2 border-t border-slate-100">
                    <span className="text-slate-500 font-medium">Ownership Since</span>
                    <span className="text-slate-900 font-medium text-right">{formatDate(shop.updatedAt)}</span>
                  </div>
                </div>
                
                <div className="pt-4 mt-2 border-t border-slate-100 text-center">
                  <Link to={`/owners/${owner.id}`} className="text-primary-600 font-bold hover:underline text-sm">
                    View Full Profile
                  </Link>
                </div>
              </div>
            ) : (
              <div className="p-6 space-y-4">
                <div className="text-center pb-4 border-b border-slate-100">
                  <div className="w-16 h-16 bg-slate-900 text-white rounded-full flex items-center justify-center mx-auto mb-3">
                    <span className="text-xl font-bold">C</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{shop.currentOwnerName || 'Cant Commercial Market'}</h3>
                  <p className="text-sm text-slate-500">Developer Owned</p>
                </div>
                <div className="p-4 text-center text-slate-500 text-sm">
                  This shop is currently available for sale.
                </div>
              </div>
            )}
          </div>
          
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden p-5">
             <h2 className="text-sm font-bold text-slate-800 mb-3">System Info</h2>
             <div className="space-y-2 text-xs text-slate-500">
               <p className="flex justify-between"><span>Created:</span> <span>{formatDate(shop.createdAt)}</span></p>
               <p className="flex justify-between"><span>Last Updated:</span> <span>{formatDate(shop.updatedAt)}</span></p>
             </div>
          </div>
        </div>

      </div>

      <ConfirmModal
        isOpen={isCancelModalOpen}
        title="Cancel Shop?"
        message={`Are you sure you want to cancel shop ${shop.shopCode}? This will mark it as Cancelled and remove it from active inventory. It cannot be sold while cancelled.`}
        onConfirm={handleCancelShop}
        onCancel={() => setIsCancelModalOpen(false)}
        confirmText="Yes, Cancel Shop"
        isDanger={true}
        isLoading={cancelling}
      />

      <ConfirmModal
        isOpen={isRestoreModalOpen}
        title="Reactivate Shop?"
        message={`Are you sure you want to reactivate shop ${shop.shopCode}? This will make it Available for sale again.`}
        onConfirm={handleRestoreShop}
        onCancel={() => setIsRestoreModalOpen(false)}
        confirmText="Yes, Reactivate Shop"
        isDanger={false}
        isLoading={cancelling}
      />
    </div>
  );
};

// Simple Hash Icon component since Lucide Hash was having issues in some older versions
const Hash = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <line x1="4" y1="9" x2="20" y2="9"></line><line x1="4" y1="15" x2="20" y2="15"></line><line x1="10" y1="3" x2="8" y2="21"></line><line x1="16" y1="3" x2="14" y2="21"></line>
  </svg>
);

export default ShopDetail;
