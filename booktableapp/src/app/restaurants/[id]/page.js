'use client';
import Slider from "react-slick";

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import RestaurantMap from '@/components/RestaurantMap';
import BookingModal from '@/components/BookingModal';
import ReviewItem from '@/components/ReviewItem';
import Image from 'next/image';
import GoogleMapsScript from '@/components/GoogleMapsScript';
import { fetchAvailableSlots, clearAvailableSlots } from '@/features/restaurants/restaurantsSlice';
//import Image from 'next/image';
import { getRandomImagesForId } from '@/lib/randomImage';

export default function RestaurantDetailPage() {
  const { id } = useParams();
  const dispatch = useDispatch();

  const [restaurant, setRestaurant] = useState(null);
  const [showBooking, setShowBooking] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedPeople, setSelectedPeople] = useState(2);
  const [selectedTime, setSelectedTime] = useState(null);

  const { availableSlots } = useSelector((state) => state.restaurants);

  useEffect(() => {
    const fetchRestaurant = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/restaurants/${id}/`);
        if (!res.ok) throw new Error('Failed to fetch restaurant');
        const json = await res.json();
        setRestaurant(json?.data);
      } catch (error) {
        console.error('❌ Error fetching restaurant:', error);
      }
    };

    if (id) fetchRestaurant();
  }, [id]);

  useEffect(() => {
    if (id && selectedDate && selectedPeople) {
      dispatch(fetchAvailableSlots({
        restaurantId: id,
        date: selectedDate,
        numberOfPeople: selectedPeople
      }));
    }
    return () => {
      dispatch(clearAvailableSlots());
    };
  }, [id, selectedDate, selectedPeople, dispatch]);
  

  const RestaurantCarousel = ({ restaurantId }) => {
    const images = getRandomImagesForId(restaurantId);
  
    const settings = {
      dots: true,
      infinite: true,
      speed: 500,
      slidesToShow: 1,
      slidesToScroll: 1,
      autoplay: true,
    };
  
    return (
      <div className="w-full mb-6">

        <Slider {...settings}>
          {images.map((img, index) => (
            <div key={index}>
              <img
                src={img}
                alt={`Restaurant image ${index + 1}`}
                className="w-full h-[400px] object-cover"
              />
            </div>
          ))}
        </Slider>
      </div>
    );
  };

  if (!restaurant) {
    return <div className="container my-5"><p>Loading restaurant details...</p></div>;
  }

  return (
    <main className="container my-4">
      {/* Header Image */}
      <div className="position-relative mb-4" style={{ height: '400px', overflow: 'hidden' }}>
      <RestaurantCarousel restaurantId={restaurant.id} />

      </div>

      <div className="row">
        {/* Left Section */}
        <div className="col-md-8">
          <h1>{restaurant.name}</h1>
          <p className="text-muted">
            {restaurant.address}, {restaurant.city}, {restaurant.state} {restaurant.zip_code}
          </p>
          <p>
            <strong>Price:</strong> {restaurant.price || 'N/A'} |{' '}
            <strong>Rating:</strong> {restaurant.rating?.toFixed(1)} ⭐ ({restaurant.review_count} reviews)
          </p>

          <p>{restaurant.description || 'No description available.'}</p>

          {/* Google Map */}
          <h5 className="mt-4">Location</h5>
          <GoogleMapsScript />
          <RestaurantMap lat={restaurant.latitude} lng={restaurant.longitude} />

          {/* Reviews */}
          <h4 className="mb-4 mt-4">Reviews</h4>
          {restaurant.reviews?.length > 0 ? (
            <div className="reviews-container">
              {restaurant.reviews.map((review, idx) => (
                <div key={idx} className="review-item mb-4 pb-4 border-bottom">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <div>
                      <h5 className="mb-0">
                        {review.user.name}
                      </h5>
                      <small className="text-muted">
                        {new Date(review.created_at).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </small>
                    </div>
                    <div className="d-flex align-items-center">
                      <span className="text-warning">{'★'.repeat(review.rating)}{'☆'.repeat(5-review.rating)}</span>
                    </div>
                  </div>
                  <p className="review-text mb-0">{review.comment}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted">No reviews yet.</p>
          )}
        </div>

        {/* Right Panel */}
        <div className="col-md-4">
          <div className="card p-3 shadow-sm">
            <h5>Make a reservation</h5>
            
            {/* Today's Bookings */}
            <p className="text-muted mb-3 d-flex align-items-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-graph-up me-2" viewBox="0 0 16 16">
                <path fillRule="evenodd" d="M0 0h1v15h15v1H0V0Zm14.817 3.113a.5.5 0 0 1 .07.704l-4.5 5.5a.5.5 0 0 1-.74.037L7.06 6.767l-3.656 5.027a.5.5 0 0 1-.808-.588l4-5.5a.5.5 0 0 1 .758-.06l2.609 2.61 4.15-5.073a.5.5 0 0 1 .704-.07Z"/>
              </svg>
              Booked {restaurant.todays_booking_count || 0} times today
            </p>
            
            {/* Date Selection */}
            <div className="mb-3">
              <label className="form-label">Date</label>
              <input
                type="date"
                className="form-control"
                value={selectedDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>

            {/* Party Size Selection */}
            <div className="mb-3">
              <label className="form-label">Number of People</label>
              <select
                className="form-control"
                value={selectedPeople}
                onChange={(e) => setSelectedPeople(parseInt(e.target.value))}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map(num => (
                  <option key={num} value={num}>{num} {num === 1 ? 'person' : 'people'}</option>
                ))}
              </select>
            </div>

            {/* Available Time Slots */}
            <div className="mb-3">
              <label className="form-label">Available Time Slots</label>
              {availableSlots.loading ? (
                <div className="text-center">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                </div>
              ) : availableSlots.error ? (
                <p className="text-danger">{availableSlots.error}</p>
              ) : availableSlots.slots.length > 0 ? (
                <div className="d-flex flex-wrap gap-2">
                  {availableSlots.slots.map((slot) => (
                    <button
                      key={slot.time}
                      className={`btn ${selectedTime === slot.time ? 'btn-primary' : 'btn-outline-primary'}`}
                      onClick={() => {
                        setSelectedTime(slot.time);
                        setShowBooking(true);
                      }}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-muted">No available slots for selected date and party size</p>
              )}
            </div>

            <hr />
            <p className="mb-1"><strong>📍 Location:</strong> {restaurant.city}</p>
            <p className="mb-1"><strong>📞 Phone:</strong> {restaurant.phone || 'N/A'}</p>
            <div className="mb-1">
              <strong>🕑 Hours:</strong>
              {restaurant.hours ? (
                Object.entries(restaurant.hours).map(([day, time]) => (
                  <div key={day}><small>{day}: {time}</small></div>
                ))
              ) : (
                <div><small>Not available</small></div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      <BookingModal
        show={showBooking}
        onHide={() => {
          setShowBooking(false);
          setSelectedTime(null);
        }}
        restaurantId={restaurant.id}
        selectedDate={selectedDate}
        selectedTime={selectedTime}
        partySize={selectedPeople}
      />
    </main>
  );
}