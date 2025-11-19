import { useSelector } from 'react-redux';

// Define role hierarchy
export const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  CUSTOMER: 'customer',
};

// Role hierarchy levels (higher number means more privileges)
const ROLE_LEVELS = {
  [ROLES.ADMIN]: 3,
  [ROLES.MANAGER]: 2,
  [ROLES.CUSTOMER]: 1,
};

// Custom hook to check if user has required role
export const useHasRole = (requiredRole) => {
  const { role } = useSelector((state) => state.auth);
  
  if (!role || !requiredRole) return false;
  
  // Check if user's role level is equal to or higher than required role
  return ROLE_LEVELS[role] >= ROLE_LEVELS[requiredRole];
};

// Component wrapper for role-based access control
export const withRoleAccess = (WrappedComponent, requiredRole) => {
  return function RoleBasedComponent(props) {
    const hasAccess = useHasRole(requiredRole);
    
    if (!hasAccess) {
      return <div>Access Denied</div>; // You can customize this message or redirect
    }
    
    return <WrappedComponent {...props} />;
  };
}; 