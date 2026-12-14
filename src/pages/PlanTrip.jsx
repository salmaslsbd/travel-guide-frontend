// src/pages/PlanTrip.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createTrip } from '../api/trips';

// Google Fonts
const fontLink = document.createElement('link');
fontLink.rel = 'stylesheet';
fontLink.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Inter:wght@400;500;600&display=swap';
document.head.appendChild(fontLink);

const PREFERENCES = ['kuliner', 'kafe', 'budaya', 'alam', 'belanja', 'penginapan'];
const NOTE_LIMIT = 500;

// Animasi khusus untuk box form
const formStyles = `
  /* Box muncul dari bawah dengan naik pelan */
  @keyframes cardRise {
    0%   { opacity: 0; transform: translateY(36px) scale(0.97); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
  }
  /* Isi form muncul berurutan */
  @keyframes fieldIn {
    0%   { opacity: 0; transform: translateY(14px); }
    100% { opacity: 1; transform: translateY(0); }
  }
  /* Chip mantul sedikit saat dipilih */
  @keyframes chipPop {
    0%   { transform: scale(0.88); }
    60%  { transform: scale(1.08); }
    100% { transform: scale(1); }
  }
  /* Pesan error goyang sekali */
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    20%, 60% { transform: translateX(-6px); }
    40%, 80% { transform: translateX(6px); }
  }
  /* Kilau lewat di tombol */
  @keyframes sheen {
    0%   { transform: translateX(-120%) skewX(-20deg); }
    100% { transform: translateX(320%) skewX(-20deg); }
  }
  /* Tombol berdenyut halus saat loading */
  @keyframes loadingPulse {
    0%, 100% { opacity: 1; }
    50%      { opacity: 0.65; }
  }
  /* Notifikasi lokasi turun dari atas */
  @keyframes toastIn {
    0%   { opacity: 0; transform: translate(-50%, -14px); }
    100% { opacity: 1; transform: translate(-50%, 0); }
  }

  /* Pemisah ornamen di bawah foto */
  @keyframes edgeIn {
    0%   { opacity: 0; transform: scaleX(0.6); }
    100% { opacity: 1; transform: scaleX(1); }
  }
  .trip-edge {
    transform-origin: center;
    animation: edgeIn 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.2s both;
  }

  /* Ilustrasi siluet kota di bawah box */
  @keyframes skylineRise {
    0%   { opacity: 0; transform: translateY(24px); }
    100% { opacity: 1; transform: translateY(0); }
  }
  /* Matahari terbenam yang "bernapas" pelan */
  @keyframes sunBreath {
    0%, 100% { opacity: 0.75; transform: scale(1); }
    50%      { opacity: 1;    transform: scale(1.05); }
  }
  .trip-skyline {
    animation: skylineRise 1.1s cubic-bezier(0.22, 1, 0.36, 1) 0.9s both;
  }
  .trip-sun {
    transform-box: fill-box;
    transform-origin: center;
    animation: sunBreath 7s ease-in-out infinite;
  }

  .trip-card {
    animation: cardRise 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
    box-shadow:
      0 1px 0 rgba(255, 255, 255, 0.9) inset,
      0 18px 40px -16px rgba(26, 26, 46, 0.28),
      0 4px 12px -4px rgba(26, 26, 46, 0.10);
  }
  /* Jeda animasi per kolom diatur lewat variabel --d agar urutannya tidak bergantung pada posisi elemen */
  .trip-field {
    animation: fieldIn 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
    animation-delay: var(--d, 0.3s);
  }

  .trip-input {
    transition: border-color 0.2s ease, box-shadow 0.25s ease, transform 0.2s ease, background-color 0.2s ease;
  }
  .trip-input:hover {
    border-color: rgba(120, 113, 108, 0.55);
  }
  .trip-input:focus {
    border-color: #b8893f;
    box-shadow: 0 0 0 4px rgba(184, 137, 63, 0.18);
    background-color: #ffffff;
    transform: translateY(-1px);
  }

  .trip-chip {
    transition: transform 0.18s ease, box-shadow 0.2s ease, background-color 0.2s ease, color 0.2s ease;
  }
  .trip-chip:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 14px -6px rgba(26, 26, 46, 0.35);
  }
  .trip-chip:active {
    transform: scale(0.95);
  }
  .trip-chip-on {
    animation: chipPop 0.32s ease both;
  }

  .trip-error {
    animation: shake 0.45s ease both;
  }

  .trip-toast {
    position: fixed;
    top: 12px;
    left: 50%;
    transform: translateX(-50%);
    width: calc(100% - 32px);
    max-width: 420px;
    z-index: 50;
    animation: toastIn 0.5s cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .trip-btn {
    position: relative;
    overflow: hidden;
    transition: transform 0.2s ease, box-shadow 0.25s ease;
  }
  .trip-btn::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 35%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.28), transparent);
    transform: translateX(-120%) skewX(-20deg);
    pointer-events: none;
  }
  .trip-btn:not(:disabled):hover {
    transform: translateY(-2px);
    box-shadow: 0 14px 24px -10px rgba(26, 26, 46, 0.6);
  }
  .trip-btn:not(:disabled):hover::after {
    animation: sheen 0.9s ease;
  }
  .trip-btn:not(:disabled):active {
    transform: translateY(0) scale(0.98);
  }
  .trip-btn:disabled {
    cursor: not-allowed;
    animation: loadingPulse 1.2s ease-in-out infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .trip-card, .trip-field, .trip-edge, .trip-skyline, .trip-sun, .trip-chip-on,
    .trip-error, .trip-toast, .trip-btn:disabled, .trip-btn:hover::after {
      animation: none !important;
    }
    .trip-toast { opacity: 1; }
    .trip-input, .trip-chip, .trip-btn { transition: none !important; }
  }
`;

export default function PlanTrip() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // Scroll dikunci selama animasi masuk supaya scrollbar tidak sempat muncul
  const [settled, setSettled] = useState(false);
  // Notifikasi lokasi: muncul sebentar setelah animasi masuk, lalu hilang sendiri
  const [showLocationNote, setShowLocationNote] = useState(false);

  useEffect(() => {
    const settle = setTimeout(() => setSettled(true), 2200);
    const open   = setTimeout(() => setShowLocationNote(true), 2400);
    const close  = setTimeout(() => setShowLocationNote(false), 11000);
    return () => {
      clearTimeout(settle);
      clearTimeout(open);
      clearTimeout(close);
    };
  }, []);

  const [form, setForm] = useState({
    destination: 'Solo',
    duration_days: '',
    preferences: ['kuliner'],
    total_budget: '',
  });
  const [note, setNote] = useState('');

  function togglePref(pref) {
    setForm(prev => ({
      ...prev,
      preferences: prev.preferences.includes(pref)
        ? prev.preferences.filter(p => p !== pref)
        : [...prev.preferences, pref],
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.preferences.length === 0) {
      setError('Pilih minimal satu preferensi.');
      return;
    }
    if (!form.duration_days || Number(form.duration_days) < 1) {
      setError('Durasi minimal 1 hari.');
      return;
    }
    if (!form.total_budget || Number(form.total_budget) < 50000) {
      setError('Budget minimal Rp 50.000.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Lokasi (GPS) sengaja tidak dikirim di sini. Posisi baru dibaca setelah pengguna menekan "Mulai Perjalanan".
      const payload = {
        ...form,
        duration_days: Number(form.duration_days),
        total_budget: Number(form.total_budget),
      };
      const text = note.trim();
      if (text) payload.prompt = text;

      const res = await createTrip(payload);
      navigate(`/trip/${res.data.data.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal membuat trip. Coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        fontFamily: 'Inter, sans-serif',
        minHeight: '100dvh',
        overflowY: settled ? 'auto' : 'hidden',
        overflowX: 'hidden',
        backgroundColor: '#fbf9f5',
        backgroundImage: `linear-gradient(rgba(251, 249, 245, 0.92), rgba(251, 249, 245, 0.92)), url("/batik.jpg")`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
      className="flex flex-col"
    >
      <style>{formStyles}</style>

      {/* Notifikasi lokasi (bukan bagian form) */}
      {showLocationNote && (
        <div
          role="status"
          aria-live="polite"
          className="trip-toast rounded-2xl px-4 py-3 flex items-start gap-3 text-sm"
          style={{
            background: 'rgba(26, 26, 46, 0.94)',
            color: '#ffffff',
            boxShadow: '0 14px 30px -12px rgba(26, 26, 46, 0.55)',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#e0b872" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-none mt-0.5" aria-hidden="true">
            <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
            <circle cx="12" cy="10" r="2.5" />
          </svg>
          <p className="flex-1 leading-snug text-white/90">
            Itinerary disusun dari preferensimu. Lokasimu baru diminta setelah kamu menekan{' '}
            <span className="font-semibold text-white">Mulai Perjalanan</span>, untuk rekomendasi tempat di sekitarmu.
          </p>
          <button
            type="button"
            onClick={() => setShowLocationNote(false)}
            aria-label="Tutup notifikasi"
            className="flex-none text-white/60 hover:text-white text-lg leading-none px-1"
          >
            &times;
          </button>
        </div>
      )}

      {/* Hero image */}
      <div className="relative w-full flex-none" style={{ height: 'clamp(125px, 21dvh, 200px)' }}>
        <img
          src="/keraton.jpg"
          alt="Kota Solo"
          className="w-full h-full object-cover"
          onError={e => { e.target.style.display = 'none'; }}
        />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.6) 100%)' }}
        />
        <div className="absolute bottom-0 left-0 px-5 pb-4">
          <p className="text-white/70 text-xs tracking-wide mb-1">AI Travel Guide</p>
          <h1
            style={{ fontFamily: 'Playfair Display, serif', fontSize: '26px', lineHeight: '1.2' }}
            className="text-white font-bold"
          >
            Wisata Kota Solo
          </h1>
        </div>
      </div>

      {/* Pemisah ornamen: garis navy + deretan tumpal (segitiga khas batik) berwarna emas */}
      <div className="trip-edge w-full flex-none" aria-hidden="true">
        <div style={{ height: '3px', background: '#1a1a2e' }} />
        <svg width="100%" height="9" className="block" style={{ marginTop: '-0.5px' }}>
          <defs>
            <pattern id="tumpal" width="16" height="9" patternUnits="userSpaceOnUse">
              <polygon points="0,0 16,0 8,9" fill="#b8893f" fillOpacity="0.9" />
            </pattern>
          </defs>
          <rect width="100%" height="9" fill="url(#tumpal)" />
        </svg>
      </div>

      {/* Form & Ilustrasi (lebar seragam max-w-md agar proporsional di semua ukuran layar) */}
      <div className="px-6 flex-none">
        <div
          className="trip-card relative mt-4 mx-auto w-full max-w-md rounded-3xl overflow-hidden"
          style={{
            background: 'rgba(255, 255, 255, 0.72)',
            backdropFilter: 'blur(14px)',
            WebkitBackdropFilter: 'blur(14px)',
            border: '1px solid rgba(255, 255, 255, 0.8)',
          }}
        >
          <form onSubmit={handleSubmit} noValidate className="px-5 pt-4 pb-4 space-y-3.5">

            {error && (
              <div
                key={error}
                role="alert"
                className="trip-error bg-red-50/90 backdrop-blur-sm border border-red-100 text-red-600 text-sm rounded-xl px-4 py-3"
              >
                {error}
              </div>
            )}

            {/* Durasi */}
            <div className="trip-field" style={{ '--d': '0.30s' }}>
              <label htmlFor="duration" className="block text-sm font-medium text-stone-700 mb-1.5">
                Durasi Perjalanan (hari)
              </label>
              <input
                id="duration"
                type="number"
                inputMode="numeric"
                min={1}
                max={14}
                placeholder="Contoh: 2"
                value={form.duration_days}
                onChange={e => setForm(prev => ({ ...prev, duration_days: e.target.value }))}
                className="trip-input w-full border border-stone-200/80 rounded-xl px-4 py-2 text-stone-800 text-base focus:outline-none bg-white/90"
              />
            </div>

            {/* Preferensi */}
            <div className="trip-field" style={{ '--d': '0.42s' }}>
              <span className="block text-sm font-medium text-stone-700 mb-1.5">
                Preferensi Wisata
              </span>
              <div className="flex flex-wrap gap-2">
                {PREFERENCES.map(pref => {
                  const active = form.preferences.includes(pref);
                  return (
                    <button
                      key={pref}
                      type="button"
                      aria-pressed={active}
                      onClick={() => togglePref(pref)}
                      className={`trip-chip ${active ? 'trip-chip-on' : ''} px-4 py-1.5 rounded-full text-sm font-medium shadow-sm`}
                      style={{
                        background: active ? '#1a1a2e' : 'rgba(255, 255, 255, 0.85)',
                        color: active ? '#ffffff' : '#57534e',
                        border: active ? 'none' : '1px solid rgba(214, 211, 209, 0.6)',
                      }}
                    >
                      {pref}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Budget */}
            <div className="trip-field" style={{ '--d': '0.54s' }}>
              <label htmlFor="budget" className="block text-sm font-medium text-stone-700 mb-1.5">
                Total Budget (Rp)
              </label>
              <input
                id="budget"
                type="number"
                inputMode="numeric"
                min={50000}
                step={50000}
                placeholder="Contoh: 500000"
                value={form.total_budget}
                onChange={e => setForm(prev => ({ ...prev, total_budget: e.target.value }))}
                className="trip-input w-full border border-stone-200/80 rounded-xl px-4 py-2 text-stone-800 text-base focus:outline-none bg-white/90"
              />
              {form.total_budget && (
                <p className="text-xs text-stone-600 mt-1 px-1 font-medium">
                  {Number(form.total_budget).toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })}
                </p>
              )}
            </div>

            {/* Catatan bebas (opsional) */}
            <div className="trip-field" style={{ '--d': '0.66s' }}>
              <label htmlFor="note" className="block text-sm font-medium text-stone-700 mb-1.5">
                Ceritakan perjalananmu <span className="text-stone-400 font-normal">(opsional)</span>
              </label>
              <textarea
                id="note"
                rows={2}
                maxLength={NOTE_LIMIT}
                placeholder="Contoh: suka tempat tenang, tidak terlalu ramai"
                value={note}
                onChange={e => setNote(e.target.value)}
                className="trip-input w-full border border-stone-200/80 rounded-xl px-4 py-2 text-stone-800 text-base focus:outline-none bg-white/90 resize-none"
              />
              <p className="text-xs text-stone-400 mt-1 px-1 text-right">{note.length}/{NOTE_LIMIT}</p>
            </div>

            {/* Submit */}
            <div className="trip-field" style={{ '--d': '0.78s' }}>
              <button
                type="submit"
                disabled={loading}
                className="trip-btn w-full text-white font-semibold py-3 rounded-xl text-sm shadow-sm"
                style={{
                  background: loading ? '#9ca3af' : 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
                }}
              >
                {loading ? 'Membuat itinerary...' : 'Buat Itinerary'}
              </button>
            </div>
          </form>
        </div>

        {/* Ilustrasi siluet Surakarta — ukuran otomatis mengikuti lebar form */}
        <div className="trip-skyline mx-auto w-full max-w-md pt-4 pb-6" aria-hidden="true">
          <div className="flex items-center justify-center gap-3 px-6 mb-1.5">
            <span className="w-8 sm:w-12" style={{ height: '1px', background: 'linear-gradient(to right, transparent, rgba(184,137,63,0.7))' }} />
            <p
              className="text-xs sm:text-sm text-stone-500 italic whitespace-nowrap"
              style={{ fontFamily: 'Playfair Display, serif', letterSpacing: '0.08em' }}
            >
              Surakarta Hadiningrat
            </p>
            <span className="w-8 sm:w-12" style={{ height: '1px', background: 'linear-gradient(to left, transparent, rgba(184,137,63,0.7))' }} />
          </div>

          <div
            className="w-full"
            style={{
              WebkitMaskImage: 'linear-gradient(to right, transparent 0%, #000 8%, #000 92%, transparent 100%)',
              maskImage: 'linear-gradient(to right, transparent 0%, #000 8%, #000 92%, transparent 100%)',
            }}
          >
            <svg
              viewBox="0 0 400 164"
              className="block w-full h-auto"
            >
              <defs>
                <radialGradient id="sunGrad" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#e0b872" stopOpacity="0.85" />
                  <stop offset="70%" stopColor="#e0b872" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#e0b872" stopOpacity="0" />
                </radialGradient>
                <pattern id="kawung" width="16" height="16" patternUnits="userSpaceOnUse">
                  <circle cx="0" cy="0" r="8" fill="none" stroke="#b8893f" strokeWidth="0.7" />
                  <circle cx="16" cy="0" r="8" fill="none" stroke="#b8893f" strokeWidth="0.7" />
                  <circle cx="0" cy="16" r="8" fill="none" stroke="#b8893f" strokeWidth="0.7" />
                  <circle cx="16" cy="16" r="8" fill="none" stroke="#b8893f" strokeWidth="0.7" />
                  <circle cx="8" cy="8" r="8" fill="none" stroke="#b8893f" strokeWidth="0.7" />
                </pattern>
              </defs>

              {/* Matahari senja */}
              <circle className="trip-sun" cx="200" cy="100" r="62" fill="url(#sunGrad)" />

              {/* Pohon beringin kiri & kanan */}
              <g fill="#1a1a2e" opacity="0.45">
                <rect x="19" y="122" width="3" height="28" />
                <circle cx="20" cy="112" r="15" />
                <circle cx="31" cy="120" r="9" />
                <rect x="379" y="124" width="3" height="26" />
                <circle cx="380" cy="114" r="14" />
                <circle cx="369" cy="122" r="9" />
              </g>

              {/* Pendopo joglo (kiri) */}
              <g fill="#1a1a2e" opacity="0.78">
                <polygon points="78,88 102,88 90,74" />
                <polygon points="62,102 118,102 104,88 76,88" />
                <polygon points="44,118 136,118 122,102 58,102" />
                {[58, 74, 90, 106, 122].map(x => (
                  <rect key={x} x={x} y="118" width="3" height="24" />
                ))}
                <rect x="50" y="142" width="80" height="8" />
              </g>

              {/* Pasar Gede (kanan) */}
              <g fill="#1a1a2e" opacity="0.78">
                <polygon points="298,82 322,82 334,94 286,94" />
                <rect x="292" y="94" width="36" height="12" />
                <polygon points="280,106 340,106 358,122 262,122" />
                <rect x="270" y="122" width="80" height="28" />
              </g>
              <g fill="#fbf9f5" opacity="0.55">
                {[278, 291, 304, 317, 330].map(x => (
                  <path key={x} d={`M${x} 142 v-8 a3 3 0 0 1 6 0 v8 z`} />
                ))}
              </g>

              {/* Panggung Sangga Buwana (tengah) */}
              <g fill="#1a1a2e" opacity="0.92">
                <rect x="200" y="40" width="0.8" height="12" />
                <polygon points="190,72 210,72 200,52" />
                <rect x="195" y="72" width="10" height="12" />
                <polygon points="187,92 213,92 205,84 195,84" />
                <rect x="193" y="92" width="14" height="12" />
                <polygon points="184,112 216,112 208,104 192,104" />
                <rect x="191" y="112" width="18" height="18" />
                <rect x="188" y="130" width="24" height="20" />
              </g>
              <g fill="#fbf9f5" opacity="0.6">
                <rect x="198.5" y="76" width="3" height="5" rx="1.5" />
                <rect x="198" y="96" width="4" height="6" rx="2" />
                <rect x="197.5" y="118" width="5" height="8" rx="2.5" />
              </g>

              {/* Garis tanah + pita motif kawung sejajar lebar form */}
              <rect x="0" y="150" width="400" height="1.2" fill="#1a1a2e" opacity="0.6" />
              <rect x="0" y="154" width="400" height="10" fill="url(#kawung)" opacity="0.65" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}