'use client';

import { useEffect, useState } from 'react';
import { BsCalendar2Date, BsPeople, BsPencil } from 'react-icons/bs';
import { BiTime } from 'react-icons/bi';
import { bookingService } from '@/services/bookingService';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { fetchBookings } from '@/features/bookings/bookingSlice';

export default function UserDashboard() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { bookings, loading, error } = useSelector((state) => state.bookings);
  const [cancellingId, setCancellingId] = useState(null);
  
  useEffect(() => {
    dispatch(fetchBookings());
  }, [dispatch]);

  const handleCancelBooking = async (bookingId) => {
    if (window.confirm('Are you sure you want to cancel this booking?')) {
      setCancellingId(bookingId);
      try {
        await bookingService.cancelBooking(bookingId);
        // Refresh bookings after cancellation using Redux action
        await dispatch(fetchBookings()).unwrap();
      } catch (err) {
        console.error('Error cancelling booking:', err);
        toast.error('Failed to cancel booking');
      } finally {
        setCancellingId(null);
      }
    }
  };

  const bookingSummary = (bookings || []).reduce((acc, booking) => {
    acc[booking.status] = (acc[booking.status] || 0) + 1;
    return acc;
  }, {});

  const getInitial = (email) => {
    return email ? email[0].toUpperCase() : '?';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (timeString) => {
    return timeString;
  };

  // Early return for loading state
  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your bookings...</p>
        </div>
      </div>
    );
  }

  // Early return for error state
  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center py-8 text-red-500">{error}</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold mb-8">Welcome</h1>

      {/* User Info Card */}
      <div className="bg-white rounded-xl shadow-sm p-6 mb-8 flex items-center gap-6">
        <div className="w-16 h-16 rounded-full bg-blue-500 text-white flex items-center justify-center text-2xl font-bold">
          {getInitial(user?.email)}
        </div>
        <div>
          <h2 className="text-2xl font-semibold">{user?.name || 'User'}</h2>
          <p className="text-gray-600">{user?.email}</p>
          <p className="text-gray-500 capitalize">Role: {user?.role}</p>
        </div>
      </div>

      {/* Bookings List */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center gap-2 mb-6">
          <BsCalendar2Date className="text-xl text-gray-600" />
          <h2 className="text-xl font-semibold">Your Bookings</h2>
        </div>

        {!bookings || bookings.length === 0 ? (
          <div className="text-center py-8 text-gray-500">No bookings found.</div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              return (
                <div key={booking.id} className="border rounded-lg p-4 hover:shadow-sm transition-shadow">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold">{booking.restaurant?.name}</h3>
                        <span className={`px-3 py-1 rounded-full text-sm font-medium whitespace-nowrap ${
                          booking.status === 'confirmed' 
                            ? 'bg-green-100 text-green-800'
                            : booking.status === 'pending'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {booking.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-4 text-gray-600">
                        <div className="flex items-center gap-1">
                          <BsCalendar2Date />
                          <span>{formatDate(booking.booking_date)}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <BiTime />
                          <span>{formatTime(booking.booking_time)}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <BsPeople />
                          <span>{booking.number_of_people} people</span>
                        </div>
                        {booking.special_requests && (
                          <div className="flex items-center gap-1">
                            <BsPencil />
                            <span>{booking.special_requests}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center">
                      {booking.status !== 'cancelled' && (
                        <button
                          onClick={() => handleCancelBooking(booking.id)}
                          disabled={cancellingId === booking.id}
                          className={`inline-flex items-center px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 
                            ${cancellingId === booking.id 
                              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                              : 'bg-red-50 text-red-700 hover:bg-red-100 hover:text-red-800 border border-red-200 hover:border-red-300'
                            }`}
                        >
                          {cancellingId === booking.id ? (
                            <>
                              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-red-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                              Cancelling...
                            </>
                          ) : (
                            'Cancel Booking'
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
