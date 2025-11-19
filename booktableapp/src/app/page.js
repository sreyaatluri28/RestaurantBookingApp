'use client';

import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchFeaturedRestaurants, fetchFilteredRestaurants, clearError, fetchAvailableSlots } from '@/features/restaurants/restaurantsSlice';
import { FaLocationDot } from 'react-icons/fa6';
import { toast } from 'react-toastify';
import BookingModal from '@/components/BookingModal';
import Link from 'next/link';
import { getRandomImagesForId } from '@/lib/randomImage';

export default function Home() {
  const dispatch = useDispatch();
  const { featured = [], filtered = [], loading, error, availableSlots } = useSelector((state) => state.restaurants);

  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState('7:00 PM');
  const [people, setPeople] = useState(2);
  const [search, setSearch] = useState('');
  const [searchPerformed, setSearchPerformed] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);

  // Fetch the user's current location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          console.error("Error fetching location", error);
          setUserLocation({ latitude: 37.7749, longitude: -122.4194 }); // Default to San Francisco if location fetch fails
        }
      );
    } else {
      setUserLocation({ latitude: 37.7749, longitude: -122.4194 }); // Fallback to San Francisco if geolocation is not supported
    }
  }, []);

  useEffect(() => {
    dispatch(fetchFeaturedRestaurants());
  }, [dispatch]);

  // Fetch available slots for each restaurant
  useEffect(() => {
    if (featured.length > 0) {
      featured.forEach(restaurant => {
        dispatch(fetchAvailableSlots({
          restaurantId: restaurant.id,
          date: date,
          numberOfPeople: people
        }));
      });
    }
  }, [featured, date, people, dispatch]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearError());
    }
  }, [error, dispatch]);

  const handleSearch = async () => {
    if (!search.trim()) {
      setSearchResults([]);
      setSearchPerformed(false);
      return;
    }

    setSearchLoading(true);
    setSearchError(null);
    setSearchPerformed(true);

    try {
      // Construct query parameters
      const queryParams = new URLSearchParams({
        search: search.trim(),
        booking_date: date,
        number_of_people: parseInt(people),
        latitude: userLocation?.latitude || 37.7749,
        longitude: userLocation?.longitude || -122.4194
      }).toString();

      // Make GET request with query parameters
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/restaurants/?${queryParams}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch search results');
      }

      const data = await response.json();
      
      if (data.status === 'success') {
        setSearchResults(data.data || []);
      } else {
        throw new Error(data.message || 'Failed to fetch search results');
      }
    } catch (error) {
      console.error('Search error:', error);
      setSearchError(error.message);
      toast.error(error.message);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSlotSelect = (slotTime, restaurantId) => {
    setSelectedTime(slotTime);
    setSelectedRestaurantId(restaurantId);
    setShowModal(true);
  };

  const renderRestaurantCard = (restaurant) => {
    const restaurantSlots = availableSlots?.slots || [];
    
    // Filter out past time slots if the date is today
    const currentDate = new Date().toISOString().split('T')[0];
    const currentTime = new Date();
    const filteredSlots = restaurantSlots.filter(slot => {
      if (date > currentDate) return true; // Show all slots for future dates
      
      // For today, only show future slots
      const [hours, minutes] = slot.time.split(':');
      const slotTime = new Date();
      slotTime.setHours(parseInt(hours), parseInt(minutes));
      return slotTime > currentTime;
    });

    const firstThreeSlots = filteredSlots.slice(0, 3);

    // Format categories for better display
    const categories = restaurant.categories
      ? typeof restaurant.categories === 'string'
        ? restaurant.categories.split(',').map(c => c.trim())
        : Array.isArray(restaurant.categories)
        ? restaurant.categories
        : []
      : [];

    return (
      <div key={restaurant.id} className="flex-none w-[340px] border rounded-xl shadow hover:shadow-lg transition overflow-hidden bg-white flex flex-col">
        <Link href={`/restaurants/${restaurant.id}`} passHref className="flex-grow">
          <div>
            <div className="relative">
              <img
                src={getRandomImagesForId(restaurant.id)[0]}
                alt={restaurant.name}
                className="w-full h-[200px] object-cover"
              />
              <div className="absolute bottom-2 right-2 bg-white px-2 py-1 rounded-lg shadow-md">
                <div className="flex items-center gap-1">
                  <span className="text-yellow-500 text-lg">★</span>
                  <span className="font-semibold">
                    {restaurant.rating?.toFixed(1) || 'N/A'}
                  </span>
                  <span className="text-sm text-gray-600">
                    ({restaurant.review_count || 0})
                  </span>
                </div>
              </div>
            </div>
            
            <div className="p-4">
              <h3 className="text-xl font-bold text-gray-900 mb-2">{restaurant.name}</h3>
              
              <div className="flex flex-wrap gap-1 mb-3">
                {categories.slice(0, 3).map((category, idx) => (
                  <span 
                    key={idx}
                    className="inline-block bg-gray-100 rounded-full px-2 py-1 text-xs font-medium text-gray-600"
                  >
                    {category}
                  </span>
                ))}
                {restaurant.price && (
                  <span className="inline-block bg-gray-100 rounded-full px-2 py-1 text-xs font-medium text-gray-600">
                    {restaurant.price}
                  </span>
                )}
              </div>

              <div className="flex items-start gap-2 text-gray-600 mb-2">
                <FaLocationDot className="mt-1 flex-shrink-0" />
                <div>
                  <p className="text-sm line-clamp-1">{restaurant.address || 'Address not available'}</p>
                  <p className="text-sm">{restaurant.city}</p>
                </div>
              </div>
            </div>
          </div>
        </Link>

        <div className="px-4 pb-4 mt-auto">
          <div className="h-[1px] bg-gray-200 mb-4"></div>
          {availableSlots.loading ? (
            <div className="flex justify-center py-2">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
            </div>
          ) : firstThreeSlots.length > 0 ? (
            <div className="flex gap-2">
              {firstThreeSlots.map((slot) => (
                <button
                  key={slot.time}
                  onClick={() => handleSlotSelect(slot.time, restaurant.id)}
                  className="flex-1 bg-primary text-white font-medium px-3 py-2 rounded-lg hover:bg-primary/90 transition"
                >
                  {slot.time}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500 text-center py-1">No slots available</p>
          )}
        </div>
      </div>
    );
  };
  
  // Get the appropriate results to display
  const displayResults = searchPerformed ? searchResults : featured;
  const isLoading = searchPerformed ? searchLoading : loading;
  const displayError = searchPerformed ? searchError : error;

  return (
    <main className="min-h-screen bg-white">
      {/* Search Filters */}
      <div className="flex flex-wrap items-center justify-center gap-3 mt-10">
        <input 
          type="date" 
          value={date} 
          onChange={(e) => setDate(e.target.value)} 
          className="border rounded px-4 py-2 shadow-sm text-sm text-gray-800" 
        />
        <select 
          value={time} 
          onChange={(e) => setTime(e.target.value)} 
          className="border rounded px-4 py-2 text-sm"
        >
          {["5:00 PM", "5:30 PM", "6:00 PM", "6:30 PM", "7:00 PM", "7:30 PM", "8:00 PM"].map(slot => (
            <option key={slot} value={slot}>{slot}</option>
          ))}
        </select>
        <select 
          value={people} 
          onChange={(e) => setPeople(parseInt(e.target.value))} 
          className="border rounded px-4 py-2 text-sm"
        >
          {[...Array(8)].map((_, i) => (
            <option key={i + 1} value={i + 1}>{i + 1} {i + 1 === 1 ? 'person' : 'people'}</option>
          ))}
        </select>
        <div className="relative flex items-center">
          <input
            type="text"
            placeholder="City, Restaurant, or Cuisine"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            className="border rounded px-4 py-2 w-72 shadow-sm text-sm text-gray-800"
          />
          {search && (
            <button
              onClick={() => {
                setSearch('');
                setSearchResults([]);
                setSearchPerformed(false);
              }}
              className="absolute right-20 text-gray-400 hover:text-gray-600"
            >
              ×
            </button>
          )}
        </div>
        <button 
          onClick={handleSearch} 
          className="bg-primary hover:bg-primary/90 text-white px-5 py-2 rounded text-sm transition-colors"
          disabled={isLoading}
        >
          {isLoading ? (
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Searching...</span>
            </div>
          ) : (
            "Let's go"
          )}
        </button>
      </div>

      {/* Results */}
      <div className="px-6 mt-10">
        <h2 className="text-2xl font-semibold text-gray-800 mb-6">
          {searchPerformed ? 'Search Results' : 'Available for dinner now'}
        </h2>
        <div className="relative">
          <div className="flex overflow-x-auto gap-4 pb-4 hide-scrollbar">
            {isLoading ? (
              <div className="w-full text-center py-8 text-gray-500">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                <p>Loading restaurants...</p>
              </div>
            ) : displayError ? (
              <div className="w-full text-center py-8 text-red-500">
                {displayError}
              </div>
            ) : displayResults.length > 0 ? (
              displayResults.map(renderRestaurantCard)
            ) : (
              <div className="w-full text-center py-8 text-gray-500">
                {searchPerformed ? 'No restaurants found matching your search.' : 'No restaurants available.'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      <BookingModal
        show={showModal}
        onHide={() => {
          setShowModal(false);
          setSelectedTime(null);
        }}
        restaurantId={selectedRestaurantId}
        selectedDate={date}
        selectedTime={selectedTime}
        partySize={people}
      />
    </main>
  );
}
