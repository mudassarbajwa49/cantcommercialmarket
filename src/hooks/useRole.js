import { useAuth } from './useAuth';
import { ROLES } from '../utils/constants';

/**
 * Hook to easily check user roles and permissions.
 */
export const useRole = () => {
  const { userProfile } = useAuth();
  
  const role = userProfile?.role || null;

  return {
    isDeveloper: role === ROLES.DEVELOPER,
    isManager: role === ROLES.MANAGER,
    
    // Both Developer and Manager have full business access
    canManageBusiness: role === ROLES.DEVELOPER || role === ROLES.MANAGER,
    
    // Only Developer has technical access
    canAccessTechnical: role === ROLES.DEVELOPER,
    canManageUsers: role === ROLES.DEVELOPER,
    canDownloadBackup: role === ROLES.DEVELOPER,
    canRestoreBackup: role === ROLES.DEVELOPER,
    canViewTechnicalLogs: role === ROLES.DEVELOPER,
  };
};
