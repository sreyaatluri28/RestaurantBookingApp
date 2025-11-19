// middleware/errorMiddleware.js
import { isRejectedWithValue } from '@reduxjs/toolkit';
import { toast } from 'react-toastify';

export const rtkQueryErrorLogger = () => (next) => (action) => {
  if (isRejectedWithValue(action)) {
    toast.error(action.payload?.data?.message || 'An unexpected error occurred');
  }
  return next(action);
};