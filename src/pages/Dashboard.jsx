import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDashboardStats } from '../services/reportService';
import { getOverdueInstallments } from '../services/installmentService';
import { formatCurrency } from '../utils/formatters';
import { Store, CreditCard, Users, AlertTriangle, TrendingUp, Banknote } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';

const DashboardCard = ({ title, value, icon: Icon, colorClass, subtitle, onClick }) => (
  <div 
    onClick={onClick}
    className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all relative overflow-hidden group cursor-pointer hover:border-slate-300 transform hover:-translate-y-1"
  >
    <div className={`absolute -right-4 -top-4 w-24 h-24 rounded-full opacity-10 group-hover:scale-150 transition-transform duration-500 ease-in-out ${colorClass}`}></div>
    <div className="flex items-center gap-4 relative z-10">
      <div className={`p-4 rounded-2xl ${colorClass}`}>
        <Icon size={24} className="text-white" />
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <h3 className="text-2xl font-bold text-slate-900 mt-1">{value}</h3>
      </div>
    </div>
    {subtitle && (
      <p className="mt-4 text-sm font-medium text-slate-600 bg-slate-50 p-2 rounded-lg inline-block w-full text-left">
        {subtitle}
      </p>
    )}
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [overdue, setOverdue] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [dashStats, overdueInst] = await Promise.all([
          getDashboardStats(),
          getOverdueInstallments()
        ]);
        setStats(dashStats);
        setOverdue(overdueInst);
      } catch (err) {
        console.error("Dashboard fetch error", err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) return <LoadingSpinner fullScreen />;
  if (!stats) return <div className="text-center p-8">Failed to load dashboard.</div>;

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">Market Overview</h1>
        <p className="text-slate-500 mt-1 font-medium">System statistics and financial summary.</p>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <DashboardCard 
          title="Total Shops" 
          value={stats.totalShops} 
          icon={Store} 
          colorClass="bg-primary-500" 
          subtitle={`${stats.availableShops} Available to Sell`}
          onClick={() => navigate('/shops')}
        />
        <DashboardCard 
          title="Total Owners" 
          value={stats.totalOwners} 
          icon={Users} 
          colorClass="bg-secondary-500" 
          subtitle="Registered Property Buyers"
          onClick={() => navigate('/owners')}
        />
        <DashboardCard 
          title="Total Sold Shops" 
          value={stats.soldShops} 
          icon={Banknote} 
          colorClass="bg-success-500" 
          subtitle={`Out of ${stats.totalShops} total shops`}
          onClick={() => navigate('/shops?filter=sold')}
        />
        <DashboardCard 
          title="Pending Installments" 
          value={`${stats.shopsWithPending} Shops`} 
          icon={TrendingUp} 
          colorClass="bg-warning-500" 
          subtitle={`Total Pending: ${formatCurrency(stats.totalPendingAmount)}`}
          onClick={() => navigate('/shops?filter=pending-installments')}
        />
      </div>

      {/* Overdue Alerts Section */}
      <div 
        className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mt-8 cursor-pointer hover:border-danger-300 transition-colors"
        onClick={() => navigate('/reports')}
      >
        <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-3 bg-danger-50/30">
          <div className="p-2 bg-danger-100 text-danger-600 rounded-xl">
            <AlertTriangle size={20} />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Overdue Installments Alert</h2>
          <span className="ml-auto bg-danger-100 text-danger-700 font-bold px-3 py-1 rounded-full text-sm">
            {overdue.length} found
          </span>
        </div>
        
        {overdue.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            No overdue installments. Great job!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-xs">
                <tr>
                  <th className="px-6 py-4">Inst. No</th>
                  <th className="px-6 py-4">Due Date</th>
                  <th className="px-6 py-4">Amount Due</th>
                  <th className="px-6 py-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overdue.slice(0, 5).map(inst => (
                  <tr key={inst.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-medium">#{inst.installmentNo}</td>
                    <td className="px-6 py-4 text-danger-600 font-medium">
                      {new Date(inst.dueDate.seconds * 1000).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 font-bold">{formatCurrency(inst.remainingAmount)}</td>
                    <td className="px-6 py-4">
                      <a href={`/installments/${inst.saleId}`} className="text-primary-600 font-medium hover:underline flex items-center gap-1">
                        View <CreditCard size={14} />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {overdue.length > 5 && (
              <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 text-center text-sm font-medium text-slate-500">
                And {overdue.length - 5} more overdue.
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
};

export default Dashboard;
