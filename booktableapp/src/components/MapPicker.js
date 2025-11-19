'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import styles from './MapPicker.module.css';

// Dynamically import Leaflet with no SSR
const MapPickerContent = dynamic(() => import('./MapPickerContent'), {
  ssr: false
});

export default function MapPicker({ onLocationSelect, initialLocation }) {
  return (
    <div className={styles.mapContainer}>
      <MapPickerContent 
        onLocationSelect={onLocationSelect}
        initialLocation={initialLocation}
      />
    </div>
  );
} 