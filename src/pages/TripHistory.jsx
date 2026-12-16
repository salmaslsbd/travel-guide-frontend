// src/pages/TripHistory.jsx
// Riwayat perjalanan milik token (perangkat) ini.
// Font Playfair Display dan Inter sudah dimuat oleh PlanTrip.jsx dan TripDetail.jsx.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTrips, getSession } from '../api/trips';

// Label dan warna badge untuk setiap status trip
const STATUS = {
  draft: { label: 'Draft', cls: 'bg-amber-100 text-amber-800 border border-amber-200' },
  active: { label: 'Berjalan', cls: 'bg-emerald-100 text-emerald-800 border border-emerald-200' },
  completed: { label: 'Selesai', cls: 'bg-sky-100 text-sky-800 border border-sky-200' },
};

function formatRupiah(n) {
  return 'Rp ' + Number(n).toLocaleString('id-ID');
}

// Tanggal panjang bahasa Indonesia, contoh: "16 Oktober 2026"
function formatDate(value) {
  return new Date(value).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// Latar batik yang sama dengan halaman lain
const pageStyle = {
  fontFamily: 'Inter, sans-serif',
  backgroundColor: '#fbf9f5',
  backgroundImage: `linear-gradient(rgba(251, 249, 245, 0.92), rgba(251, 249, 245, 0.92)), url("/batik.jpg")`,
  backgroundRepeat: 'no-repeat',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  backgroundAttachment: 'fixed',
};

export default function TripHistory() {
  const navigate = useNavigate();
  const [trips, setTrips] = useState(null); // null berarti masih memuat
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0); // dinaikkan untuk mengulang pemuatan

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setError('');
      setTrips(null);
      try {
        // Berurutan, bukan paralel: request pertama yang membuat token baru
        const tripsRes = await getTrips();
        if (cancelled) return;
        setTrips(tripsRes.data.data);

        // Info masa aktif token bersifat tambahan, kegagalannya tidak menghentikan halaman
        const sessionRes = await getSession().catch(() => null);
        if (!cancelled) setSession(sessionRes?.data?.data ?? null);
      } catch {
        if (!cancelled) setError('Riwayat tidak dapat dimuat. Periksa koneksi lalu coba lagi.');
      }
    }

    load();
    return () => { cancelled = true; };
  }, [attempt]);

  return (
    <div style={pageStyle} className="min-h-screen pb-10">
      <div className="px-4 pt-16 max-w-xl mx-auto">

        {/* Judul dan tombol buat perjalanan baru */}
        <div className="flex items-end justify-between gap-3 mb-4">
          <div>
            <p className="text-stone-600 text-xs tracking-wide mb-1">AI Travel Guide</p>
            <h1 style={{ fontFamily: 'Playfair Display, serif' }} className="text-stone-900 text-2xl font-bold leading-tight">
              Riwayat Perjalanan
            </h1>
          </div>
          <button
            onClick={() => navigate('/')}
            className="text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-sm hover:opacity-95 transition-opacity"
            style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' }}
          >
            Buat Baru
          </button>
        </div>

        {/* Keadaan memuat */}
        {trips === null && !error && (
          <div className="text-center py-16">
            <div className="w-8 h-8 border-2 border-stone-800 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-stone-600 text-sm">Memuat riwayat...</p>
          </div>
        )}

        {/* Keadaan error */}
        {error && (
          <div className="bg-red-50/90 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
            <p>{error}</p>
            <button onClick={() => setAttempt(a => a + 1)} className="mt-2 text-xs font-semibold underline">
              Coba lagi
            </button>
          </div>
        )}

        {/* Keadaan kosong */}
        {trips && trips.length === 0 && (
          <div className="rounded-2xl border border-stone-200/80 bg-white/95 px-4 py-10 text-center shadow-sm">
            <p style={{ fontFamily: 'Playfair Display, serif' }} className="text-stone-900 text-lg font-semibold mb-1">
              Belum ada perjalanan
            </p>
            <p className="text-stone-600 text-sm mb-4">Perjalanan yang kamu buat di perangkat ini akan muncul di sini.</p>
            <button
              onClick={() => navigate('/')}
              className="text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-sm hover:opacity-95 transition-opacity"
              style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' }}
            >
              Buat Perjalanan
            </button>
          </div>
        )}

        {/* Daftar perjalanan */}
        <div className="space-y-3">
          {trips?.map(t => {
            const st = STATUS[t.status] ?? STATUS.draft;
            const isCompleted = t.status === 'completed';

            return (
              <div key={t.id} className="rounded-2xl border border-stone-200/80 bg-white/95 shadow-sm p-4">
                {/* Destinasi, tanggal dibuat, dan status */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p style={{ fontFamily: 'Playfair Display, serif' }} className="text-stone-900 font-semibold text-lg leading-tight">
                      Wisata {t.destination}
                    </p>
                    <p className="text-xs text-stone-600 mt-0.5">Dibuat {formatDate(t.created_at)}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${st.cls}`}>{st.label}</span>
                </div>

                {/* Durasi dan batas anggaran */}
                <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-[#f6f1e7] border border-[#e5dccb] px-3 py-2.5">
                    <p className="text-stone-600 font-medium">Durasi</p>
                    <p className="text-stone-900 font-semibold text-sm mt-0.5">{t.duration_days} hari</p>
                  </div>
                  <div className="rounded-xl bg-[#f6f1e7] border border-[#e5dccb] px-3 py-2.5">
                    <p className="text-stone-600 font-medium">Batas anggaran</p>
                    <p className="text-stone-900 font-semibold text-sm mt-0.5">{formatRupiah(t.total_budget)}</p>
                  </div>
                </div>

                {/* Preferensi wisata */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {t.preferences?.map(p => (
                    <span
                      key={p}
                      className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#f4efe6] text-stone-700 border border-[#dfd6c5]"
                    >
                      {p}
                    </span>
                  ))}
                </div>

                {/* Membuka trip lama tidak memanggil Gemini lagi, hanya membaca data tersimpan */}
                <button
                  onClick={() => navigate(`/trip/${t.id}`)}
                  className={`mt-4 w-full text-sm font-semibold py-2.5 rounded-xl transition-all ${
                    isCompleted
                      ? 'bg-stone-200 text-stone-800 hover:bg-stone-300'
                      : 'text-white shadow-sm hover:opacity-95 active:scale-[0.99]'
                  }`}
                  style={isCompleted ? undefined : { background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' }}
                >
                  {isCompleted ? 'Lihat' : 'Lanjutkan'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Catatan masa aktif token */}
        {trips && (
          <p className="text-center text-xs text-stone-600 mt-6 leading-relaxed">
            Riwayat hanya tersimpan di browser ini.
            {session?.expires_at && <> Aktif sampai {formatDate(session.expires_at)}, diperpanjang setiap kamu memakai aplikasi.</>}
          </p>
        )}
      </div>
    </div>
  );
}
