import { useEffect, useRef, useState } from "react";

export default function SoloAudioPlayer() {
  const audioRef = useRef(null);
  const cleanupRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    // Volume lembut 15% (ubah antara 0.08 - 0.25 sesuai kenyamanan)
    audio.volume = 0.15;

    const events = ["click", "touchstart", "keydown"];

    const removeListeners = () => {
      events.forEach((ev) => window.removeEventListener(ev, tryPlay));
    };
    cleanupRef.current = removeListeners;

    const tryPlay = () => {
      audio
        .play()
        .then(() => {
          setPlaying(true);
          removeListeners();
        })
        .catch(() => {
          // Diblokir browser sampai ada interaksi pertama di layar
        });
    };

    // 1. Coba putar otomatis begitu halaman dibuka
    tryPlay();

    // 2. Jika browser memblokir autoplay awal, langsung putar saat user tap/klik di mana saja
    events.forEach((ev) =>
      window.addEventListener(ev, tryPlay, { passive: true })
    );

    return () => {
      removeListeners();
      audio.pause();
    };
  }, []);

  const togglePlay = (e) => {
    e.stopPropagation();
    const audio = audioRef.current;
    if (!audio) return;

    cleanupRef.current?.();

    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.volume = 0.15;
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => {});
    }
  };

  return (
    <div style={{ position: "fixed", bottom: "20px", right: "20px", zIndex: 9999 }}>
      <audio
        ref={audioRef}
        src="/audio/solo_balapan.mp3"
        loop
        preload="auto"
      />
      <button
        type="button"
        onClick={togglePlay}
        title={playing ? "Matikan musik latar Solo" : "Putar musik suasana Solo"}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "10px 16px",
          borderRadius: "9999px",
          border: "1px solid rgba(255, 255, 255, 0.2)",
          backgroundColor: "#1e1b18",
          color: "#f5efe6",
          fontSize: "13px",
          fontWeight: 600,
          cursor: "pointer",
          boxShadow: "0 4px 14px rgba(0, 0, 0, 0.35)",
        }}
      >
        <span>{playing ? "⏸" : "🎵"}</span>
        <span>{playing ? "Jeda Musik Solo" : "Suasana Solo"}</span>
      </button>
    </div>
  );
}