import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ROLES } from '../utils/constants';

// Layouts & Route Guards
import AppLayout from '../layouts/AppLayout';
import ProtectedRoute from './ProtectedRoute';
import RoleBasedRoute from './RoleBasedRoute';

// Public Pages
import Login from '../pages/Login';
import Setup from '../pages/Setup';

// Protected Pages (Business Operations)
import Dashboard from '../pages/Dashboard';
import Shops from '../pages/shops/Shops';
import AddShop from '../pages/shops/AddShop';
import EditShop from '../pages/shops/EditShop';
import ShopDetail from '../pages/shops/ShopDetail';
import Owners from '../pages/owners/Owners';
import AddOwner from '../pages/owners/AddOwner';
import OwnerDetail from '../pages/owners/OwnerDetail';
import SellShop from '../pages/sales/SellShop';
import AllocateShop from '../pages/shops/AllocateShop';
import Payments from '../pages/payments/Payments';
import ReceivePayment from '../pages/payments/ReceivePayment';
import InstallmentDetail from '../pages/installments/InstallmentDetail';
import Documents from '../pages/documents/Documents';
import TransferOwnership from '../pages/transfers/TransferOwnership';
import Reports from '../pages/reports/Reports';
import Settings from '../pages/Settings';
import ActivityLogs from '../pages/developer/ActivityLogs';

// Developer Only Pages
import Backup from '../pages/backup/Backup';
import Users from '../pages/users/Users';
import SystemSettings from '../pages/developer/SystemSettings';
import TechnicalLogs from '../pages/developer/TechnicalLogs';

const AppRouter = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/setup" element={<Setup />} />

      {/* Protected Routes inside App Layout */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          
          <Route path="/shops" element={<Shops />} />
          <Route path="/shops/add" element={<AddShop />} />
          <Route path="/shops/allocate" element={<AllocateShop />} />
          <Route path="/shops/:id" element={<ShopDetail />} />
          <Route path="/shops/:id/edit" element={<EditShop />} />

          {/* Owners */}
          <Route path="/owners" element={<Owners />} />
          <Route path="/owners/add" element={<AddOwner />} />
          <Route path="/owners/:id" element={<OwnerDetail />} />

          {/* Sales */}
          <Route path="/sales/new" element={<SellShop />} />

          {/* Payments & Installments */}
          <Route path="/payments" element={<Payments />} />
          <Route path="/payments/receive" element={<ReceivePayment />} />
          <Route path="/installments/:saleId" element={<InstallmentDetail />} />

          {/* Documents & Transfers */}
          <Route path="/documents" element={<Documents />} />
          <Route path="/transfers/new" element={<TransferOwnership />} />

          {/* Reports & Logs */}
          <Route path="/reports" element={<Reports />} />
          <Route path="/activity-logs" element={<ActivityLogs />} />
          
          {/* Settings */}
          <Route path="/settings" element={<Settings />} />

          {/* Developer-Only Technical Routes */}
          <Route element={<RoleBasedRoute allowedRoles={[ROLES.DEVELOPER]} />}>
            <Route path="/users" element={<Users />} />
            <Route path="/backup" element={<Backup />} />
            <Route path="/system-settings" element={<SystemSettings />} />
            <Route path="/technical-logs" element={<TechnicalLogs />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Route>
    </Routes>
  );
};

export default AppRouter;
