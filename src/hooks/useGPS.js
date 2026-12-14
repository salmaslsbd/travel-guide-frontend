// src/hooks/useGPS.js
import { useState, useEffect, useCallback } from 'react';

/**
 * Hook untuk mengakses GPS browser secara terus menerus.
 * Mengembalikan koordinat terkini, status error, dan fungsi stop manual.
 */
export function useGPS({ active = false, intervalMs = 30000 } = {}) {
  const [coords, setCoords]   = useState(null); // { lat, lng, accuracy }
  const [error, setError]     = useState(null);
  const [watching, setWatching] = useState(false);

  const start = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Browser tidak mendukung GPS');
      return;
    }

    setWatching(true);

    // watchPosition terus memantau posisi — bukan sekali tembak
    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy, // akurasi dalam meter
        });
        setError(null);
      },
      (err) => {
        // Error code 1 = user menolak izin GPS
        setError(err.code === 1 ? 'Izin GPS ditolak' : 'GPS error');
      },
      {
        enableHighAccuracy: true,  // pakai GPS hardware, bukan network
        maximumAge: 10000,         // maksimal pakai cache posisi 10 detik
        timeout: 15000,            // timeout jika GPS tidak respons 15 detik
      }
    );

    // Kembalikan fungsi cleanup yang akan dipanggil saat komponen unmount
    return () => {
      navigator.geolocation.clearWatch(watchId);
      setWatching(false);
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    const cleanup = start();
    return cleanup;
  }, [active, start]);

  return { coords, error, watching };
}