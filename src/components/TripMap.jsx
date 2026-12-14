// src/components/TripMap.jsx
// Komponen peta Google Maps — menampilkan marker tiap aktivitas dan posisi user
import { useEffect, useRef } from 'react';

export default function TripMap({ activities, userCoords }) {
  const mapRef = useRef(null);   // ref ke div container peta
  const mapObj = useRef(null);   // instance Google Maps object
  const markers = useRef([]);    // simpan semua marker agar bisa dihapus/update

  // Inisialisasi peta saat komponen pertama kali mount
  useEffect(() => {
    if (!window.google || !mapRef.current) return;

    // Pusat peta di koordinat Kota Solo
    mapObj.current = new window.google.maps.Map(mapRef.current, {
      center: { lat: -7.5755, lng: 110.8243 },
      zoom: 13,
      mapTypeControl: false,
      streetViewControl: false,
    });
  }, []);

  // Update marker setiap kali data activities berubah
  useEffect(() => {
    if (!mapObj.current || !window.google) return;

    // Hapus semua marker lama sebelum render ulang
    markers.current.forEach(m => m.setMap(null));
    markers.current = [];

    // Kumpulkan koordinat untuk fit bounds peta otomatis
    const bounds = new window.google.maps.LatLngBounds();

    activities.forEach((activity, index) => {
      if (!activity.place?.latitude) return;

      const position = {
        lat: parseFloat(activity.place.latitude),
        lng: parseFloat(activity.place.longitude),
      };

      // Marker berwarna hijau untuk yang sudah visited, biru untuk planned
      const marker = new window.google.maps.Marker({
        position,
        map: mapObj.current,
        title: activity.place.name,
        label: {
          text: String(index + 1),
          color: 'white',
          fontWeight: 'bold',
        },
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 18,
          fillColor: activity.status === 'visited' ? '#16a34a' : '#2563eb',
          fillOpacity: 1,
          strokeColor: 'white',
          strokeWeight: 2,
        },
      });

      // Info window saat marker diklik — tampilkan nama dan estimasi biaya
      const infoWindow = new window.google.maps.InfoWindow({
        content: `
          <div style="font-family:sans-serif;padding:4px">
            <strong>${activity.place.name}</strong><br/>
            <span style="color:#6b7280;font-size:12px">${activity.time_slot ?? ''}</span><br/>
            <span style="font-size:12px">Rp ${Number(activity.estimated_cost).toLocaleString('id-ID')}</span>
          </div>
        `,
      });

      marker.addListener('click', () => infoWindow.open(mapObj.current, marker));
      markers.current.push(marker);
      bounds.extend(position);
    });

    // Fit peta agar semua marker terlihat
    if (markers.current.length > 0) {
      mapObj.current.fitBounds(bounds);
    }
  }, [activities]);

  // Update marker posisi user saat GPS berubah
  useEffect(() => {
    if (!mapObj.current || !window.google || !userCoords) return;

    // Marker posisi user — berwarna merah
    new window.google.maps.Marker({
      position: { lat: userCoords.lat, lng: userCoords.lng },
      map: mapObj.current,
      title: 'Posisi kamu',
      icon: {
        path: window.google.maps.SymbolPath.CIRCLE,
        scale: 10,
        fillColor: '#ef4444',
        fillOpacity: 1,
        strokeColor: 'white',
        strokeWeight: 2,
      },
    });
  }, [userCoords]);

  return (
    // Container peta — tinggi 300px di mobile, full di desktop
    <div ref={mapRef} className="w-full h-64 md:h-80 rounded-xl overflow-hidden" />
  );
}