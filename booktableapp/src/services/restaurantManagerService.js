import { fetchWithAuth } from '@/lib/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

class RestaurantManagerService {
  // Get all restaurants for the manager
  async getManagerRestaurants() {
    try {
      const response = await fetchWithAuth(`${API_URL}/restaurants/manager/`);
      const data = await response.json();
      return data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get a specific restaurant by ID
  async getRestaurantById(id) {
    try {
      const response = await fetchWithAuth(`${API_URL}/restaurants/manager/${id}/`);
      const data = await response.json();
      
      // If tables data exists, format it
      if (data.data && data.data.tables) {
        data.data.table_sizes = data.data.tables.map(table => ({
          size: table.capacity,
          count: table.quantity || 0
        }));
      }
      
      return {
        status: data.status || 'success',
        data: data.data || data,
        message: data.message
      };
    } catch (error) {
      console.error('Error fetching restaurant:', error);
      return {
        status: 'error',
        message: error.message || 'Failed to fetch restaurant details',
        data: null
      };
    }
  }

  // Create a new restaurant
  async createRestaurant(restaurantData) {
    try {
      const response = await fetchWithAuth(`${API_URL}/restaurants/create/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: restaurantData.name,
          address: restaurantData.address,
          city: restaurantData.city,
          state: restaurantData.state,
          zip_code: restaurantData.zip_code,
          phone: restaurantData.phone,
          categories: restaurantData.categories,
          price: restaurantData.price,
          latitude: parseFloat(restaurantData.latitude),
          longitude: parseFloat(restaurantData.longitude),
          hours: restaurantData.hours
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to create restaurant');
      }
      
      const data = await response.json();
      return {
        status: 'success',
        data: data
      };
    } catch (error) {
      console.error('Error creating restaurant:', error);
      return {
        status: 'error',
        message: error.message || 'Failed to create restaurant'
      };
    }
  }

  // Update an existing restaurant
  async updateRestaurant(id, restaurantData) {
    try {
      const response = await fetchWithAuth(`${API_URL}/restaurants/${id}/update/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(restaurantData),
      });
      const data = await response.json();
      return data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Delete a restaurant
  async deleteRestaurant(id) {
    try {
      const response = await fetchWithAuth(`${API_URL}/restaurants/manager/${id}/`, {
        method: 'DELETE',
      });
      const data = await response.json();
      return data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Delete a restaurant by manager
  async deleteRestaurantByManager(id) {
    try {
      const response = await fetchWithAuth(`${API_URL}/restaurants/${id}/delete-by-manager/`, {
        method: 'DELETE',
      });
      const data = await response.json();
      return data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Error handler
  handleError(error) {
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      return {
        status: error.response.status,
        message: error.response.data.message || 'An error occurred',
        data: error.response.data
      };
    } else if (error.request) {
      // The request was made but no response was received
      return {
        status: 500,
        message: 'No response received from server',
        data: null
      };
    } else {
      // Something happened in setting up the request that triggered an Error
      return {
        status: 500,
        message: error.message || 'An error occurred',
        data: null
      };
    }
  }
}

export default new RestaurantManagerService(); 