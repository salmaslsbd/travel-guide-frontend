// src/api/trips.js
// Semua fungsi komunikasi ke backend Laravel dikumpulkan di sini
import axios from 'axios';

const api = axios.create({
  // Bawaan '/api': satu origin lewat Vite proxy (dev) atau reverse proxy (produksi).
  // VITE_API_URL hanya diisi bila backend berada di domain lain.
  baseURL: import.meta.env.VITE_API_URL || '/api',
  // Kirim cookie token pengunjung pada setiap request
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Info masa aktif token pengunjung (isi token tidak pernah dikirim ke frontend)
export const getSession = () => api.get('/session');

// Riwayat perjalanan milik token (perangkat) ini
export const getTrips = () => api.get('/trips');

// Buat trip baru + generate itinerary
export const createTrip = (data) => api.post('/trips', data);

// Ambil detail trip beserta itinerary lengkap
export const getTrip = (id) => api.get(`/trips/${id}`);

// Konfirmasi itinerary, ubah status ke active
export const activateTrip = (id) => api.patch(`/trips/${id}/activate`);

// Kirim koordinat GPS untuk mendapat rekomendasi adaptif dari Gemini
export const getRecommendation = (tripId, lat, lng) =>
  api.post(`/trips/${tripId}/recommend`, { lat, lng });

// Tandai satu aktivitas sebagai sudah dikunjungi
export const markActivityVisited = (tripId, activityId) =>
  api.post(`/trips/${tripId}/activities/${activityId}/visited`);

// Ambil detail tempat berdasarkan ID untuk tampilkan nama di rekomendasi
export const getPlace = (id) => api.get(`/places/${id}`);
