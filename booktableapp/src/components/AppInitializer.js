import { useEffect } from 'react';

import { fetchUserInfo } from '@/services/userService';


const AppInitializer = ({ children }) => {


  useEffect(() => {
    const initializeApp = async () => {
      // Check for token in localStorage
      const token = localStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY);
      if (token) {
        try {
          // If token exists, set authentication state
         
          // Fetch user info
          await fetchUserInfo();
        } catch (error) {
          console.error('Failed to fetch user info:', error);
          // Clear token if there's an error
          localStorage.removeItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY);
        }
      }
    };

    initializeApp();
  }, []);

  return children;
};

export default AppInitializer; 