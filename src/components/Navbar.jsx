// src/components/Navbar.jsx
// Navigasi kecil melayang di kanan atas: Buat Perjalanan dan Riwayat.
// Dibuat melayang agar tidak mengubah tata letak hero di halaman lain.
import { NavLink } from 'react-router-dom';

export default function Navbar() {
  // Gaya dasar tiap tombol navigasi
  const base = 'px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors';

  // Tombol aktif berwarna putih, tombol lain transparan
  const linkClass = ({ isActive }) =>
    `${base} ${isActive ? 'bg-white text-stone-900' : 'text-white/80 hover:text-white'}`;

  return (
    <nav
      className="fixed top-3 right-3 z-50 flex gap-1 p-1 rounded-full shadow-sm"
      style={{
        fontFamily: 'Inter, sans-serif',
        background: 'rgba(26, 26, 46, 0.88)',
        backdropFilter: 'blur(8px)',
      }}
    >
      {/* end: aktif hanya di halaman utama persis, bukan di semua path */}
      <NavLink to="/" end className={linkClass}>Buat Perjalanan</NavLink>
      <NavLink to="/history" className={linkClass}>Riwayat</NavLink>
    </nav>
  );
}
