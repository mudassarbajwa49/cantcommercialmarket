import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, Store, Users, FileText, 
  CreditCard, Files, Settings, LogOut, ShieldAlert,
  ArrowRightLeft, FileClock
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useRole } from '../hooks/useRole';
import { logoutUser } from '../services/authService';
import toast from 'react-hot-toast';

const Sidebar = ({ isOpen, setIsOpen }) => {
  const { userProfile } = useAuth();
  const { canAccessTechnical } = useRole();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logoutUser();
      navigate('/login');
    } catch (err) {
      toast.error('Failed to logout');
    }
  };

  const navClasses = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 ${
      isActive
        ? 'bg-slate-900 text-white shadow-md shadow-primary-900/50 font-medium'
        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
    }`;

  const renderLinks = () => (
    <>
      <div className="px-3 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">Business</div>
      <NavLink to="/dashboard" onClick={() => setIsOpen(false)} className={navClasses}>
        <LayoutDashboard size={20} /> Dashboard
      </NavLink>
      <NavLink to="/shops" onClick={() => setIsOpen(false)} className={navClasses}>
        <Store size={20} /> Shops
      </NavLink>
      <NavLink to="/owners" onClick={() => setIsOpen(false)} className={navClasses}>
        <Users size={20} /> Owners
      </NavLink>
      <NavLink to="/payments" onClick={() => setIsOpen(false)} className={navClasses}>
        <CreditCard size={20} /> Payments
      </NavLink>
      <NavLink to="/documents" onClick={() => setIsOpen(false)} className={navClasses}>
        <Files size={20} /> Documents
      </NavLink>
      <NavLink to="/reports" onClick={() => setIsOpen(false)} className={navClasses}>
        <FileText size={20} /> Reports
      </NavLink>

      {/* Developer Only Section */}
      {canAccessTechnical && (
        <>
          <div className="px-3 mt-6 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">Developer</div>
          <NavLink to="/users" onClick={() => setIsOpen(false)} className={navClasses}>
            <ShieldAlert size={20} /> Users & Roles
          </NavLink>
          <NavLink to="/activity-logs" onClick={() => setIsOpen(false)} className={navClasses}>
            <FileClock size={20} /> Activity Logs
          </NavLink>
          <NavLink to="/backup" onClick={() => setIsOpen(false)} className={navClasses}>
            <ArrowRightLeft size={20} /> Backup & Restore
          </NavLink>
          <NavLink to="/system-settings" onClick={() => setIsOpen(false)} className={navClasses}>
            <Settings size={20} /> System Config
          </NavLink>
        </>
      )}

      {/* General Settings */}
      <div className="px-3 mt-6 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">Preferences</div>
      <NavLink to="/settings" onClick={() => setIsOpen(false)} className={navClasses}>
        <Settings size={20} /> Settings
      </NavLink>
    </>
  );

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm md:hidden transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside className={`
        fixed md:static inset-y-0 left-0 z-50 w-72 bg-slate-900 border-r border-slate-800 
        flex flex-col transform transition-transform duration-300 ease-in-out shadow-2xl md:shadow-none
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        {/* Logo / Header */}
        <div className="h-16 flex items-center px-6 border-b border-slate-800 shrink-0 bg-slate-900">
          <div className="flex items-center gap-3 text-white">
            <Store className="w-8 h-8 p-1.5 bg-slate-900 rounded-lg text-white shadow-lg shadow-primary-900/50" />
            <span className="font-bold text-lg tracking-tight">Market System</span>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1 scrollbar-hide">
          {renderLinks()}
        </div>

        {/* User Profile & Logout */}
        <div className="p-4 border-t border-slate-800 bg-slate-900 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex flex-col overflow-hidden">
              <span className="text-sm font-medium text-white truncate">{userProfile?.name || 'User'}</span>
              <span className="text-xs text-slate-400 capitalize">{userProfile?.role || 'Guest'}</span>
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-danger-400 hover:bg-slate-800 rounded-xl transition-colors"
              title="Logout"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
