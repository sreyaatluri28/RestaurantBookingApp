import { fetchWithAuth } from '@/lib/auth';
import { buildUrl } from '@/utils/urlBuilder';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const adminService = {
  // Get all restaurants for admin
  getRestaurants: async ({ page = 1, pageSize = 30, approval_status } = {}) => {
    try {
      const baseUrl = `${API_URL}/restaurants/admin`;
      const url = buildUrl(baseUrl, {
        page,
        page_size: pageSize,
        approval_status
      });

      const response = await fetchWithAuth(url);

      if (!response.ok) {
        throw new Error('Failed to fetch restaurants');
      }

      const result = await response.json();
      return {
        success: true,
        ...result
      };
    } catch (error) {
      console.error('Error fetching restaurants:', error);
      return {
        success: false,
        error: error.message || 'Failed to fetch restaurants',
        data: [],
        pagination: {
          count: 0,
          next: null,
          previous: null,
          current_page: page,
          total_pages: 0,
          page_size: pageSize
        }
      };
    }
  },

  // Approve a restaurant
  approveRestaurant: async (restaurantId) => {
    try {
      if (!restaurantId) {
        throw new Error('Restaurant ID is required');
      }

      const url = buildUrl(`${API_URL}/restaurants/${restaurantId}/approval/`);
      const response = await fetchWithAuth(url, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          approval_status: 'approved'
        })
      });

      if (!response.ok) {
        throw new Error('Failed to approve restaurant');
      }

      const result = await response.json();
      return {
        success: true,
        data: result
      };
    } catch (error) {
      console.error('Error approving restaurant:', error);
      return {
        success: false,
        error: error.message || 'Failed to approve restaurant'
      };
    }
  },

  // Reject a restaurant
  rejectRestaurant: async (restaurantId, rejectionReason) => {
    try {
      if (!restaurantId) {
        throw new Error('Restaurant ID is required');
      }

      if (!rejectionReason) {
        throw new Error('Rejection reason is required');
      }

      const url = buildUrl(`${API_URL}/restaurants/${restaurantId}/approval/`);
      const response = await fetchWithAuth(url, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          approval_status: 'rejected',
          rejection_reason: rejectionReason
        })
      });

      if (!response.ok) {
        throw new Error('Failed to reject restaurant');
      }

      const result = await response.json();
      return {
        success: true,
        data: result
      };
    } catch (error) {
      console.error('Error rejecting restaurant:', error);
      return {
        success: false,
        error: error.message || 'Failed to reject restaurant'
      };
    }
  },

  // Delete a restaurant
  deleteRestaurant: async (restaurantId) => {
    try {
      if (!restaurantId) {
        throw new Error('Restaurant ID is required');
      }

      const url = `${API_URL}/restaurants/${restaurantId}/delete/`;
      const response = await fetchWithAuth(url, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error('Failed to delete restaurant');
      }

      return {
        success: true
      };
    } catch (error) {
      console.error('Error deleting restaurant:', error);
      return {
        success: false,
        error: error.message || 'Failed to delete restaurant'
      };
    }
  },

  async getRestaurantAnalytics() {
    try {
      const response = await fetchWithAuth(`${API_URL}/restaurants/analytics/restaurant`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      return {
        success: true,
        data: data.data,
      };
    } catch (error) {
      console.error('Error fetching restaurant analytics:', error);
      return {
        success: false,
        error: 'Failed to fetch restaurant analytics',
      };
    }
  },
}; 