import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import LoadingSpinner from '../components/LoadingSpinner';

const RoleBasedRoute = ({ allowedRoles }) => {
  const { userProfile, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  // If user role is not in the allowed array, redirect to dashboard
  if (!userProfile || !allowedRoles.includes(userProfile.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

export default RoleBasedRoute;
