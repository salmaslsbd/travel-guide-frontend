// src/components/PlaceCardPhoto.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPlacePhotos } from '../api/trips';

export default function PlaceCardPhoto({
  placeId,
  placeName = 'Destinasi',
  to,
  className = 'mb-3',
}) {
  const [photo, setPhoto] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!placeId) {
      setPhoto(null);
      setFailed(false);
      return;
    }

    let active = true;
    setPhoto(null);
    setFailed(false);

    getPlacePhotos(placeId, 1)
      .then((photos) => {
        if (!active) return;
        setPhoto(photos?.[0] || null);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
    };
  }, [placeId]);

  if (failed || !photo) return null;

  const src = photo.full_url || photo.photo_url;
  if (!src) return null;

  const imageEl = (
    <img
      src={src}
      alt={photo.caption || placeName}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`aspect-[16/9] w-full object-cover ${
        to ? 'transition duration-300 group-hover:scale-[1.03]' : ''
      }`}
    />
  );

  return (
    <div className={`relative overflow-hidden rounded-xl bg-stone-100 ${className}`}>
      {to ? (
        <Link to={to} className="group block h-full w-full">
          {imageEl}
        </Link>
      ) : (
        imageEl
      )}

      {photo.attribution_name && (
        <span className="pointer-events-none absolute bottom-1.5 right-1.5 max-w-[calc(100%-12px)] truncate rounded bg-stone-950/70 px-1.5 py-0.5 text-[10px] leading-tight text-white">
          Foto:{' '}
          {photo.attribution_uri ? (
            <a
              href={photo.attribution_uri}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="pointer-events-auto underline hover:text-stone-100"
            >
              {photo.attribution_name}
            </a>
          ) : (
            photo.attribution_name
          )}
        </span>
      )}
    </div>
  );
}