import { useEffect, useState } from "react";
import "./RejectDialog.css";

const presets = [
  "Nominal transfer tidak sesuai",
  "Bukti buram atau tidak terbaca",
  "Dana belum masuk ke rekening",
];

type Props = {
  customer: string;
  code: string;
  amount: string;
  onCancel: () => void;
  onSubmit: (reason: string) => void;
};

export default function RejectDialog({ customer, code, amount, onCancel, onSubmit }: Props) {
  const [reason, setReason] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div
      className="rj-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <form
        aria-labelledby="rj-title"
        aria-modal="true"
        className="rj-card"
        role="dialog"
        onSubmit={(e) => {
          e.preventDefault();
          if (reason.trim()) onSubmit(reason.trim());
        }}
      >
        <header className="rj-head">
          <h2 id="rj-title">Tolak bukti pembayaran</h2>
          <p>Pelanggan bisa mengunggah ulang sebelum tenggat.</p>
        </header>

        <div className="rj-body">
          <div className="rj-slip">
            <div>
              <strong>{customer}</strong>
              <small>{code}</small>
            </div>
            <strong>{amount}</strong>
          </div>

          <div className="rj-chips">
            {presets.map((text) => (
              <button
                key={text}
                type="button"
                aria-pressed={reason === text}
                onClick={() => setReason(text)}
              >
                {text}
              </button>
            ))}
          </div>

          <label className="rj-field">
            <span>Alasan penolakan</span>
            <textarea
              autoFocus
              required
              rows={3}
              maxLength={200}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Pilih di atas atau tulis sendiri"
            />
            <small>{reason.length}/200</small>
          </label>

          <div className="rj-actions">
            <button type="button" className="rj-cancel" onClick={onCancel}>
              Batal
            </button>
            <button type="submit" className="rj-submit" disabled={!reason.trim()}>
              Tolak bukti
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
