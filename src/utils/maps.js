export function getGoogleMapsUrl(place) {
  const query = encodeURIComponent(`${place.name}, ${place.address || 'Surakarta'}`);
  if (place.google_place_id) {
    return `https://www.google.com/maps/search/?api=1&query=${query}&query_place_id=${encodeURIComponent(place.google_place_id)}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}
