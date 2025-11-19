import { store } from '@/store/store';
import { loginSuccess, logout } from '@/features/auth/authSlice';
import { setAuthTokens, removeAuthTokens } from '@/lib/auth';
import axios from 'axios';
import { toast } from 'react-toastify';
import { buildUrl } from '@/utils/urlBuilder';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Token management functions
const saveTokens = (access, refresh) => {
  localStorage.setItem('accessToken', access);
  if (refresh) {
    localStorage.setItem('refreshToken', refresh);
  }
};

const removeTokens = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
};

// Get the redirect path based on user role
const getRedirectPath = (role) => {
  switch (role?.toLowerCase()) {
    case 'admin':
      return '/admin/dashboard';
    case 'restaurant_manager':
      return '/resmanager/dashboard';
    default:
      return '/'; // Default to home page for customers
  }
};

export const authService = {
  login: async (userData) => {
    try {
      const url = buildUrl(`${API_URL}/users/login/`);
      const response = await axios.post(url, userData);
      const { access, refresh, email, role } = response.data;
      
      // Save both access and refresh tokens
      setAuthTokens(access, refresh);
      
      // Update Redux store with user info
      store.dispatch(loginSuccess({ 
        user: { email, role },
        token: access 
      }));

      // Show success message
      toast.success('Login successful!');
      
      // Return success with redirect path
      return { 
        success: true,
        redirectTo: getRedirectPath(role)
      };
    } catch (error) {
      console.error('Login failed:', error);
      const errorMessage = error?.response?.data?.detail 
        ? error?.response?.data?.detail 
        : error?.message || 'Login failed. Please try again.';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  },

  logout: () => {
    // Remove both tokens
    removeAuthTokens();
    // Clear Redux store
    store.dispatch(logout());
    // Show success message
    toast.success('Logged out successfully');
  },

  register: async (userData) => {
    try {
      const url = buildUrl(`${API_URL}/users/register/`);
      const response = await axios.post(url, userData);
      const { access, refresh, email, role } = response.data;
      
      // Save both access and refresh tokens
      setAuthTokens(access, refresh);
      
      // Update Redux store with user info
      store.dispatch(loginSuccess({ 
        user: { email, role },
        token: access 
      }));

      // Show success message
      toast.success('Registration successful!');
      
      // Return success with redirect path
      return { 
        success: true,
        redirectTo: getRedirectPath(role)
      };
    } catch (error) {
      console.error('User registration failed:', error);
      const errorMessage = error?.response?.data?.detail 
        ? error?.response?.data?.detail 
        : error?.message || 'User registration failed.';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  },

  // Helper method to get the current access token
  getAccessToken: () => {
    return localStorage.getItem('accessToken');
  },

  // Helper method to get the current refresh token
  getRefreshToken: () => {
    return localStorage.getItem('refreshToken');
  }
};
