import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { getAllUsers, createUser, updateUserStatus } from '../../services/userService';
import { useAuth } from '../../hooks/useAuth';
import { ROLES, USER_STATUS } from '../../utils/constants';
import { Users as UsersIcon, UserPlus, Shield, Loader2, Edit2, Ban, CheckCircle } from 'lucide-react';
import DataTable from '../../components/DataTable';
import FormInput from '../../components/FormInput';
import FormSelect from '../../components/FormSelect';
import toast from 'react-hot-toast';

const Users = () => {
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addingUser, setAddingUser] = useState(false);
  
  const { userProfile } = useAuth();
  
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await getAllUsers();
      setUsersList(data);
    } catch (err) {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (data) => {
    setAddingUser(true);
    try {
      await createUser({
        email: data.email,
        password: data.password,
        name: data.name,
        role: data.role
      }, userProfile);
      toast.success('User created successfully');
      setIsAddModalOpen(false);
      reset();
      fetchUsers();
    } catch (err) {
      toast.error(err.message || 'Failed to create user');
    } finally {
      setAddingUser(false);
    }
  };

  const toggleUserStatus = async (user) => {
    // Prevent self-lockout
    if (user.id === userProfile.id) {
      toast.error("You cannot change your own status.");
      return;
    }

    const newStatus = user.status === USER_STATUS.ACTIVE ? USER_STATUS.INACTIVE : USER_STATUS.ACTIVE;
    
    try {
      await updateUserStatus(user.id, newStatus, userProfile);
      toast.success(`User marked as ${newStatus}`);
      fetchUsers();
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const columns = [
    { 
      header: 'Name', 
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold">
            {row.name.charAt(0)}
          </div>
          <span className="font-bold text-slate-900">{row.name}</span>
        </div>
      ) 
    },
    { header: 'Email', accessor: 'email' },
    { 
      header: 'Role', 
      render: (row) => (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold capitalize ${
          row.role === ROLES.DEVELOPER ? 'bg-primary-100 text-primary-700' : 'bg-slate-100 text-slate-700'
        }`}>
          <Shield size={12} /> {row.role}
        </span>
      )
    },
    { 
      header: 'Status', 
      render: (row) => (
        <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold capitalize ${
          row.status === USER_STATUS.ACTIVE ? 'bg-success-100 text-success-700' : 'bg-danger-100 text-danger-700'
        }`}>
          {row.status}
        </span>
      )
    },
    { 
      header: 'Action', 
      render: (row) => (
        <div className="flex items-center gap-2">
          {row.id !== userProfile.id && (
            <button 
              onClick={() => toggleUserStatus(row)}
              className={`p-1.5 rounded-lg transition-colors ${
                row.status === USER_STATUS.ACTIVE 
                  ? 'text-danger-500 hover:bg-danger-50' 
                  : 'text-success-500 hover:bg-success-50'
              }`}
              title={row.status === USER_STATUS.ACTIVE ? 'Deactivate User' : 'Activate User'}
            >
              {row.status === USER_STATUS.ACTIVE ? <Ban size={18} /> : <CheckCircle size={18} />}
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-slate-800 text-white rounded-xl">
            <UsersIcon size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">User Management</h1>
            <p className="text-slate-500 text-sm font-medium">Manage managers and developer access</p>
          </div>
        </div>
        
        <button 
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl hover:bg-slate-800 font-bold shadow-sm transition-all"
        >
          <UserPlus size={18} /> Add User
        </button>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden p-2">
        <DataTable 
          columns={columns} 
          data={usersList} 
          loading={loading} 
        />
      </div>

      {/* Add User Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <UserPlus size={20} className="text-slate-500" /> Create New User
              </h3>
            </div>
            
            <form onSubmit={handleSubmit(handleAddUser)}>
              <div className="p-6 space-y-4">
                <FormInput
                  id="name"
                  label="Full Name"
                  placeholder="John Doe"
                  error={errors.name}
                  {...register('name', { required: 'Name is required' })}
                />
                
                <FormInput
                  id="email"
                  type="email"
                  label="Email Address"
                  placeholder="john@example.com"
                  error={errors.email}
                  {...register('email', { 
                    required: 'Email is required',
                    pattern: { value: /\S+@\S+\.\S+/, message: 'Invalid email' }
                  })}
                />

                <FormSelect
                  id="role"
                  label="System Role"
                  options={[
                    { value: ROLES.MANAGER, label: 'Manager (Business Operations)' },
                    { value: ROLES.DEVELOPER, label: 'Developer (Full Access)' }
                  ]}
                  error={errors.role}
                  {...register('role', { required: 'Role is required' })}
                />

                <FormInput
                  id="password"
                  type="password"
                  label="Temporary Password"
                  placeholder="At least 6 characters"
                  error={errors.password}
                  {...register('password', { 
                    required: 'Password is required',
                    minLength: { value: 6, message: 'Min 6 characters' }
                  })}
                />
                
                <div className="bg-primary-50 text-primary-800 p-3 rounded-xl text-xs flex gap-2">
                  <Shield size={14} className="shrink-0 mt-0.5" />
                  <p>User will be able to log in immediately with these credentials. They can change their password later from Settings.</p>
                </div>
              </div>
              
              <div className="p-5 bg-slate-50 flex justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => { setIsAddModalOpen(false); reset(); }}
                  disabled={addingUser}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingUser}
                  className="px-6 py-2 text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {addingUser && <Loader2 size={16} className="animate-spin" />}
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Users;
