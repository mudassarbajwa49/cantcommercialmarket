import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getInstallmentsBySaleId, refreshInstallmentStatuses } from '../../services/installmentService';
import { getSaleById } from '../../services/saleService';
import { getShopById } from '../../services/shopService';
import { getOwnerById } from '../../services/ownerService';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { INSTALLMENT_STATUS } from '../../utils/constants';
import { 
  Calendar, Store, User, Banknote, CheckCircle2, 
  Clock, AlertTriangle, ArrowLeft, CreditCard
} from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import toast from 'react-hot-toast';

const InstallmentDetail = () => {
  const { saleId } = useParams();
  const navigate = useNavigate();
  
  const [installments, setInstallments] = useState([]);
  const [sale, setSale] = useState(null);
  const [shop, setShop] = useState(null);
  const [owner, setOwner] = useState(null);
  const [loading, setLoading] = useState(true);

  // For multi-select payment
  const [selectedInstIds, setSelectedInstIds] = useState([]);

  useEffect(() => {
    fetchData();
  }, [saleId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Refresh overdue statuses before fetching
      await refreshInstallmentStatuses(saleId);
      
      const [instData, saleData] = await Promise.all([
        getInstallmentsBySaleId(saleId),
        getSaleById(saleId)
      ]);
      
      setInstallments(instData);
      
      if (saleData) {
        setSale(saleData);
        const [shopData, ownerData] = await Promise.all([
          getShopById(saleData.shopId),
          getOwnerById(saleData.ownerId)
        ]);
        setShop(shopData);
        setOwner(ownerData);
      } else {
        toast.error("Sale record not found");
        navigate('/shops');
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load installments");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectInstallment = (id, amount) => {
    setSelectedInstIds(prev => {
      if (prev.includes(id)) {
        return prev.filter(i => i !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handlePaySelected = () => {
    if (selectedInstIds.length === 0) return;
    
    // Calculate total remaining for selected
    const totalToPay = installments
      .filter(i => selectedInstIds.includes(i.id))
      .reduce((sum, i) => sum + Number(i.remainingAmount), 0);

    navigate('/payments/receive', {
      state: {
        shopId: sale.shopId,
        installmentIds: selectedInstIds,
        amount: totalToPay
      }
    });
  };

  if (loading) return <LoadingSpinner fullScreen />;
  if (!sale || !shop) return null;

  // Stats
  const totalPaid = installments.reduce((sum, i) => sum + Number(i.paidAmount), 0);
  const totalRemaining = installments.reduce((sum, i) => sum + Number(i.remainingAmount), 0);
  const totalInstallments = installments.length;
  const paidCount = installments.filter(i => i.status === INSTALLMENT_STATUS.PAID).length;
  const overdueCount = installments.filter(i => i.status === INSTALLMENT_STATUS.OVERDUE).length;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(`/shops/${shop.id}`)}
            className="p-2 bg-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-300 border border-slate-300 rounded-xl transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Installment Schedule</h1>
            <p className="text-slate-500 text-sm font-medium">Shop {shop.shopNo} • {shop.marketName}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Left/Top Stats Column */}
        <div className="lg:col-span-1 space-y-4">
          
          <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Store size={16} /> Property Info
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Shop No</span>
                <span className="font-bold text-slate-900">{shop.shopNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Market</span>
                <span className="font-bold text-slate-900 text-right">{shop.marketName}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-slate-100">
                <span className="text-slate-500">Owner</span>
                <span className="font-bold text-primary-600 text-right">{owner?.fullName}</span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Banknote size={16} /> Summary
            </h3>
            <div className="space-y-4">
              <div>
                <p className="text-xs text-slate-500 font-medium mb-1">Total Installment Value</p>
                <p className="font-bold text-slate-900 text-lg">{formatCurrency(totalPaid + totalRemaining)}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100">
                <div>
                   <p className="text-xs text-slate-500 font-medium mb-1">Paid</p>
                   <p className="font-bold text-success-600">{formatCurrency(totalPaid)}</p>
                </div>
                <div>
                   <p className="text-xs text-slate-500 font-medium mb-1">Pending</p>
                   <p className="font-bold text-danger-600">{formatCurrency(totalRemaining)}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Calendar size={16} /> Progress
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 flex items-center gap-1.5"><CheckCircle2 size={16} className="text-success-500"/> Paid</span>
                <span className="font-bold text-slate-900">{paidCount} / {totalInstallments}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 flex items-center gap-1.5"><Clock size={16} className="text-warning-500"/> Pending</span>
                <span className="font-bold text-slate-900">{totalInstallments - paidCount - overdueCount}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 flex items-center gap-1.5"><AlertTriangle size={16} className="text-danger-500"/> Overdue</span>
                <span className="font-bold text-danger-600">{overdueCount}</span>
              </div>
            </div>
          </div>
          
        </div>

        {/* Right/Main Table Area */}
        <div className="lg:col-span-3">
          <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden flex flex-col h-full">
            
            {/* Toolbar */}
            <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-center gap-4">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Calendar size={20} className="text-primary-500" /> Schedule Details
              </h2>
              
              <button
                onClick={handlePaySelected}
                disabled={selectedInstIds.length === 0}
                className="w-full sm:w-auto px-4 py-2 bg-slate-900 text-white font-bold rounded-xl shadow-sm hover:bg-slate-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <CreditCard size={18} />
                Pay Selected ({selectedInstIds.length})
              </button>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3 w-10 text-center">
                      {/* Select All Checkbox could go here, but omitted for simplicity */}
                    </th>
                    <th className="px-4 py-3">No.</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Remaining</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {installments.map((inst) => {
                    const isPaid = inst.status === INSTALLMENT_STATUS.PAID;
                    const isOverdue = inst.status === INSTALLMENT_STATUS.OVERDUE;
                    
                    return (
                      <tr 
                        key={inst.id} 
                        className={`hover:bg-slate-50 transition-colors ${isPaid ? 'bg-success-50/30' : isOverdue ? 'bg-danger-50/30' : ''}`}
                      >
                        <td className="px-4 py-3.5 text-center">
                          {!isPaid && (
                            <input 
                              type="checkbox" 
                              className="w-4 h-4 text-primary-600 border-slate-300 rounded focus:ring-primary-500 cursor-pointer"
                              checked={selectedInstIds.includes(inst.id)}
                              onChange={() => handleSelectInstallment(inst.id, inst.remainingAmount)}
                            />
                          )}
                        </td>
                        <td className="px-4 py-3.5 font-bold text-slate-900">
                          {inst.installmentNo}
                        </td>
                        <td className={`px-4 py-3.5 font-medium ${isOverdue ? 'text-danger-600' : 'text-slate-700'}`}>
                          {formatDate(inst.dueDate)}
                        </td>
                        <td className="px-4 py-3.5 font-medium text-slate-900">
                          {formatCurrency(inst.amount)}
                        </td>
                        <td className="px-4 py-3.5 font-bold text-slate-900">
                          {formatCurrency(inst.remainingAmount)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={inst.status} />
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          {!isPaid ? (
                            <button
                              onClick={() => {
                                setSelectedInstIds([inst.id]);
                                setTimeout(() => {
                                  navigate('/payments/receive', {
                                    state: {
                                      shopId: sale.shopId,
                                      installmentIds: [inst.id],
                                      amount: inst.remainingAmount
                                    }
                                  });
                                }, 100);
                              }}
                              className="text-xs font-bold text-success-600 hover:text-success-800 bg-success-100 px-3 py-1.5 rounded-lg transition-colors"
                            >
                              Pay Now
                            </button>
                          ) : (
                            <span className="text-xs font-medium text-slate-400">
                              Paid {formatDate(inst.paidDate)}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default InstallmentDetail;
