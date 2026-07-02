import React, { useState } from 'react';
import { downloadFullBackupPDF } from '../../services/backupService';
import { useAuth } from '../../hooks/useAuth';
import { Database, Download, ShieldAlert, Loader2, Info } from 'lucide-react';
import toast from 'react-hot-toast';

const Backup = () => {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const { userProfile } = useAuth();

  const handleGenerateBackup = async () => {
    setLoading(true);
    setProgress(10);
    
    try {
      // Simulate progress for UI purposes while the service does the heavy lifting
      const progressInterval = setInterval(() => {
        setProgress(p => Math.min(p + 15, 90));
      }, 500);

      await downloadFullBackupPDF(userProfile);
      
      clearInterval(progressInterval);
      setProgress(100);
      toast.success('Backup generated and downloaded successfully!');
      
      setTimeout(() => {
        setProgress(0);
      }, 2000);
    } catch (err) {
      setProgress(0);
      toast.error('Failed to generate backup');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-slate-800 text-white rounded-xl shadow-sm">
          <Database size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Database Backup</h1>
          <p className="text-slate-500 text-sm font-medium">Export system data for safekeeping</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Main Action Area */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm">
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-primary-50 rounded-full flex items-center justify-center mx-auto mb-6 relative">
                <Database size={40} className="text-primary-600" />
                {loading && (
                  <div className="absolute inset-0 rounded-full border-4 border-primary-100 border-t-primary-600 animate-spin"></div>
                )}
              </div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">Export Complete Database</h2>
              <p className="text-slate-500 max-w-md mx-auto">
                Generate a comprehensive PDF report containing all system data including shops, owners, sales, and payment ledgers.
              </p>
            </div>

            {loading && (
              <div className="mb-8">
                <div className="flex justify-between text-sm font-medium text-slate-500 mb-2">
                  <span>Generating Backup...</span>
                  <span>{progress}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div 
                    className="bg-slate-900 h-full transition-all duration-300 rounded-full"
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
              </div>
            )}

            <button
              onClick={handleGenerateBackup}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
            >
              {loading ? (
                <Loader2 size={24} className="animate-spin" />
              ) : (
                <Download size={24} className="group-hover:-translate-y-1 transition-transform" />
              )}
              {loading ? 'Processing Data...' : 'Download System Backup (PDF)'}
            </button>
          </div>
        </div>

        {/* Info Sidebar */}
        <div className="space-y-6">
          <div className="bg-primary-50 border border-primary-100 p-5 rounded-2xl">
            <h3 className="font-bold text-primary-900 flex items-center gap-2 mb-3">
              <Info size={18} className="text-primary-600" /> What's Included?
            </h3>
            <ul className="space-y-2 text-sm text-primary-800">
              <li className="flex items-center gap-2">• Full Shop Inventory</li>
              <li className="flex items-center gap-2">• All Owner Records</li>
              <li className="flex items-center gap-2">• Active & Completed Sales</li>
              <li className="flex items-center gap-2">• Complete Payment Ledger</li>
              <li className="flex items-center gap-2">• Document Metadata</li>
            </ul>
          </div>

          <div className="bg-warning-50 border border-warning-200 p-5 rounded-2xl">
            <h3 className="font-bold text-warning-900 flex items-center gap-2 mb-3">
              <ShieldAlert size={18} className="text-warning-600" /> Security Note
            </h3>
            <p className="text-sm text-warning-800 leading-relaxed">
              Backups contain highly sensitive financial and personal data. Store the exported PDF in a secure, encrypted location. Do not share it over unencrypted channels.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Backup;
