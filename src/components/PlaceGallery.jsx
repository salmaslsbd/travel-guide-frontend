import { useEffect, useRef, useState } from 'react';

const SOURCE_LABELS = {
  google_places: 'Google Places',
  wikimedia: 'Wikimedia Commons',
  official_website: 'Situs Resmi',
  field_survey: 'Dokumentasi Lapangan',
  unsplash: 'Unsplash',
  pexels: 'Pexels',
};

export default function PlaceGallery({ photos = [], placeName = 'Destinasi' }) {
  const trackRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [failedUrls, setFailedUrls] = useState({});

  const visiblePhotos = photos.filter((photo) => {
    const src = photo.full_url || photo.photo_url;
    return src && !failedUrls[src];
  });

  const safeIndex =
    visiblePhotos.length > 0 ? Math.min(activeIndex, visiblePhotos.length - 1) : 0;
  const activePhoto = visiblePhotos[safeIndex];

  const scrollToSlide = (index) => {
    const track = trackRef.current;
    if (!track || visiblePhotos.length === 0) return;

    const clamped = Math.max(0, Math.min(index, visiblePhotos.length - 1));
    const slide = track.children[clamped];
    if (slide) {
      track.scrollTo({
        left: slide.offsetLeft,
        behavior: 'smooth',
      });
    }
    setActiveIndex(clamped);
  };

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track || track.children.length === 0) return;

    if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 8) {
      setActiveIndex(track.children.length - 1);
      return;
    }

    let closest = 0;
    let minDistance = Infinity;
    Array.from(track.children).forEach((child, idx) => {
      const distance = Math.abs(child.offsetLeft - track.scrollLeft);
      if (distance < minDistance) {
        minDistance = distance;
        closest = idx;
      }
    });
    setActiveIndex(closest);
  };

  useEffect(() => {
    if (!lightboxOpen || visiblePhotos.length === 0) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev + 1) % visiblePhotos.length);
      }
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev - 1 + visiblePhotos.length) % visiblePhotos.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxOpen, visiblePhotos.length]);

  const markFailed = (src) => {
    setFailedUrls((prev) => ({ ...prev, [src]: true }));
  };

  const formatSource = (source) => {
    if (!source) return '';
    return SOURCE_LABELS[source] || source.replace(/_/g, ' ');
  };

  if (visiblePhotos.length === 0) return null;

  const activeSrc = activePhoto?.full_url || activePhoto?.photo_url;
  const hasMultiple = visiblePhotos.length > 1;

  return (
    <section className="my-6 space-y-3">
      {/* Header + tanda geser */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-xl font-semibold text-slate-900">
          Galeri Lokasi
        </h2>

        <div className="flex items-center gap-2">
          {hasMultiple && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">
              Geser untuk lihat foto lain →
            </span>
          )}
          <span className="rounded-full bg-slate-900 px-2.5 py-1 text-xs font-medium text-white">
            {safeIndex + 1} / {visiblePhotos.length}
          </span>
        </div>
      </div>

      {/* Area slider */}
      <div className="relative">
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          className="relative flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth rounded-2xl [&::-webkit-scrollbar]:hidden"
        >
          {visiblePhotos.map((photo, index) => {
            const src = photo.full_url || photo.photo_url;

            return (
              <div
                key={photo.id ?? src}
                className={`group relative shrink-0 snap-start overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm ${
                  hasMultiple ? 'w-[86%] sm:w-[82%]' : 'w-full'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveIndex(index);
                    setLightboxOpen(true);
                  }}
                  className="block w-full text-left"
                >
                  <img
                    src={src}
                    alt={photo.caption || `${placeName} ${index + 1}`}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    fetchPriority={index === 0 ? 'high' : 'auto'}
                    referrerPolicy="no-referrer"
                    onError={() => markFailed(src)}
                    className="aspect-[16/9] w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                  />
                </button>

                {(photo.caption || photo.source || photo.attribution_name) && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent px-4 py-3 text-white">
                    {photo.caption && (
                      <p className="text-sm font-medium leading-snug">
                        {photo.caption}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-200">
                      {photo.attribution_name ? (
                        <>
                          Foto oleh{' '}
                          {photo.attribution_uri ? (
                            <a
                              href={photo.attribution_uri}
                              target="_blank"
                              rel="noreferrer"
                              className="pointer-events-auto underline hover:text-white"
                            >
                              {photo.attribution_name}
                            </a>
                          ) : (
                            photo.attribution_name
                          )}
                          {photo.source ? ` • ${formatSource(photo.source)}` : ''}
                        </>
                      ) : photo.source ? (
                        `Sumber: ${formatSource(photo.source)}`
                      ) : null}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Tombol panah kiri/kanan */}
        {hasMultiple && safeIndex > 0 && (
          <button
            type="button"
            aria-label="Foto sebelumnya"
            onClick={() => scrollToSlide(safeIndex - 1)}
            className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/80 text-xl text-white shadow-md backdrop-blur-sm transition hover:bg-slate-900"
          >
            ‹
          </button>
        )}

        {hasMultiple && safeIndex < visiblePhotos.length - 1 && (
          <button
            type="button"
            aria-label="Foto berikutnya"
            onClick={() => scrollToSlide(safeIndex + 1)}
            className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/80 text-xl text-white shadow-md backdrop-blur-sm transition hover:bg-slate-900"
          >
            ›
          </button>
        )}
      </div>

      {/* Titik indikator slide */}
      {hasMultiple && (
        <div className="flex items-center justify-center gap-2 pt-1">
          {visiblePhotos.map((photo, index) => {
            const isActive = index === safeIndex;
            return (
              <button
                key={`dot-${photo.id ?? index}`}
                type="button"
                aria-label={`Lihat foto ${index + 1}`}
                onClick={() => scrollToSlide(index)}
                className={`h-2 rounded-full transition-all ${
                  isActive
                    ? 'w-7 bg-slate-900'
                    : 'w-2 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            );
          })}
        </div>
      )}

      {/* Zoom layar penuh saat foto diklik */}
      {lightboxOpen && activeSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative w-full max-w-4xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="absolute -top-11 right-0 rounded-full bg-white/15 px-3 py-1 text-sm font-medium text-white hover:bg-white/25"
            >
              Tutup ✕
            </button>

            <div className="relative overflow-hidden rounded-2xl bg-slate-900">
              <img
                src={activeSrc}
                alt={activePhoto.caption || placeName}
                className="max-h-[75vh] w-full object-contain"
              />

              {hasMultiple && (
                <>
                  <button
                    type="button"
                    aria-label="Foto sebelumnya"
                    onClick={() =>
                      setActiveIndex(
                        (prev) => (prev - 1 + visiblePhotos.length) % visiblePhotos.length
                      )
                    }
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/70 text-xl text-white hover:bg-slate-950"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    aria-label="Foto berikutnya"
                    onClick={() =>
                      setActiveIndex((prev) => (prev + 1) % visiblePhotos.length)
                    }
                    className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/70 text-xl text-white hover:bg-slate-950"
                  >
                    ›
                  </button>
                </>
              )}
            </div>

            {activePhoto.caption && (
              <p className="mt-3 text-center text-sm text-slate-200">
                {activePhoto.caption} ({safeIndex + 1}/{visiblePhotos.length})
              </p>
            )}

            {activePhoto.attribution_name && (
              <p className="mt-1 text-center text-xs text-slate-300">
                Foto oleh{' '}
                {activePhoto.attribution_uri ? (
                  <a
                    href={activePhoto.attribution_uri}
                    target="_blank"
                    rel="noreferrer"
                    className="underline hover:text-white"
                  >
                    {activePhoto.attribution_name}
                  </a>
                ) : (
                  activePhoto.attribution_name
                )}
                {activePhoto.source ? ` (${formatSource(activePhoto.source)})` : ''}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}