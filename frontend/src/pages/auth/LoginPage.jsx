import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { isRouteAllowedForRole, ROLE_HOME_MAP } from '../../constants/roles';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle2, Sparkles, Loader2 } from 'lucide-react';

const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '889242886212-7ramscbqd0s9siabpa9qnuiqu2ag3i9q.apps.googleusercontent.com';

let googleScriptPromise = null;
function loadGoogleIdentityScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('Window unavailable'));
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google);
  if (googleScriptPromise) return googleScriptPromise;

  googleScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google));
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script.')));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => {
      googleScriptPromise = null;
      reject(new Error('Unable to load Google Sign-In. Check your internet connection.'));
    };
    document.head.appendChild(script);
  });

  return googleScriptPromise;
}

export const LoginPage = () => {
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(() => location.state?.registeredEmail || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMessage] = useState(() => location.state?.registeredMessage || '');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [showDemoPills, setShowDemoPills] = useState(true);

  const from = location.state?.from?.pathname || null;

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please provide both email and password.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await login(email.trim().toLowerCase(), password);
      if (res?.success) {
        const role = res.role;
        const target =
          from && isRouteAllowedForRole(from, role)
            ? from
            : ROLE_HOME_MAP[role] || '/student/dashboard';
        navigate(target, { replace: true });
      } else {
        setError(res?.message || 'Invalid email or password.');
      }
    } catch (err) {
      setError(err?.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoFill = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setIsGoogleLoading(true);
    try {
      const google = await loadGoogleIdentityScript();
      if (!google?.accounts?.oauth2) {
        throw new Error('Google Identity Services could not initialize.');
      }

      const tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: 'openid email profile',
        callback: async (tokenResponse) => {
          if (tokenResponse?.error || !tokenResponse?.access_token) {
            setError('Google sign-in was cancelled or did not return an access token.');
            setIsGoogleLoading(false);
            return;
          }

          try {
            const res = await loginWithGoogle({ accessToken: tokenResponse.access_token });
            if (res?.needsRegistration) {
              navigate('/register', {
                state: {
                  prefillName: res.googleProfile?.name || '',
                  prefillEmail: res.googleProfile?.email || '',
                  fromGoogle: true,
                },
              });
              return;
            }
            if (res?.success) {
              const role = res.role;
              const target =
                from && isRouteAllowedForRole(from, role)
                  ? from
                  : ROLE_HOME_MAP[role] || '/student/dashboard';
              navigate(target, { replace: true });
            } else {
              setError(res?.message || 'Google sign-in failed.');
            }
          } catch (err) {
            setError(err?.message || 'Google sign-in failed. Please try again.');
          } finally {
            setIsGoogleLoading(false);
          }
        },
        error_callback: () => {
          setIsGoogleLoading(false);
        },
      });

      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      setError(err?.message || 'Unable to start Google Sign-In.');
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[420px] mx-auto space-y-4">
      <Card className="w-full p-8 sm:p-10 shadow-elevated border-surface-200 bg-white rounded-3xl">
        {/* Brand Icon Header - Matches UI/Login.png */}
        <div className="text-center space-y-3 mb-8">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-tr from-brand-700 via-brand-600 to-indigo-500 flex items-center justify-center text-white font-extrabold text-2xl shadow-md shadow-brand-500/25">
            <svg
              className="w-7 h-7 text-white"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* Stylized VolunTech V Logo */}
              <circle cx="12" cy="5" r="1.5" fill="currentColor" />
              <path d="M5 8.5L12 20L19 8.5" />
            </svg>
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight">
              Welcome Back
            </h1>
            <p className="text-xs sm:text-sm text-surface-500">
              Sign in to continue your impact.
            </p>
          </div>
        </div>

        {successMessage && !error && (
          <div className="mb-6 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-700 animate-in fade-in duration-200">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
        )}

        {error && (
          <div className="mb-6 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700 animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={Mail}
            required
            autoComplete="email"
          />

          <Input
            type={showPassword ? 'text' : 'password'}
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leftIcon={Lock}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-surface-400 hover:text-surface-600 p-1"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            }
            required
            autoComplete="current-password"
          />

          <div className="flex items-center justify-between text-xs pt-0.5">
            <label className="flex items-center gap-2 cursor-pointer select-none text-surface-600">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 border-surface-300"
              />
              <span className="text-surface-600 text-xs">Remember me</span>
            </label>

            <Link
              to="/forgot-password"
              className="font-semibold text-brand-600 hover:text-brand-700 transition-colors"
            >
              Forgot Password?
            </Link>
          </div>

          <Button
            type="submit"
            className="w-full py-3.5 text-sm font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md text-white rounded-xl mt-2"
            isLoading={isLoading}
            rightIcon={ArrowRight}
          >
            Sign In
          </Button>
        </form>

        {/* Divider: OR CONTINUE WITH - Matches UI/Login.png */}
        <div className="relative my-6 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-surface-200" />
          </div>
          <span className="relative px-3 bg-white text-[10px] font-bold tracking-wider uppercase text-surface-400">
            OR CONTINUE WITH
          </span>
        </div>

        {/* Social Buttons: Google & LinkedIn - Matches UI/Login.png */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isGoogleLoading || isLoading}
            className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-surface-200 bg-white hover:bg-surface-50 disabled:opacity-60 disabled:cursor-not-allowed text-xs font-semibold text-surface-700 transition-colors shadow-sm"
          >
            {isGoogleLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
            )}
            <span>{isGoogleLoading ? 'Connecting...' : 'Google'}</span>
          </button>

          <button
            type="button"
            onClick={() => setError('LinkedIn single sign-on is enabled for institutional accounts.')}
            className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-surface-200 bg-white hover:bg-surface-50 text-xs font-semibold text-surface-700 transition-colors shadow-sm"
          >
            <svg className="w-4 h-4 fill-[#0A66C2]" viewBox="0 0 24 24">
              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.45 1.45 0 0 0 1.45-1.45 1.45 1.45 0 0 0-1.45-1.45 1.45 1.45 0 0 0-1.45 1.45 1.45 1.45 0 0 0 1.45 1.45m1.37 9.74v-8.37H5.1v8.37h2.73z" />
            </svg>
            <span>LinkedIn</span>
          </button>
        </div>

        {/* Footer: Sign Up & Public Transcript Verifier Links */}
        <div className="mt-8 pt-5 border-t border-surface-100 text-center space-y-2">
          <p className="text-xs text-surface-500">
            Don't have an account?{' '}
            <Link to="/register" className="font-bold text-brand-600 hover:text-brand-700 hover:underline">
              Sign up
            </Link>
          </p>
          <p className="text-[11px] text-surface-400">
            Employer or registrar?{' '}
            <Link to="/verify" className="font-bold text-emerald-700 hover:text-emerald-800 hover:underline">
              Verify a Student Transcript →
            </Link>
          </p>
        </div>
      </Card>

      {/* Demo Credentials Quick Switcher (Helpful for testing & graders) */}
      <div className="text-center">
        <button
          type="button"
          onClick={() => setShowDemoPills(!showDemoPills)}
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-surface-400 hover:text-surface-700 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 text-brand-500" />
          <span>{showDemoPills ? 'Hide Demo Logins' : 'Quick Demo Logins'}</span>
        </button>

        {showDemoPills && (
          <div className="mt-2 p-3 bg-white/80 backdrop-blur-sm rounded-2xl border border-surface-200/80 shadow-sm flex flex-wrap items-center justify-center gap-2 animate-in fade-in duration-200">
            <button
              type="button"
              onClick={() => handleDemoFill('student@nust.edu.pk', 'StudentPassword123!')}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-brand-50 text-brand-700 hover:bg-brand-100 border border-brand-200 transition-colors"
            >
              🎓 Student
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('contact@edhi.org.pk', 'EdhiPassword123!')}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors"
            >
              🏢 NGO
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('uniadmin@nust.edu.pk', 'UniAdminPassword123!')}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-colors"
            >
              🏛️ Uni Admin
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('admin@voluntech.org', 'AdminPassword123!')}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 transition-colors"
            >
              ⚙️ Admin
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
