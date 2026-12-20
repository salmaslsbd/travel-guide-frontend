// src/pages/TripDetail.jsx
import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getTrip, activateTrip, markActivityVisited, getRecommendation } from '../api/trips';
import { useGPS } from '../hooks/useGPS';
import TripMap from '../components/TripMap';
import PlaceCardPhoto from '../components/PlaceCardPhoto';
import { getGoogleMapsUrl } from '../utils/maps';

const VISITED_RADIUS_M = 200;

const fontLink = document.createElement('link');
fontLink.rel = 'stylesheet';
fontLink.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Inter:wght@400;500;600&display=swap';
document.head.appendChild(fontLink);

function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatRupiah(n) {
  return 'Rp ' + Number(n || 0).toLocaleString('id-ID');
}

function categoryIcon(categoryOrItem, placeName = '') {
  const isObject = typeof categoryOrItem === 'object' && categoryOrItem !== null;
  const category = isObject
    ? (categoryOrItem.category ?? categoryOrItem.place?.category)
    : categoryOrItem;

  const text = isObject
    ? [
        categoryOrItem.name,
        categoryOrItem.place_name,
        categoryOrItem.title,
        categoryOrItem.place?.name,
        categoryOrItem.notes,
        categoryOrItem.description,
        categoryOrItem.local_notes,
      ]
        .filter(Boolean)
        .join(' ')
    : String(placeName ?? '');

  if (category === 'alam') {
    return '🌿';
  }

  if (category === 'tourist_attraction') {
    const alamPattern = /\b(taman|park|safari|kebun|hutan|waduk|bendung|kali|bengawan|danau|satwa|alam|asri|hijau)\b/i;
    if (alamPattern.test(text)) {
      return '🌿';
    }
  }

  const icons = {
    tourist_attraction: '🏛️',
    restaurant: '🍽️',
    lodging: '🏨',
    cafe: '☕',
    shopping_mall: '🛍️',
  };

  return icons[category] ?? '📍';
}

const pageStyle = {
  fontFamily: 'Inter, sans-serif',
  backgroundColor: '#fbf9f5',
  backgroundImage: `linear-gradient(rgba(251, 249, 245, 0.92), rgba(251, 249, 245, 0.92)), url("/batik.jpg")`,
  backgroundRepeat: 'no-repeat',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  backgroundAttachment: 'fixed',
};

export default function TripDetail() {
  const { id } = useParams();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(false);
  const [recos, setRecos] = useState([]);
  const [recoMeta, setRecoMeta] = useState(null);
  const lastRecoTime = useRef(0);

  const [notice, setNotice] = useState(null);
  const gpsAnnounced = useRef(false);

  const { coords, error: gpsError } = useGPS({ active });

  useEffect(() => {
    getTrip(id)
      .then(res => {
        setTrip(res.data.data);
        if (res.data.data.status === 'active') {
          setActive(true);
          setNotice({ type: 'info', text: 'Mengaktifkan lokasi. Izinkan akses lokasi di browser agar rekomendasi mengikuti posisimu.' });
        }
      })
      .catch(() => setTrip(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!coords || !trip || !active) return;

    const allActivities = trip.itinerary_days?.flatMap(d => d.activities) ?? [];
    const unvisited = allActivities.filter(a => a.status === 'planned');

    unvisited.forEach(async (activity) => {
      if (!activity.place) return;
      const dist = haversineMeters(coords.lat, coords.lng, activity.place.latitude, activity.place.longitude);
      if (dist <= VISITED_RADIUS_M) {
        try {
          await markActivityVisited(trip.id, activity.id);
          const updated = await getTrip(id);
          setTrip(updated.data.data);
        } catch {
          // Dicoba lagi pada pembaruan GPS berikutnya
        }
      }
    });

    const now = Date.now();
    if (now - lastRecoTime.current > 60000) {
      lastRecoTime.current = now;
      getRecommendation(trip.id, coords.lat, coords.lng)
        .then(res => {
          setRecos(res.data.data ?? []);
          setRecoMeta(res.data.meta ?? null);
        })
        .catch(() => { });
    }
  }, [coords]);

  useEffect(() => {
    if (coords && active && !gpsAnnounced.current) {
      gpsAnnounced.current = true;
      setNotice({ type: 'success', text: 'Lokasi aktif. Rekomendasi di sekitarmu akan muncul otomatis.' });
    }
  }, [coords, active]);

  useEffect(() => {
    if (gpsError && active) {
      setNotice({
        type: 'warning',
        reload: true,
        text: `${gpsError}. Rekomendasi sekitar tidak aktif. Aktifkan izin lokasi di pengaturan browser, lalu muat ulang halaman.`,
      });
    }
  }, [gpsError, active]);

  useEffect(() => {
    if (notice?.type !== 'success') return;
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  async function handleActivate() {
    await activateTrip(id);
    setNotice({ type: 'info', text: 'Mengaktifkan lokasi. Izinkan akses lokasi di browser agar rekomendasi mengikuti posisimu.' });
    setActive(true);
    const updated = await getTrip(id);
    setTrip(updated.data.data);
  }

  if (loading) {
    return (
      <div style={pageStyle} className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-stone-800 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-stone-500 text-sm">Memuat itinerary...</p>
        </div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div style={pageStyle} className="min-h-screen flex items-center justify-center px-6">
        <div className="text-center">
          <p style={{ fontFamily: 'Playfair Display, serif' }} className="text-stone-800 text-xl font-semibold mb-1">
            Perjalanan tidak ditemukan
          </p>
          <p className="text-stone-500 text-sm mb-4">Perjalanan ini tidak ada di perangkat ini.</p>
          <Link
            to="/history"
            className="text-white text-sm font-semibold px-5 py-2.5 rounded-xl inline-block"
            style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' }}
          >
            Lihat Riwayat
          </Link>
        </div>
      </div>
    );
  }

  const allActivities = trip.itinerary_days?.flatMap(d => d.activities) ?? [];
  const visitedCount = allActivities.filter(a => a.status === 'visited').length;
  const totalEstimated = allActivities.reduce((sum, a) => sum + Number(a.estimated_cost || 0), 0);
  const totalTicket = allActivities.reduce((sum, a) => sum + Number(a.ticket_cost || 0), 0);
  const totalMeal = allActivities.reduce((sum, a) => sum + Number(a.meal_cost || 0), 0);
  const totalParking = allActivities.reduce((sum, a) => sum + Number(a.transport_cost || 0), 0);
  const remainingBudget = Number(trip.total_budget || 0) - totalEstimated;
  const costIncomplete = allActivities.some(a => a.cost_complete === false);

  return (
    <div style={pageStyle} className="min-h-screen pb-12">

      {/* Hero header */}
      <div className="relative overflow-hidden" style={{ minHeight: '220px' }}>
        <img
          src="/keraton.jpg"
          alt="Kota Solo"
          className="absolute inset-0 w-full h-full object-cover"
          onError={e => { e.target.style.display = 'none'; }}
        />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.68) 100%)' }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pt-10 pb-6 lg:pt-12 lg:pb-8">
          <div className="lg:flex lg:items-end lg:justify-between lg:gap-8">
            <div>
              <p className="text-white/70 text-xs mb-1 tracking-wide">Itinerary Perjalanan</p>
              <h1
                style={{ fontFamily: 'Playfair Display, serif', fontSize: '28px', lineHeight: '1.2' }}
                className="text-white font-bold mb-1 lg:text-4xl"
              >
                Wisata {trip.destination}
              </h1>
              <p className="text-white/80 text-sm mb-5 lg:mb-0">
                {trip.duration_days} hari &middot; {trip.preferences?.join(', ')}
                {allActivities.length > 0 && ` · ${allActivities.length} destinasi`}
              </p>
            </div>

            {/* Budget kamu dan estimasi total */}
            <div className="flex gap-3 lg:min-w-[380px]">
              <div
                className="flex-1 rounded-xl px-4 py-3"
                style={{ background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)' }}
              >
                <p className="text-white/70 text-xs mb-0.5">Budget kamu</p>
                <p className="text-white font-semibold text-base lg:text-lg">{formatRupiah(trip.total_budget)}</p>
              </div>
              <div
                className="flex-1 rounded-xl px-4 py-3"
                style={{ background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)' }}
              >
                <p className="text-white/70 text-xs mb-0.5">Estimasi total</p>
                <p className="text-white font-semibold text-base lg:text-lg">
                  {costIncomplete ? 'Belum lengkap' : formatRupiah(totalEstimated)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Kontainer Utama: 1 kolom di HP, 2 kolom seimbang di Laptop */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 lg:pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">

          {/* KOLOM KIRI (Peta, Aksi Perjalanan, Ringkasan Anggaran, & Rekomendasi Sekitar) */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-4 lg:sticky lg:top-6">

            {/* Peta Google Maps */}
            {allActivities.length > 0 && (
              <div className="rounded-2xl overflow-hidden shadow-sm border border-stone-200/70 bg-white">
                <TripMap activities={allActivities} userCoords={coords} />
              </div>
            )}

            {/* Status GPS */}
            {active && (
              <div
                className={`text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 ${
                  coords
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                    : 'bg-amber-50 text-amber-700 border border-amber-100'
                }`}
              >
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${coords ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                {gpsError
                  ? `GPS Error: ${gpsError}`
                  : coords
                    ? `GPS aktif · akurasi ±${Math.round(coords.accuracy)}m`
                    : 'Menunggu sinyal GPS...'}
              </div>
            )}

            {/* Tombol mulai perjalanan */}
            {trip.status === 'draft' && (
              <button
                onClick={handleActivate}
                className="w-full text-white font-semibold py-3.5 rounded-xl text-sm shadow-sm transition-opacity hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' }}
              >
                Mulai Perjalanan
              </button>
            )}

            {/* Ringkasan Rincian Anggaran (tampil rapi di sidebar laptop & mobile) */}
            {allActivities.length > 0 && (
              <div className="rounded-2xl bg-white/95 border border-stone-200/70 shadow-sm p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <p style={{ fontFamily: 'Playfair Display, serif' }} className="text-stone-800 font-semibold text-sm">
                    Rincian Estimasi Biaya
                  </p>
                  {active && (
                    <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      {visitedCount}/{allActivities.length} dikunjungi
                    </span>
                  )}
                </div>

                {(totalTicket + totalMeal + totalParking) > 0 && (
                  <div className="space-y-1.5 text-xs text-stone-600 pt-1 border-t border-stone-100">
                    <div className="flex justify-between">
                      <span>Tiket masuk wisata</span>
                      <span className="font-medium text-stone-800">{formatRupiah(totalTicket)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Konsumsi, belanja &amp; hotel</span>
                      <span className="font-medium text-stone-800">{formatRupiah(totalMeal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Biaya parkir</span>
                      <span className="font-medium text-stone-800">{formatRupiah(totalParking)}</span>
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
                  <span className="text-stone-500">Sisa estimasi budget</span>
                  <span className={`font-semibold ${remainingBudget >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                    {remainingBudget >= 0 ? formatRupiah(remainingBudget) : `-${formatRupiah(Math.abs(remainingBudget))}`}
                  </span>
                </div>
              </div>
            )}

            {/* REKOMENDASI DI SEKITAR KAMU */}
            {active && (recos.length > 0 || recoMeta?.validation_status === 'no_candidates') && (
              <div className="space-y-3">
                <div
                  className="rounded-2xl px-4 py-4 shadow-sm"
                  style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' }}
                >
                  <p
                    style={{ fontFamily: 'Playfair Display, serif' }}
                    className="font-semibold text-white text-base"
                  >
                    Rekomendasi di sekitar kamu
                  </p>
                  <p className="text-xs mt-1" style={{ color: '#D5D2DC' }}>
                    Berdasarkan posisi GPS saat ini
                  </p>
                </div>

                {recos.length === 0 ? (
                  <div
                    className="rounded-xl px-4 py-4 border"
                    style={{ background: '#FFFFFF', borderColor: '#E9E2D7' }}
                  >
                    <p className="text-sm" style={{ color: '#806D59' }}>
                      Belum ada tempat yang valid dalam radius {recoMeta?.radius_km} km dari posisimu.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {recos.map((reco, i) => {
                      const recoPlaceId = reco.place_id ?? reco.id;

                      return (
                        <div
                          key={recoPlaceId ?? i}
                          className="rounded-xl px-4 py-3.5 border shadow-sm"
                          style={{ background: '#FFFFFF', borderColor: '#E9E2D7' }}
                        >
                          {recoPlaceId && (
                            <PlaceCardPhoto
                              placeId={recoPlaceId}
                              placeName={reco.name}
                              to={`/place/${recoPlaceId}`}
                              className="mb-2.5"
                            />
                          )}

                          {recoPlaceId ? (
                            <Link
                              to={`/place/${recoPlaceId}`}
                              className="font-semibold text-sm hover:text-amber-800 hover:underline transition-colors"
                              style={{ color: '#1a1a2e' }}
                            >
                              {reco.name}
                            </Link>
                          ) : (
                            <p className="font-semibold text-sm" style={{ color: '#1a1a2e' }}>
                              {reco.name}
                            </p>
                          )}

                          {reco.reason && (
                            <p className="text-xs mt-1" style={{ color: '#806D59' }}>
                              {reco.reason}
                            </p>
                          )}

                          <div className="flex items-center gap-1 mt-2 text-xs" style={{ color: '#A17B4D' }}>
                            <span>📍</span>
                            <span>
                              {reco.distance_m != null && `${reco.distance_m} m`}
                              {reco.distance_m != null && ' · '}
                              {reco.cost_complete === false
                                ? 'Biaya belum tersedia'
                                : formatRupiah(reco.estimated_cost)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* KOLOM KANAN (Jadwal Itinerary Lengkap per Hari) */}
          <div className="lg:col-span-7 xl:col-span-8">
            <div className="flex items-center justify-between mb-3">
              <p
                style={{ fontFamily: 'Playfair Display, serif' }}
                className="text-stone-800 font-semibold text-lg lg:text-xl"
              >
                Itinerary Lengkap
              </p>
              <span className="text-xs text-stone-500">
                {trip.itinerary_days?.length ?? 0} hari perjalanan
              </span>
            </div>

            {trip.itinerary_days?.map(day => {
              const dayTotal = day.activities?.reduce((sum, a) => sum + Number(a.estimated_cost || 0), 0) ?? 0;
              const dayIncomplete = day.activities?.some(a => a.cost_complete === false);

              return (
                <div
                  key={day.id}
                  className="rounded-2xl overflow-hidden shadow-sm border border-stone-200/70 bg-white mb-4"
                >
                  {/* Header hari */}
                  <div className="px-4 sm:px-5 py-3 flex justify-between items-center" style={{ background: '#1a1a2e' }}>
                    <span style={{ fontFamily: 'Playfair Display, serif' }} className="text-white font-semibold">
                      Hari {day.day_number}
                    </span>
                    <span className="text-white/80 text-xs font-medium">
                      {dayIncomplete ? 'Biaya belum lengkap' : formatRupiah(dayTotal)}
                    </span>
                  </div>

                  {/* Aktivitas hari ini */}
                  {day.activities?.map((activity, idx) => {
                    const place = activity.place;
                    const placeId = place?.id ?? activity.place_id;
                    const hasMultipleActivities =
                      Array.isArray(place?.place_activities) && place.place_activities.length > 0;
                    const placeLabel = place?.name ?? `Tempat #${activity.place_id}`;

                    return (
                      <div
                        key={activity.id}
                        className={`px-4 sm:px-5 py-4 flex items-start gap-3 sm:gap-4 border-b border-stone-100 last:border-0 transition-colors hover:bg-stone-50/60 ${
                          activity.status === 'visited' ? 'bg-emerald-50/70' : ''
                        }`}
                      >
                        {/* Nomor urut atau centang bila sudah dikunjungi */}
                        <div
                          className={`mt-0.5 w-6 h-6 sm:w-7 sm:h-7 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-semibold ${
                            activity.status === 'visited'
                              ? 'bg-emerald-500 text-white'
                              : 'bg-stone-100 text-stone-600'
                          }`}
                        >
                          {activity.status === 'visited' ? '✓' : idx + 1}
                        </div>

                        {/* Isi kartu: foto + info kiri, harga kanan */}
                        <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-4">
                          {/* Kiri: Thumbnail foto + nama tempat, jam, keterangan kegiatan, alamat Maps, alasan */}
                          <div className="min-w-0 flex-1 flex flex-col xl:flex-row xl:items-start gap-3">
                            <PlaceCardPhoto
                              placeId={placeId}
                              placeName={placeLabel}
                              to={placeId ? `/place/${placeId}` : undefined}
                              className="w-full sm:max-w-[260px] xl:w-44 xl:max-w-none flex-shrink-0"
                            />

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                {placeId ? (
                                  <Link
                                    to={`/place/${placeId}`}
                                    className="font-semibold text-stone-800 text-sm sm:text-[15px] hover:text-amber-800 underline decoration-stone-300 underline-offset-4 transition-colors"
                                  >
                                    {categoryIcon(place)} {placeLabel}
                                  </Link>
                                ) : (
                                  <span className="font-semibold text-stone-800 text-sm sm:text-[15px]">
                                    {categoryIcon(place)} {placeLabel}
                                  </span>
                                )}

                                <span className="inline-flex items-center rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                                  {activity.time_slot}
                                </span>
                              </div>

                              {/* Keterangan kegiatan singkat */}
                              {place?.activity_summary && (
                                <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
                                  {place.activity_summary}
                                </p>
                              )}

                              {/* Tautan ke halaman detail (foto galeri + pilihan kegiatan bila tersedia) */}
                              {hasMultipleActivities && placeId ? (
                                <div className="mt-2">
                                  <Link
                                    to={`/place/${placeId}`}
                                    className="inline-flex items-center gap-1 rounded-full bg-amber-50/70 hover:bg-amber-100/80 text-amber-900 border border-amber-200/80 px-2.5 py-0.5 text-xs font-medium transition-colors"
                                  >
                                    <span>Tersedia {place.place_activities.length} pilihan kegiatan &amp; rincian harga</span>
                                    <span aria-hidden="true">→</span>
                                  </Link>
                                </div>
                              ) : placeId ? (
                                <div className="mt-2">
                                  <Link
                                    to={`/place/${placeId}`}
                                    className="inline-flex items-center gap-1 rounded-full bg-stone-50 hover:bg-stone-100 text-stone-700 border border-stone-200 px-2.5 py-0.5 text-xs font-medium transition-colors"
                                  >
                                    <span>Lihat foto &amp; detail lokasi</span>
                                    <span aria-hidden="true">→</span>
                                  </Link>
                                </div>
                              ) : null}

                              {/* Alamat klikable -> langsung buka Google Maps */}
                              {place?.address && (
                                <a
                                  href={getGoogleMapsUrl(place)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Buka lokasi ini di Google Maps"
                                  className="mt-2 inline-flex items-start gap-1 text-xs text-stone-400 hover:text-blue-600 hover:underline transition-colors group"
                                >
                                  <span className="flex-shrink-0">📍</span>
                                  <span>{place.address}</span>
                                  <span className="flex-shrink-0 opacity-70 group-hover:opacity-100">↗</span>
                                </a>
                              )}

                              {/* Alasan rekomendasi */}
                              {activity.reason && (
                                <p className="text-xs text-stone-500 mt-1.5 italic leading-relaxed">
                                  {activity.reason}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Kanan: Nominal biaya & label biaya mengisi ruang kanan di layar lebar */}
                          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1.5 sm:flex-shrink-0 sm:min-w-[150px] pt-1 sm:pt-0 border-t sm:border-t-0 border-stone-100">
                            {activity.cost_complete === false ? (
                              <>
                                <span className="inline-flex items-center rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 border border-amber-200">
                                  Biaya belum tersedia
                                </span>
                                <span className="text-[11px] text-stone-400 sm:text-right">(data harga kosong)</span>
                              </>
                            ) : (
                              <>
                                <span className="inline-flex items-center rounded-lg bg-amber-50 px-2.5 py-1 text-xs sm:text-sm font-semibold text-amber-900 border border-amber-200/80">
                                  {formatRupiah(activity.estimated_cost)}
                                </span>
                                <span className="text-[11px] text-stone-500 sm:text-right">
                                  {activity.cost_label || 'Estimasi biaya'}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}

            <p className="text-center text-xs text-stone-400 pt-1 pb-2">
              Estimasi biaya dihitung dari data harga tersimpan. Harga aktual bisa berbeda.
            </p>
          </div>

        </div>
      </div>

      {/* Notifikasi lokasi */}
      {notice && (
        <div
          role="status"
          className={`fixed left-1/2 -translate-x-1/2 bottom-5 z-50 w-[calc(100%-2rem)] max-w-md rounded-2xl px-4 py-3 shadow-lg text-sm flex items-start gap-3 border ${
            notice.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : notice.type === 'warning'
                ? 'bg-amber-50 text-amber-900 border-amber-200'
                : 'bg-white text-stone-700 border-stone-200'
          }`}
        >
          <p className="flex-1 leading-snug">{notice.text}</p>
          {notice.reload && (
            <button onClick={() => window.location.reload()} className="font-semibold underline whitespace-nowrap">
              Muat ulang
            </button>
          )}
          <button onClick={() => setNotice(null)} aria-label="Tutup" className="opacity-60 hover:opacity-100 leading-none">
            &times;
          </button>
        </div>
      )}
    </div>
  );
}