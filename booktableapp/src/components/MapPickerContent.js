'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import styles from './MapPicker.module.css';

// Fix for Leaflet marker icons in Next.js
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export default function MapPickerContent({ onLocationSelect, initialLocation }) {
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [currentLocation, setCurrentLocation] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [initialView, setInitialView] = useState(null);

  useEffect(() => {
    // Only initialize if we haven't already
    if (mapRef.current && !mapInstanceRef.current) {
      const mapInstance = L.map(mapRef.current).setView(
        initialLocation || [37.7749, -122.4194], // Default to San Francisco
        13
      );

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
      }).addTo(mapInstance);

      const marker = L.marker(
        initialLocation || [37.7749, -122.4194],
        { draggable: true }
      ).addTo(mapInstance);

      markerRef.current = marker;
      mapInstanceRef.current = mapInstance;
      
      // Store initial view
      setInitialView({
        center: mapInstance.getCenter(),
        zoom: mapInstance.getZoom()
      });

      // Add click listener to map
      mapInstance.on('click', (e) => {
        updateMarkerPosition(e.latlng);
      });

      // Add drag listener to marker
      marker.on('dragend', () => {
        updateMarkerPosition(marker.getLatLng());
      });
    }

    // Cleanup function
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
      }
    };
  }, [initialLocation]);

  const updateMarkerPosition = async (latlng) => {
    if (!markerRef.current) return;
    
    markerRef.current.setLatLng(latlng);
    
    try {
      // Use Nominatim for reverse geocoding (OpenStreetMap's geocoding service)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latlng.lat}&lon=${latlng.lng}&zoom=18&addressdetails=1`
      );
      const data = await response.json();
      
      if (data.display_name) {
        setAddress(data.display_name);
        onLocationSelect({
          latitude: latlng.lat,
          longitude: latlng.lng,
          address: data.display_name,
        });
      }
    } catch (error) {
      console.error('Geocoding error:', error);
    }
  };

  const handleSearch = async (query) => {
    if (!mapInstanceRef.current) return;
    
    try {
      // Use Nominatim for forward geocoding
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`
      );
      const data = await response.json();
      
      if (data.length > 0) {
        const location = data[0];
        const latlng = L.latLng(location.lat, location.lon);
        
        mapInstanceRef.current.setView(latlng, 15);
        updateMarkerPosition(latlng);
      }
    } catch (error) {
      console.error('Search error:', error);
    }
  };

  const handleCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    setError('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const location = { lat: latitude, lng: longitude };
        setCurrentLocation(location);
        
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView(location, 15);
          if (markerRef.current) {
            markerRef.current.setLatLng(location);
          }
          updateAddress(location);
        }
      },
      (error) => {
        setError('Unable to retrieve your location. Please make sure location services are enabled.');
        console.error('Geolocation error:', error);
      },
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0
      }
    );
  };

  const updateAddress = async (location) => {
    if (!mapInstanceRef.current) return;
    
    try {
      // Use Nominatim for reverse geocoding (OpenStreetMap's geocoding service)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${location.lat}&lon=${location.lng}&zoom=18&addressdetails=1`
      );
      const data = await response.json();
      
      if (data.display_name) {
        setAddress(data.display_name);
        onLocationSelect({
          latitude: location.lat,
          longitude: location.lng,
          address: data.display_name,
        });
      }
    } catch (error) {
      console.error('Geocoding error:', error);
    }
  };

  const handleRecenter = () => {
    if (mapInstanceRef.current && initialView) {
      mapInstanceRef.current.setView(initialView.center, initialView.zoom);
      if (markerRef.current) {
        markerRef.current.setLatLng(initialView.center);
      }
      updateAddress(initialView.center);
    }
  };

  return (
    <div className={styles.mapContainer}>
      <div className={styles.mapControls}>
        <input
          type="text"
          className={styles.searchBox}
          placeholder="Search for a location..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyPress={handleSearch}
        />
        <button 
          className={styles.currentLocationButton}
          onClick={handleCurrentLocation}
          title="Go to my current location"
        >
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            width="24" 
            height="24" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round" 
            strokeLinejoin="round"
          >
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
        </button>
        <button 
          className={styles.recenterButton}
          onClick={handleRecenter}
          title="Recenter map"
        >
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            width="24" 
            height="24" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round" 
            strokeLinejoin="round"
          >
            <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"></path>
            <path d="M21 3v5h-5"></path>
            <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"></path>
            <path d="M8 16H3v5"></path>
          </svg>
        </button>
      </div>
      {error && <div className={styles.error}>{error}</div>}
      <div ref={mapRef} className={styles.map} />
      {address && (
        <div className={styles.address}>
          <strong>Selected Location:</strong> {address}
        </div>
      )}
    </div>
  );
} 