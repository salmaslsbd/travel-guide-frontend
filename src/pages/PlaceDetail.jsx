// src/pages/PlaceDetail.jsx
import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getPlace, isPlacePhotoFresh } from '../api/trips';
import { getGoogleMapsUrl } from '../utils/maps';
import PlaceGallery from '../components/PlaceGallery';

const pageStyle = {
  fontFamily: 'Inter, sans-serif',
  backgroundColor: '#fbf9f5',
  backgroundImage: `linear-gradient(rgba(251, 249, 245, 0.92), rgba(251, 249, 245, 0.92)), url("/batik.jpg")`,
  backgroundRepeat: 'no-repeat',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  backgroundAttachment: 'fixed',
};

function formatActivityPrice(item) {
  const min = Number(item.price_min || 0);
  const max = Number(item.price_max || 0);
  const unit = item.price_unit ? ` ${item.price_unit}` : '';

  if (min <= 0 && max <= 0) return 'Gratis';
  if (max > min) {
    return `Rp ${min.toLocaleString('id-ID')} – Rp ${max.toLocaleString('id-ID')}${unit}`;
  }
  return `Rp ${min.toLocaleString('id-ID')}${unit}`;
}

function formatCategoryLabel(place) {
  const category = place?.category || '';
  const name = String(place?.name || '');

  if (category === 'shopping_mall') {
    if (/\b(pasar|triwindu|klewer|gede|antik)\b/i.test(name)) {
      return 'Pasar & Wisata Belanja';
    }
    if (/\b(mall|plaza|square|paragon)\b/i.test(name)) {
      return 'Pusat Perbelanjaan';
    }
    return 'Wisata Belanja';
  }

  if (category === 'tourist_attraction') {
    if (/\b(taman|park|safari|kebun|hutan|waduk|bendung|danau|satwa|alam)\b/i.test(name)) {
      return 'Wisata Alam';
    }
    return 'Destinasi Wisata';
  }

  const labels = {
    alam: 'Wisata Alam',
    restaurant: 'Kuliner & Restoran',
    cafe: 'Kafe & Nongkrong',
    lodging: 'Penginapan',
  };

  return labels[category] || (category ? category.replaceAll('_', ' ') : 'Destinasi Wisata');
}

export default function PlaceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [place, setPlace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [photosLoading, setPhotosLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setPhotosLoading(!isPlacePhotoFresh(id));

    getPlace(
      id,
      (freshPlace) => {
        if (!cancelled && freshPlace) {
          setPlace(freshPlace);
          setPhotosLoading(false);
        }
      },
      () => {
        if (!cancelled) setPhotosLoading(false);
      }
    )
      .then((res) => {
        if (!cancelled) setPlace(res.data?.data ?? null);
      })
      .catch(() => {
        if (!cancelled) {
          setPlace(null);
          setPhotosLoading(false);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div style={pageStyle} className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-stone-800 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-stone-500 text-sm">Memuat detail kegiatan lokasi...</p>
        </div>
      </div>
    );
  }

  if (!place) {
    return (
      <div style={pageStyle} className="min-h-screen flex items-center justify-center px-6">
        <div className="text-center">
          <p style={{ fontFamily: 'Playfair Display, serif' }} className="text-stone-800 text-xl font-semibold mb-1">
            Tempat tidak ditemukan
          </p>
          <p className="text-stone-500 text-sm mb-4">Data lokasi ini tidak tersedia.</p>
          <Link
            to="/history"
            className="text-white text-sm font-semibold px-5 py-2.5 rounded-xl inline-block"
            style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' }}
          >
            Kembali ke Riwayat
          </Link>
        </div>
      </div>
    );
  }

  const activities = place.place_activities ?? [];
  const photos = place.photos ?? [];
  const isGooglePlace =
    typeof place.google_place_id === 'string' &&
    place.google_place_id.startsWith('ChIJ');
  const showGallerySkeleton =
    photos.length === 0 && photosLoading && isGooglePlace;

  return (
    <div style={pageStyle} className="min-h-screen pb-10">
      <div className="max-w-3xl mx-auto px-4 pt-6 space-y-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
        >
          ← Kembali ke Itinerary
        </button>

        {/* Kartu Header Lokasi */}
        <div className="rounded-2xl overflow-hidden shadow-sm border border-stone-100 bg-white">
          <div className="px-5 py-5" style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' }}>
            <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-xs text-white/90 mb-2">
              {formatCategoryLabel(place)}
            </span>
            <h1 style={{ fontFamily: 'Playfair Display, serif' }} className="text-white text-2xl font-bold">
              {place.name}
            </h1>
          </div>

          <div className="p-5 space-y-3">
            {place.address && (
              <a
                href={getGoogleMapsUrl(place)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-start gap-1.5 text-sm text-stone-600 hover:text-blue-600 hover:underline"
              >
                <span>📍</span>
                <span>{place.address}</span>
                <span className="text-xs">↗</span>
              </a>
            )}

            {(place.local_notes || place.activity_summary) && (
              <p className="text-sm text-stone-600 leading-relaxed">
                {place.local_notes || place.activity_summary}
              </p>
            )}

            {place.address && (
              <div className="pt-1">
                <a
                  href={getGoogleMapsUrl(place)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-white text-xs font-semibold px-4 py-2.5 rounded-xl hover:opacity-90 transition-opacity"
                  style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' }}
                >
                  <span>Buka Lokasi di Google Maps</span>
                  <span>↗</span>
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Galeri Foto Lokasi (langsung reservasi ruang dengan skeleton saat foto masih diambil) */}
        {showGallerySkeleton ? (
          <div className="space-y-3" aria-busy="true" aria-label="Memuat galeri foto">
            <div className="flex items-center justify-between gap-2">
              <p
                style={{ fontFamily: 'Playfair Display, serif' }}
                className="text-stone-800 font-semibold text-lg"
              >
                Galeri Lokasi
              </p>
              <span className="rounded-full bg-stone-200/80 px-3 py-1 text-[11px] font-medium text-stone-500 animate-pulse">
                Memuat foto...
              </span>
            </div>
            <div className="flex gap-3 overflow-hidden">
              <div className="h-64 sm:h-72 w-full sm:w-4/5 flex-shrink-0 rounded-2xl bg-stone-200/80 animate-pulse border border-stone-200/60" />
              <div className="hidden sm:block h-64 sm:h-72 sm:w-1/5 flex-shrink-0 rounded-2xl bg-stone-200/60 animate-pulse border border-stone-200/60" />
            </div>
          </div>
        ) : (
          <PlaceGallery
            key={place.id}
            photos={photos}
            placeName={place.name}
          />
        )}

        {/* Daftar Kegiatan & Rincian Harga */}
        <div>
          <p style={{ fontFamily: 'Playfair Display, serif' }} className="text-stone-800 font-semibold text-lg mb-3">
            Pilihan Kegiatan & Rincian Harga
          </p>

          {activities.length === 0 ? (
            <div className="rounded-2xl bg-white p-5 border border-stone-100 shadow-sm text-sm text-stone-500">
              {place.activity_summary || 'Belum ada rincian pilihan kegiatan tambahan untuk lokasi ini.'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {activities.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white p-4 border border-stone-100 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-800 text-sm">{item.name}</p>
                    {item.description && (
                      <p className="text-xs text-stone-500 mt-1 leading-relaxed">{item.description}</p>
                    )}
                  </div>
                  <span className="self-start sm:self-center flex-shrink-0 rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-900">
                    {formatActivityPrice(item)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}