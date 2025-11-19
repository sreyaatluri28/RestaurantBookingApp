import { fetchWithAuth } from '@/lib/auth';
import { toast } from 'react-toastify';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const bookingService = {
  createBooking: async (bookingData) => {
    try {
      const { restaurant_id, ...bookingDetails } = bookingData;
      
      // Ensure the data matches the expected format
      const requestBody = {
        booking_date: bookingDetails.booking_date,
        booking_time: bookingDetails.booking_time,
        number_of_people: bookingDetails.number_of_people,
        special_requests: bookingDetails.special_requests || ''
      };

      const response = await fetchWithAuth(`${API_URL}/restaurants/${restaurant_id}/bookings/create/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create booking');
      }

      const result = await response.json();
      if (result.status === "success") {
        toast.success(result.message || 'Booking created successfully!');
      }
      return result.data;
    } catch (error) {
      console.error('Error creating booking:', error);
      toast.error(error.message || 'Failed to create booking');
      throw error;
    }
  },

  cancelBooking: async (bookingId) => {
    try {
      const response = await fetchWithAuth(`${API_URL}/restaurants/bookings/${bookingId}/cancel/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      const data = await response.json();

      if (response.ok) {
        toast.success('Booking cancelled successfully');
        return true;
      } else {
        throw new Error(data.message || 'Failed to cancel booking');
      }
    } catch (error) {
      console.error('Error cancelling booking:', error);
      toast.error(error.message || 'Failed to cancel booking');
      throw error;
    }
  },

  fetchUserBookings: async () => {
    try {
      const response = await fetchWithAuth(`${API_URL}/restaurants/bookings/my-bookings/`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to fetch bookings');
      }

      if (result.status === 'success' && Array.isArray(result.data)) {
        return result.data;
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      console.error('Error fetching bookings:', error);
      throw error;
    }
  }
}; 