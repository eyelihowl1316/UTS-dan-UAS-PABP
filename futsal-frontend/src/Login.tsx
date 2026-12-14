import { useState, type FormEvent } from "react";
import { api } from "./api";
import type { AuthUser } from "./api";
import "./Login.css";
import Lapangan from "./assets/lapangan.png";
import Logo from "./assets/MJBCourt Logo.png";

interface LoginProps {
  onLogin: (user: AuthUser) => void;
}

function PasswordInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-wrap" style={{ position: "relative" }}>
      <input
        type={visible ? "text" : "password"}
        autoComplete="current-password"
        placeholder="Masukkan kata sandi"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
      />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setVisible((v) => !v)}
      >
        {visible ? "Sembunyikan" : "Tampilkan"}
      </button>
    </div>
  );
}

function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await api.auth.login(email.trim(), password);

      // Web ini khusus owner. Tolak role lain SEBELUM token disimpan.
      if (result.user.role !== "owner") {
        throw new Error("Akun ini tidak memiliki akses ke web owner.");
      }

      localStorage.setItem("token", result.token);
      localStorage.setItem("user", JSON.stringify(result.user));

      onLogin(result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      className="login-page"
      style={{
        backgroundImage: `linear-gradient(135deg, rgba(8, 44, 28, 0.55), rgba(8, 44, 28, 0.2)), url(${Lapangan})`,
      }}
    >
      <section className="login-card">
        <div className="login-brand">
          <img src={Logo} alt="MJB Court Logo" className="login-logo" />
          <div>
            <h1>
              MJB<span>Court</span>
            </h1>
            <small>SPORTS MANAGEMENT</small>
          </div>
        </div>

        <div className="login-heading">
          <h2>Selamat datang kembali</h2>
          <p>
            Masuk dengan email untuk mengelola lapangan, pemesanan, dan
            pembayaran.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="login-field">
            <span>Alamat Email</span>
            <input
              type="email"
              autoComplete="username"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          <label className="login-field">
            <span>Kata Sandi</span>
            <PasswordInput value={password} onChange={setPassword} />
          </label>

          {error && (
            <div className="login-error" role="alert">
              <span>!</span>
              {error}
            </div>
          )}

          <button className="login-button" type="submit" disabled={loading}>
            {loading ? "Memproses..." : "Masuk"}
          </button>
        </form>
      </section>
    </main>
  );
}

export default Login;