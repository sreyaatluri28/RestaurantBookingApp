'use client';
import { useEffect, useRef, useState } from 'react';

export default function RestaurantMap({ lat, lng }) {
  const mapRef = useRef(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  useEffect(() => {
    const loadMap = () => {
      if (!window.google || !window.google.maps || !lat || !lng) {
        setTimeout(loadMap, 500); // Retry every 0.5s
        return;
      }

      const location = {
        lat: parseFloat(lat),
        lng: parseFloat(lng),
      };

      const map = new window.google.maps.Map(mapRef.current, {
        center: location,
        zoom: 15,
      });

      new window.google.maps.Marker({
        position: location,
        map,
      });

      setMapLoaded(true);
    };

    loadMap();
  }, [lat, lng]);

  return (
    <div ref={mapRef} style={{ width: '100%', height: '300px' }}>
      {!mapLoaded && 'Loading map...'}
    </div>
  );
}