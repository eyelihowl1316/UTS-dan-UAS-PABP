import { useEffect, useState } from "react";
import "./buktipayment.css";

type Props = { src: string; title: string; onClose: () => void };

export default function ProofDialog({ src, title, onClose }: Props) {
  const [failed, setFailed] = useState(false);
  const isPdf = src.startsWith("data:application/pdf") || /\.pdf($|\?)/i.test(src);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="pf-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="pf-card" role="dialog" aria-modal="true" aria-label={title}>
        <header>
          <strong>{title}</strong>
          <button type="button" onClick={onClose} aria-label="Tutup" autoFocus>
            ×
          </button>
        </header>
        <div className="pf-body">
          {failed ? (
            <p>Gambar bukti tidak bisa ditampilkan. File mungkin rusak atau tidak lengkap.</p>
          ) : isPdf ? (
            <iframe src={src} title={title} />
          ) : (
            <img src={src} alt={title} onError={() => setFailed(true)} />
          )}
        </div>
      </section>
    </div>
  );
}