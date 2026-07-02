import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, serverTimestamp, getDocs, collection, query, limit } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { COLLECTIONS, ROLES, USER_STATUS } from '../utils/constants';
import { ShieldAlert, User, Mail, Lock, ArrowRight, Loader2, Info } from 'lucide-react';
import FormInput from '../components/FormInput';
import toast from 'react-hot-toast';

const Setup = () => {
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [canSetup, setCanSetup] = useState(false);
  const navigate = useNavigate();

  const { register, handleSubmit, formState: { errors } } = useForm();

  // Check if system already has users
  React.useEffect(() => {
    const checkUsers = async () => {
      try {
        const snap = await getDocs(query(collection(db, COLLECTIONS.USERS), limit(1)));
        if (snap.empty) {
          setCanSetup(true);
        } else {
          setCanSetup(false);
        }
      } catch (err) {
        console.error("Setup check error:", err);
      } finally {
        setChecking(false);
      }
    };
    checkUsers();
  }, []);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      // 1. Create Auth User
      const userCred = await createUserWithEmailAndPassword(auth, data.email, data.password);
      const uid = userCred.user.uid;

      // 2. Save Developer Profile in Firestore
      await setDoc(doc(db, COLLECTIONS.USERS, uid), {
        uid,
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
        role: ROLES.DEVELOPER,
        status: USER_STATUS.ACTIVE,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: 'system_setup'
      });

      toast.success('System initialized successfully! Welcome Developer.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message || 'Setup failed');
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    );
  }

  if (!canSetup) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center">
          <div className="w-16 h-16 bg-warning-100 text-warning-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Setup Not Allowed</h2>
          <p className="text-slate-600 mb-6">
            The system has already been initialized. You cannot create a new developer account through this page.
          </p>
          <Link to="/login" className="inline-flex justify-center px-6 py-3 border border-transparent rounded-xl text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 transition-colors w-full">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Decorative blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
      <div className="absolute top-[20%] right-[-10%] w-96 h-96 bg-secondary-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
      
      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="flex justify-center">
          <div className="bg-primary-100 p-4 rounded-3xl text-primary-600 shadow-sm border border-primary-200">
            <ShieldAlert className="w-12 h-12" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-slate-900 tracking-tight">
          System Initialization
        </h2>
        <p className="mt-2 text-center text-sm text-slate-600">
          Create the master <span className="font-bold text-primary-600">Developer</span> account.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-white py-8 px-4 shadow-xl sm:rounded-3xl sm:px-10 border border-slate-100">
          
          <div className="mb-6 bg-primary-50 text-primary-800 p-4 rounded-xl text-sm flex gap-3 border border-primary-100">
            <Info className="shrink-0 w-5 h-5 text-primary-600" />
            <p>This page is only accessible when the database is empty. This account will have full technical access.</p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
            <FormInput
              id="name"
              label="Full Name"
              placeholder="System Administrator"
              leftIcon={User}
              error={errors.name}
              {...register('name', { required: 'Name is required' })}
            />

            <FormInput
              id="email"
              type="email"
              label="Email address"
              placeholder="developer@market.com"
              leftIcon={Mail}
              error={errors.email}
              {...register('email', { 
                required: 'Email is required',
                pattern: { value: /\S+@\S+\.\S+/, message: 'Invalid email address' }
              })}
            />

            <FormInput
              id="password"
              type="password"
              label="Password"
              placeholder="Strong password"
              leftIcon={Lock}
              error={errors.password}
              {...register('password', { 
                required: 'Password is required',
                minLength: { value: 6, message: 'Must be at least 6 characters' }
              })}
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors disabled:opacity-50 group"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <div className="flex items-center gap-2">
                  Initialize System <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Setup;
