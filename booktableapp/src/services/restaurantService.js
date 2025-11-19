import { buildUrl } from '@/utils/urlBuilder';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const restaurantService = {
  // Fetch restaurants with pagination
  getRestaurants: async ({ page = 1, pageSize = 100, role = 'manager' } = {}) => {
    try {
      const baseUrl = `${API_URL}/restaurants/`;
      const url = buildUrl(baseUrl, {
        page,
        page_size: pageSize,
        role
      });

      const response = await fetch(url);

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

  // Get featured restaurants
  getFeaturedRestaurants: async () => {
    try {
      const url = `${API_URL}/restaurants/featured/`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error('Failed to fetch featured restaurants');
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error fetching featured restaurants:', error);
      return {
        success: false,
        error: error.message || 'Failed to fetch featured restaurants',
        data: []
      };
    }
  },

  // Get restaurant details by ID
  getRestaurantDetails: async (id) => {
    try {
      if (!id) {
        throw new Error('Restaurant ID is required');
      }

      const url = `${API_URL}/restaurants/${id}/`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error('Failed to fetch restaurant details');
      }

      const result = await response.json();
      
      // Format table data if it exists
      if (result.data && result.data.tables) {
        result.data.table_sizes = result.data.tables.map(table => ({
          size: table.capacity,
          count: table.quantity || 0
        }));
      }
      
      return result;
    } catch (error) {
      console.error('Error fetching restaurant details:', error);
      return {
        status: 'error',
        error: error.message || 'Failed to fetch restaurant details'
      };
    }
  },

  // Get available slots for a restaurant
  getAvailableSlots: async (restaurantId, date, numberOfPeople) => {
    try {
      if (!restaurantId || !date || !numberOfPeople) {
        throw new Error('Restaurant ID, date, and number of people are required');
      }

      const params = new URLSearchParams({
        date,
        number_of_people: numberOfPeople
      });

      const response = await fetch(
        `${API_URL}/restaurants/${restaurantId}/bookings/available-slots/?${params.toString()}`,
        {
          headers: {
            'Content-Type': 'application/json',
          }
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch available slots');
      }

      const result = await response.json();
      return {
        success: true,
        data: result.data
      };
    } catch (error) {
      console.error('Error fetching available slots:', error);
      return {
        success: false,
        error: error.message || 'Failed to fetch available slots'
      };
    }
  }
  
}; 