// store/store.js
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '@/features/auth/authSlice';
import {rtkQueryErrorLogger} from "@/middleware/errorMiddleware"
import restaurantsReducer from '@/features/restaurants/restaurantsSlice';
import bookingReducer from '@/features/bookings/bookingSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    restaurants: restaurantsReducer,
    bookings: bookingReducer
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(rtkQueryErrorLogger),
});
