'use client';

import { useState, useEffect } from 'react';
import { Modal, Button, Form } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { createBooking, resetBookingState } from '@/features/bookings/bookingsSlice';
import { fetchAvailableSlots } from '@/features/restaurants/restaurantsSlice';
import { toast } from 'react-toastify';

export default function BookingModal({ show, onHide, restaurantId, selectedDate, selectedTime, partySize }) {
  const dispatch = useDispatch();
  const { loading, error, success } = useSelector((state) => state.bookings);
  const [specialRequests, setSpecialRequests] = useState('');

  // Reset special requests when modal is closed
  useEffect(() => {
    if (!show) {
      setSpecialRequests('');
    }
  }, [show]);

  useEffect(() => {
    if (success) {
      toast.success('Booking confirmed successfully!');
      // Refresh available slots
      dispatch(fetchAvailableSlots({
        restaurantId,
        date: selectedDate,
        numberOfPeople: partySize
      }));
      
      setTimeout(() => {
        onHide();
        dispatch(resetBookingState());
      }, 2000);
    }
    if (error) {
      toast.error(error);
    }
  }, [success, error, onHide, dispatch, restaurantId, selectedDate, partySize]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const bookingData = {
      restaurant_id: restaurantId,
      booking_date: selectedDate,
      booking_time: selectedTime,
      number_of_people: partySize,
      special_requests: specialRequests
    };

    dispatch(createBooking(bookingData));
  };

  // Format date for display
  const formattedDate = new Date(selectedDate).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>Confirm Your Reservation</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="space-y-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Date</label>
                <div className="text-gray-900">{formattedDate}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Time</label>
                <div className="text-gray-900">{selectedTime}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Party Size</label>
                <div className="text-gray-900">{partySize} {partySize === 1 ? 'person' : 'people'}</div>
              </div>
            </div>
          </div>
          
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Special Requests (Optional)</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Enter any special requests or dietary requirements..."
                className="resize-none"
              />
            </Form.Group>
            
            <div className="flex justify-end gap-2 mt-4">
              <Button 
                variant="outline-secondary" 
                onClick={onHide}
                disabled={loading || success}
              >
                Cancel
              </Button>
              <Button 
                variant="primary" 
                type="submit"
                disabled={loading || success}
                className="min-w-[120px]"
              >
                {loading ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Booking...</span>
                  </div>
                ) : 'Confirm Booking'}
              </Button>
            </div>
          </Form>
        </div>
      </Modal.Body>
    </Modal>
  );
}
