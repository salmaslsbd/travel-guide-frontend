// src/api/trips.js
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

const memCache = new Map();
const photoMemCache = new Map();
const photoInFlight = new Map();
const placeInFlight = new Map();
const placePhotoFreshAt = new Map();
const PLACE_PHOTO_TTL_MS = 10 * 60 * 1000; // 10 menit di RAM tab
const STORAGE_PREFIX = 'solo_travel_cache_v2:';

// Jangan simpan metadata/URL foto dari Google Places ke sessionStorage
function stripGooglePhotos(place) {
  if (!place || !Array.isArray(place.photos)) return place;
  return {
    ...place,
    photos: place.photos.filter((p) => p?.source !== 'google_places'),
  };
}

// Pinjam foto cover dari photoMemCache di RAM (tanpa ditulis ke sessionStorage)
function hydratePlacePhotos(place) {
  if (!place?.id) return place;
  if (Array.isArray(place.photos) && place.photos.length > 0) return place;
  const cachedCover = photoMemCache.get(`${place.id}:1`);
  if (Array.isArray(cachedCover) && cachedCover.length > 0) {
    return { ...place, photos: cachedCover };
  }
  return place;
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

function fetchPlaceDedup(id) {
  const key = `place:${id}`;
  if (placeInFlight.has(key)) {
    return placeInFlight.get(key);
  }

  const req = api
    .get(`/places/${id}`)
    .then((res) => {
      const fresh = res.data?.data;
      if (fresh) {
        setCache(key, fresh);
        if (Array.isArray(fresh.photos) && fresh.photos.length > 0) {
          placePhotoFreshAt.set(String(id), Date.now());
          photoMemCache.set(`${id}:1`, fresh.photos.slice(0, 1));
          photoMemCache.set(`${id}:5`, fresh.photos.slice(0, 5));
        }
      }
      return res;
    })
    .finally(() => {
      placeInFlight.delete(key);
    });

  placeInFlight.set(key, req);
  return req;
}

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

export const activateTrip = async (id) => {
  const res = await api.patch(`/trips/${id}/activate`);
  removeCache(`trip:${id}`);
  removeCache('trips:list');
  return res;
};

export const getRecommendation = (tripId, lat, lng) =>
  api.post(`/trips/${tripId}/recommend`, { lat, lng });

export const markActivityVisited = async (tripId, activityId) => {
  const res = await api.post(`/trips/${tripId}/activities/${activityId}/visited`);
  removeCache(`trip:${tripId}`);
  return res;
};

export const isPlacePhotoFresh = (id) => {
  const ts = placePhotoFreshAt.get(String(id));
  return Boolean(ts && Date.now() - ts < PLACE_PHOTO_TTL_MS);
};

// Panggil saat hover/sentuh kartu lokasi agar galeri siap sebelum halaman dibuka
export const prefetchPlace = (id) => {
  if (!id || isPlacePhotoFresh(id)) return;
  fetchPlaceDedup(id).catch(() => {});
};

// Ambil detail tempat berdasarkan ID (instan dari cache + refresh latar belakang)
export const getPlace = (id, onRefresh, onSettled) => {
  const key = `place:${id}`;
  const rawCached = getCache(key);
  const cached = rawCached ? hydratePlacePhotos(rawCached) : null;

  if (rawCached && isPlacePhotoFresh(id)) {
    if (typeof onSettled === 'function') onSettled();
    return Promise.resolve({ data: { data: cached } });
  }

  const req = fetchPlaceDedup(id)
    .then((res) => {
      const fresh = res.data?.data;
      if (fresh && typeof onRefresh === 'function') {
        onRefresh(fresh);
      }
      return res;
    })
    .finally(() => {
      if (typeof onSettled === 'function') onSettled();
    });

  if (cached) {
    req.catch(() => {});
    return Promise.resolve({ data: { data: cached } });
  }
  return req;
};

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
      if (photos.length > 0) {
        photoMemCache.set(key, photos);
      }
      return photos;
    })
    .finally(() => {
      photoInFlight.delete(key);
    });

  photoInFlight.set(key, req);
  return req;
};