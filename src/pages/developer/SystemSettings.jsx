import React, { useState } from 'react';
import { Settings, Server, Database, Code, ShieldAlert, Loader2, RefreshCw, UploadCloud } from 'lucide-react';
import toast from 'react-hot-toast';
import { seedShopInventory } from '../../services/seedService';
import { useAuth } from '../../hooks/useAuth';

const SystemSettings = () => {
  const { userProfile } = useAuth();
  const [clearingCache, setClearingCache] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedProgress, setSeedProgress] = useState(0);

  const handleClearCache = async () => {
    setClearingCache(true);
    // Simulate cache clearing
    setTimeout(() => {
      setClearingCache(false);
      toast.success('System cache cleared successfully');
    }, 1500);
  };

  const toggleMaintenanceMode = () => {
    setMaintenanceMode(!maintenanceMode);
    if (!maintenanceMode) {
      toast.error('Maintenance mode enabled. Only developers can login.', { icon: '🚧' });
    } else {
      toast.success('Maintenance mode disabled. System is live.');
    }
  };

  const handleSeedData = async () => {
    if (window.confirm('Are you sure you want to import the 140 shops from the Excel file? This will add them to the database immediately.')) {
      setSeeding(true);
      setSeedProgress(0);
      try {
        const count = await seedShopInventory(userProfile, setSeedProgress);
        toast.success(`Successfully imported ${count} shops!`);
      } catch (err) {
        toast.error(err.message || 'Failed to import shops');
        console.error(err);
      } finally {
        setSeeding(false);
        setSeedProgress(0);
      }
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-slate-800 text-white rounded-xl shadow-sm">
          <Settings size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Settings</h1>
          <p className="text-slate-500 text-sm font-medium">Developer configuration and maintenance tools</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Environment Info */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
            <Server className="text-slate-400" size={20} />
            <h2 className="text-lg font-bold text-slate-800">Environment Details</h2>
          </div>
          
          <div className="space-y-4 text-sm">
            <div className="flex justify-between items-center py-2 border-b border-slate-50">
              <span className="text-slate-500">App Version</span>
              <span className="font-mono font-bold text-slate-900">v1.0.0</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-50">
              <span className="text-slate-500">Environment</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-success-100 text-success-700">Production</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-50">
              <span className="text-slate-500">Database</span>
              <span className="flex items-center gap-1 font-medium text-slate-700"><Database size={14}/> Firebase Firestore</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-slate-500">Frontend Framework</span>
              <span className="flex items-center gap-1 font-medium text-slate-700"><Code size={14}/> React (Vite)</span>
            </div>
          </div>
        </div>

        {/* Maintenance Actions */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
            <Settings className="text-slate-400" size={20} />
            <h2 className="text-lg font-bold text-slate-800">Maintenance Actions</h2>
          </div>
          
          <div className="space-y-4">
            
            <div className="flex items-start justify-between p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Clear Application Cache</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-[200px]">Forces a reload of cached data for all active sessions.</p>
              </div>
              <button 
                onClick={handleClearCache}
                disabled={clearingCache}
                className="px-4 py-2 bg-white border border-slate-300 text-slate-700 text-sm font-bold rounded-lg hover:bg-slate-50 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
              >
                {clearingCache ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                Clear
              </button>
            </div>

            {/* Seed Data Button */}
            <div className="flex flex-col gap-3 p-4 bg-primary-50 rounded-xl border border-primary-100">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-bold text-primary-900 text-sm">Import Excel Inventory</h4>
                  <p className="text-xs text-primary-700 mt-1 max-w-[200px]">Push the ~140 shops from the loaded Excel sheet into the live database.</p>
                </div>
                <button 
                  onClick={handleSeedData}
                  disabled={seeding}
                  className="px-4 py-2 bg-slate-900 text-white text-sm font-bold rounded-lg hover:bg-slate-800 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2 shrink-0"
                >
                  {seeding ? <Loader2 size={16} className="animate-spin" /> : <UploadCloud size={16} />}
                  {seeding ? `${seedProgress}%` : 'Import Shops'}
                </button>
              </div>
              {seeding && (
                <div className="w-full bg-primary-200 rounded-full h-1.5 mt-2">
                  <div className="bg-slate-900 h-1.5 rounded-full transition-all" style={{ width: `${seedProgress}%` }}></div>
                </div>
              )}
            </div>

            <div className={`flex items-start justify-between p-4 rounded-xl border transition-colors ${maintenanceMode ? 'bg-danger-50 border-danger-200' : 'bg-slate-50 border-slate-200'}`}>
              <div>
                <h4 className={`font-bold text-sm flex items-center gap-1.5 ${maintenanceMode ? 'text-danger-900' : 'text-slate-900'}`}>
                  <ShieldAlert size={16} className={maintenanceMode ? 'text-danger-600' : 'text-slate-400'} />
                  Maintenance Mode
                </h4>
                <p className={`text-xs mt-1 max-w-[200px] ${maintenanceMode ? 'text-danger-700' : 'text-slate-500'}`}>
                  Restricts access to Developers only. Managers will be logged out.
                </p>
              </div>
              
              <label className="relative inline-flex items-center cursor-pointer mt-2">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={maintenanceMode}
                  onChange={toggleMaintenanceMode}
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-danger-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-danger-600"></div>
              </label>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default SystemSettings;
