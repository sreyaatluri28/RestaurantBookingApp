import { store } from '@/store/store';
import { fetchWithAuth } from '@/lib/auth';
import { updateUserInfo } from '@/features/auth/authSlice';

const API_URL = process.env.NEXT_PUBLIC_API_URL

export const fetchUserInfo = async () => {
  try {
    const response = await fetchWithAuth(`${API_URL}/users/me/`);

    const data = await response.json();
    // Handle the nested response structure

    if (data.status === 'success' && data.data) {
      // Update user info in Redux store with the nested data
      store.dispatch(updateUserInfo(data.data));
      return data.data;
    } else {
      throw new Error('Invalid response format');
    }
  } catch (error) {
    console.error('Error fetching user info:', error);
    throw error;
  }
}; 