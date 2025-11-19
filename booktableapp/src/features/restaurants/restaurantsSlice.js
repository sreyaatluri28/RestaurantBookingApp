import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { restaurantService } from '@/services/restaurantService';

// Fetch featured restaurants
export const fetchFeaturedRestaurants = createAsyncThunk(
  'restaurants/fetchFeatured',
  async (_, { rejectWithValue }) => {
    try {
      const response = await restaurantService.getFeaturedRestaurants();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Fetch filtered restaurants based on search and other filters
export const fetchFilteredRestaurants = createAsyncThunk(
  'restaurants/fetchFiltered',
  async (filters, { rejectWithValue }) => {
    try {
      const { search, location, booking_date, number_of_people } = filters;

      // Construct API URL with query parameters
      const apiUrl = `/api/restaurants/?search=${search}&location=${location}&booking_date=${booking_date}&number_of_people=${number_of_people}`;
      const response = await axios.get(apiUrl);

      // Assuming 'data' contains the restaurant list in the correct structure
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

// Fetch available slots
export const fetchAvailableSlots = createAsyncThunk(
  'restaurants/fetchAvailableSlots',
  async ({ restaurantId, date, numberOfPeople }, { rejectWithValue }) => {
    try {
      const response = await restaurantService.getAvailableSlots(restaurantId, date, numberOfPeople);
      if (!response.success) {
        throw new Error(response.error);
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const initialState = {
  featured: [],
  filtered: [],
  availableSlots: {
    slots: [],
    loading: false,
    error: null
  },
  loading: false,
  error: null,
};

const restaurantsSlice = createSlice({
  name: 'restaurants',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearAvailableSlots: (state) => {
      state.availableSlots = initialState.availableSlots;
    }
  },
  extraReducers: (builder) => {
    builder
      // Featured restaurants
      .addCase(fetchFeaturedRestaurants.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFeaturedRestaurants.fulfilled, (state, action) => {
        state.featured = action.payload;
        state.loading = false;
      })
      .addCase(fetchFeaturedRestaurants.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Fetch filtered restaurants states
      .addCase(fetchFilteredRestaurants.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFilteredRestaurants.fulfilled, (state, action) => {
        state.filtered = action.payload;
        state.loading = false;
      })
      .addCase(fetchFilteredRestaurants.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Available slots
      .addCase(fetchAvailableSlots.pending, (state) => {
        state.availableSlots.loading = true;
        state.availableSlots.error = null;
      })
      .addCase(fetchAvailableSlots.fulfilled, (state, action) => {
        state.availableSlots.slots = action.payload.available_slots.map(slot => ({
          time: slot.time,
          availableTables: slot.available_tables
        }));
        state.availableSlots.loading = false;
      })
      .addCase(fetchAvailableSlots.rejected, (state, action) => {
        state.availableSlots.loading = false;
        state.availableSlots.error = action.payload;
      });
  },
});

export const { clearError, clearAvailableSlots } = restaurantsSlice.actions;
export default restaurantsSlice.reducer;
