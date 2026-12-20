// src/api/trips.js
// Semua fungsi komunikasi ke backend Laravel + cache instan untuk navigasi cepat
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Cache berlapis (in-memory + sessionStorage) agar perpindahan halaman instan (0 ms)
const memCache = new Map();
const photoMemCache = new Map();
const photoInFlight = new Map();
const STORAGE_PREFIX = 'solo_travel_cache_v2:';

// Jangan simpan metadata/URL foto dari Google Places ke sessionStorage
function stripGooglePhotos(place) {
  if (!place || !Array.isArray(place.photos)) return place;
  return {
    ...place,
    photos: place.photos.filter((p) => p?.source !== 'google_places'),
  };
}

function getCache(key) {
  if (memCache.has(key)) return memCache.get(key);
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    memCache.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

function setCache(key, value) {
  if (value === undefined || value === null) return;
  memCache.set(key, value);
  try {
    const storageValue = key.startsWith('place:') ? stripGooglePhotos(value) : value;
    sessionStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(storageValue));
  } catch {
    // Abaikan jika kuota sessionStorage penuh
  }
}

function removeCache(key) {
  memCache.delete(key);
  try {
    sessionStorage.removeItem(STORAGE_PREFIX + key);
  } catch {
    // Abaikan error storage
  }
}

// Simpan otomatis seluruh objek place dari itinerary ke cache tempat
function primePlacesFromTrip(trip) {
  const days = trip?.itinerary_days;
  if (!Array.isArray(days)) return;
  for (const day of days) {
    if (!Array.isArray(day.activities)) continue;
    for (const act of day.activities) {
      if (act?.place?.id) {
        const placeKey = `place:${act.place.id}`;
        const existing = memCache.get(placeKey);
        if (!existing || !Array.isArray(existing.photos) || existing.photos.length === 0) {
          setCache(placeKey, act.place);
        }
      }
    }
  }
}

// Info masa aktif token pengunjung
export const getSession = () => {
  const cached = getCache('session:meta');
  const req = api.get('/session').then((res) => {
    const fresh = res.data?.data;
    if (fresh) setCache('session:meta', fresh);
    return res;
  });

  if (cached) {
    req.catch(() => {});
    return Promise.resolve({ data: { data: cached } });
  }
  return req;
};

// Riwayat perjalanan milik token (perangkat) ini
export const getTrips = () => {
  const cached = getCache('trips:list');
  const req = api.get('/trips').then((res) => {
    const fresh = res.data?.data;
    if (Array.isArray(fresh)) setCache('trips:list', fresh);
    return res;
  });

  if (cached) {
    req.catch(() => {});
    return Promise.resolve({ data: { data: cached } });
  }
  return req;
};

// Buat trip baru + generate itinerary, langsung simpan ke cache
export const createTrip = async (data) => {
  const res = await api.post('/trips', data);
  const created = res.data?.data;
  if (created?.id) {
    setCache(`trip:${created.id}`, created);
    primePlacesFromTrip(created);
  }
  removeCache('trips:list');
  return res;
};

// Ambil detail trip beserta itinerary lengkap (instan dari cache + refresh latar belakang)
export const getTrip = (id) => {
  const key = `trip:${id}`;
  const cached = getCache(key);
  const req = api.get(`/trips/${id}`).then((res) => {
    const fresh = res.data?.data;
    if (fresh) {
      setCache(key, fresh);
      primePlacesFromTrip(fresh);
    }
    return res;
  });

  if (cached) {
    req.catch(() => {});
    return Promise.resolve({ data: { data: cached } });
  }
  return req;
};

// Konfirmasi itinerary, ubah status ke active
export const activateTrip = async (id) => {
  const res = await api.patch(`/trips/${id}/activate`);
  removeCache(`trip:${id}`);
  removeCache('trips:list');
  return res;
};

// Kirim koordinat GPS untuk mendapat rekomendasi adaptif dari Gemini
export const getRecommendation = (tripId, lat, lng) =>
  api.post(`/trips/${tripId}/recommend`, { lat, lng });

// Tandai satu aktivitas sebagai sudah dikunjungi
export const markActivityVisited = async (tripId, activityId) => {
  const res = await api.post(`/trips/${tripId}/activities/${activityId}/visited`);
  removeCache(`trip:${tripId}`);
  return res;
};

// Ambil detail tempat berdasarkan ID (instan dari cache + refresh latar belakang)
export const getPlace = (id, onRefresh) => {
  const key = `place:${id}`;
  const cached = getCache(key);
  const req = api.get(`/places/${id}`).then((res) => {
    const fresh = res.data?.data;
    if (fresh) {
      setCache(key, fresh);
      if (typeof onRefresh === 'function') onRefresh(fresh);
    }
    return res;
  });

  if (cached) {
    req.catch(() => {});
    return Promise.resolve({ data: { data: cached } });
  }
  return req;
};

// Ambil foto kartu tempat (in-memory only agar tidak memicu double request & aman secara ketentuan)
export const getPlacePhotos = (placeId, limit = 1) => {
  if (!placeId) return Promise.resolve([]);
  const key = `${placeId}:${limit}`;

  if (photoMemCache.has(key)) {
    return Promise.resolve(photoMemCache.get(key));
  }
  if (photoInFlight.has(key)) {
    return photoInFlight.get(key);
  }

  const req = api
    .get(`/places/${placeId}/photos`, { params: { limit } })
    .then((res) => {
      const photos = Array.isArray(res.data?.data) ? res.data.data : [];
      photoMemCache.set(key, photos);
      return photos;
    })
    .finally(() => {
      photoInFlight.delete(key);
    });

  photoInFlight.set(key, req);
  return req;
};