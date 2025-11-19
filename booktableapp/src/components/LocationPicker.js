'use client';
import { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Location picker component
function LocationMarker({ onLocationSelected }) {
  const map = useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      onLocationSelected({ lat, lng });
    },
  });
  return null;
}

// Map controller component to handle map updates
function MapController({ position }) {
  const map = useMap();
  
  useEffect(() => {
    if (position) {
      map.setView(position, map.getZoom());
    }
  }, [position, map]);

  return null;
}

export default function LocationPicker({ lat, lng, onLocationSelect }) {
  const [position, setPosition] = useState([lat || 37.7749, lng || -122.4194]);
  const [isClient, setIsClient] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [addressDetails, setAddressDetails] = useState({
    city: '',
    state: '',
    zipCode: ''
  });

  useEffect(() => {
    setIsClient(true);
    
    // Fix for default marker icon
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
      iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    });
  }, []);

  useEffect(() => {
    if (lat && lng) {
      setPosition([lat, lng]);
      fetchAddressDetails(lat, lng);
    }
  }, [lat, lng]);

  const fetchAddressDetails = async (lat, lng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`
      );
      const data = await response.json();
      
      if (data && data.address) {
        const { city, state, postcode } = data.address;
        setAddressDetails({
          city: city || '',
          state: state || '',
          zipCode: postcode || ''
        });
      }
    } catch (error) {
      console.error('Error fetching address details:', error);
    }
  };

  const handleLocationSelect = async ({ lat, lng }) => {
    setPosition([lat, lng]);
    await fetchAddressDetails(lat, lng);
    if (onLocationSelect) {
      onLocationSelect({ 
        lat, 
        lng,
        city: addressDetails.city,
        state: addressDetails.state,
        zipCode: addressDetails.zipCode
      });
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`
      );
      const data = await response.json();
      
      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        const newPosition = [parseFloat(lat), parseFloat(lon)];
        setPosition(newPosition);
        await fetchAddressDetails(parseFloat(lat), parseFloat(lon));
        if (onLocationSelect) {
          onLocationSelect({ 
            lat: parseFloat(lat), 
            lng: parseFloat(lon),
            city: addressDetails.city,
            state: addressDetails.state,
            zipCode: addressDetails.zipCode
          });
        }
      }
    } catch (error) {
      console.error('Error searching location:', error);
    } finally {
      setIsSearching(false);
    }
  };

  if (!isClient) {
    return (
      <div style={{ width: '100%', height: '400px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f0f0f0' }}>
        Loading map...
      </div>
    );
  }

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <h3 style={{ margin: '0', color: '#666', fontWeight: 'normal' }}>
        Enter your restaurant's address and select location on map
      </h3>
      
      <div style={{ width: '100%', height: '500px', position: 'relative', borderRadius: '8px', overflow: 'hidden', border: '1px solid #ccc' }}>
        <div 
          style={{
            position: 'absolute',
            top: '80px',
            left: '10px',
            right: '10px',
            zIndex: 1000,
            display: 'flex',
            gap: '8px',
            padding: '0 10px',
          }}
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for a location..."
            style={{
              flex: 1,
              padding: '12px 16px',
              borderRadius: '4px',
              border: '2px solid #fff',
              fontSize: '15px',
              backgroundColor: 'white',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
              color: '#333',
              fontWeight: '500',
              outline: 'none',
            }}
          />
          <button
            type="button"
            onClick={handleSearch}
            disabled={isSearching}
            style={{
              padding: '12px 20px',
              backgroundColor: '#0066ff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '15px',
              fontWeight: '600',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
              opacity: isSearching ? 0.8 : 1,
              transition: 'all 0.2s ease'
            }}
          >
            {isSearching ? 'Searching...' : 'Search'}
          </button>
        </div>
        
        <MapContainer
          center={position}
          zoom={13}
          style={{ width: '100%', height: '100%' }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={position} />
          <LocationMarker onLocationSelected={handleLocationSelect} />
          <MapController position={position} />
        </MapContainer>
        
        <div style={{
          position: 'absolute',
          bottom: '10px',
          left: '10px',
          backgroundColor: 'white',
          padding: '5px 10px',
          borderRadius: '4px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          fontSize: '12px',
          zIndex: 1000,
        }}>
          Click anywhere on the map to select location
        </div>
      </div>
    </div>
  );
} 