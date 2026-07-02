import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { auth } from '../firebase/config';
import { Settings as SettingsIcon, Key, User, Shield, AlertTriangle, Loader2 } from 'lucide-react';
import FormInput from '../components/FormInput';
import toast from 'react-hot-toast';

const Settings = () => {
  const { userProfile, logout } = useAuth();
  const [loading, setLoading] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      // Re-authenticate user
      const user = auth.currentUser;
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      
      // Update password
      await updatePassword(user, newPassword);
      
      toast.success('Password updated successfully. Please login again.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      
      // Force logout after password change
      await logout();
    } catch (err) {
      console.error(err);
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        toast.error('Incorrect current password');
      } else {
        toast.error('Failed to update password');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto pb-12">
      
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-3 bg-slate-200 text-slate-700 rounded-xl">
          <SettingsIcon size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Account Settings</h1>
          <p className="text-slate-500 text-sm font-medium">Manage your profile and security</p>
        </div>
      </div>

      {/* Profile Overview */}
      <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <div className="w-24 h-24 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center text-3xl font-bold shrink-0">
          {userProfile?.name?.charAt(0) || <User size={40} />}
        </div>
        <div className="text-center sm:text-left">
          <h2 className="text-2xl font-bold text-slate-900">{userProfile?.name}</h2>
          <p className="text-slate-500">{userProfile?.email}</p>
          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 text-slate-700 rounded-lg text-sm font-bold capitalize">
            <Shield size={14} className={userProfile?.role === 'developer' ? 'text-primary-600' : 'text-slate-500'} />
            {userProfile?.role}
          </div>
        </div>
      </div>

      {/* Change Password */}
      <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
        <div className="p-6 md:p-8 border-b border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Key size={20} className="text-primary-500" /> Change Password
          </h3>
          <p className="text-sm text-slate-500 mt-1">Update your account password. You will be logged out upon success.</p>
        </div>
        
        <form onSubmit={handlePasswordChange} className="p-6 md:p-8 space-y-6">
          <FormInput
            id="currentPassword"
            type="password"
            label="Current Password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
            <FormInput
              id="newPassword"
              type="password"
              label="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <FormInput
              id="confirmPassword"
              type="password"
              label="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          {newPassword && confirmPassword && newPassword !== confirmPassword && (
            <p className="text-sm text-danger-500 flex items-center gap-1.5 animate-in fade-in">
              <AlertTriangle size={14} /> Passwords do not match
            </p>
          )}

          <div className="flex justify-end pt-4">
            <button
              type="submit"
              disabled={loading || !currentPassword || !newPassword || !confirmPassword || newPassword !== confirmPassword}
              className="px-6 py-2.5 text-sm font-bold text-white bg-slate-900 border border-transparent rounded-xl hover:bg-slate-800 shadow-sm transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {loading && <Loader2 size={18} className="animate-spin" />}
              Update Password
            </button>
          </div>
        </form>
      </div>

    </div>
  );
};

export default Settings;
