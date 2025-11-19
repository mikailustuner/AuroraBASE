import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../contexts/AuthContext';

export const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [requires2FA, setRequires2FA] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { login, verify2FA } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (requires2FA) {
        await verify2FA(username, code);
        await new Promise((resolve) => setTimeout(resolve, 100));
        navigate('/dashboard');
      } else {
        const response = await login(username, password);

        if (response.requires2FA) {
          setRequires2FA(true);
          if (response.qrCode) {
            setQrCode(response.qrCode);
          }
        } else {
          await new Promise((resolve) => setTimeout(resolve, 100));
          navigate('/dashboard');
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-carbon-950 px-6 py-12 text-white">
      <div className="absolute inset-0 bg-aurora-gradient opacity-60" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(76,126,255,0.25),_transparent_45%)]" />
      <div className="relative grid w-full max-w-5xl gap-0 overflow-hidden rounded-[32px] border border-white/10 bg-white/5 shadow-2xl backdrop-blur-xl md:grid-cols-2">
        <div className="border-b border-white/5 p-10 md:border-b-0 md:border-r">
          <p className="text-xs uppercase tracking-[0.35em] text-white/60">Aurora</p>
          <h1 className="mt-3 font-display text-4xl text-white">Console Access</h1>
          <p className="mt-2 text-sm text-white/60">Secure entry to your control plane.</p>
          <ul className="mt-8 space-y-4 text-sm text-white/70">
            <li className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 rounded-full bg-plasma-400 shadow-glow" />
              Hardware-backed MFA enforcement
            </li>
            <li className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 rounded-full bg-aurora-400 shadow-glow" />
              Real-time anomaly detection
            </li>
            <li className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 rounded-full bg-magenta-500 shadow-glow" />
              Federated SSO ready
            </li>
          </ul>
          <div className="mt-10 rounded-3xl border border-white/10 bg-black/20 p-5 text-sm text-white/60">
            <p className="text-xs uppercase tracking-[0.3em] text-white/40">Status</p>
            <p className="mt-2 text-lg text-white">All systems operational</p>
            <div className="mt-4 h-2 rounded-full bg-white/10">
              <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-plasma-500 to-magenta-500 animate-slow-pulse" />
            </div>
          </div>
        </div>
        <div className="p-10">
          <form onSubmit={handleLogin} className="space-y-6">
            {!requires2FA ? (
              <>
                <div>
                  <label htmlFor="username" className="text-sm text-white/60">
                    Username
                  </label>
                  <input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="input-field mt-2"
                    placeholder="Enter your username"
                    autoComplete="username"
                  />
                </div>
                <div>
                  <label htmlFor="password" className="text-sm text-white/60">
                    Password
                  </label>
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="input-field mt-2"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="text-center text-sm text-white/60">
                  <p>Complete multi-factor verification</p>
                  {qrCode && (
                    <div className="mt-4 flex justify-center">
                      <div className="rounded-2xl bg-white p-4">
                        <QRCodeSVG value={qrCode} size={180} />
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <label htmlFor="code" className="text-sm text-white/60">
                    2FA Code
                  </label>
                  <input
                    id="code"
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required
                    maxLength={6}
                    className="input-field mt-2 text-center text-2xl tracking-[0.5em]"
                    placeholder="000000"
                    autoComplete="one-time-code"
                    autoFocus
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRequires2FA(false);
                    setCode('');
                    setQrCode(null);
                  }}
                  className="w-full text-sm text-white/60 transition hover:text-white"
                >
                  Back to login
                </button>
              </>
            )}

            <button type="submit" disabled={isLoading} className="neon-button w-full justify-center disabled:opacity-60">
              {isLoading ? 'Authorizing…' : requires2FA ? 'Verify code' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
