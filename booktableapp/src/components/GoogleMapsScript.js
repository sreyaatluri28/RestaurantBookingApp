'use client';
import Script from 'next/script';
const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

export default function GoogleMapsScript() {
  return (
    <Script
      src={`https://maps.googleapis.com/maps/api/js?key=${API_KEY}`}
      strategy="afterInteractive"
      onLoad={() => console.log("✅ Google Maps script loaded")}
    />
  );
}