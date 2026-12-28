import React, { useEffect, useState } from 'react';
import { Sparkles, ArrowRight } from 'lucide-react';
import heroVolunteersImg from '../../assets/hero-volunteers.jpg';
import { AnimatedTaglineLoop } from './AnimatedTaglineLoop';

const SPLASH_SESSION_KEY = 'voluntech_opening_intro_seen';
const SPLASH_DURATION_MS = 3800;

const SPLASH_LINES = [
  'Connecting University Volunteers with Verified NGOs',
  'AI Event Matching • Live QR & GPS Check-In • Official Transcripts',
];

/**
 * Full-screen opening splash animation shown once per app launch.
 * Displays the VOLUNTECH brand at the top over the volunteer hero backdrop
 * while sequentially looping two animated tagline lines before entering the app.
 */
export const SplashIntroOverlay = () => {
  const [visible, setVisible] = useState(() => {
    try {
      return sessionStorage.getItem(SPLASH_SESSION_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [closing, setClosing] = useState(false);

  const dismiss = () => {
    setClosing((alreadyClosing) => {
      if (alreadyClosing) return true;
      try {
        sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
      } catch {
        // Ignore storage restrictions
      }
      setTimeout(() => setVisible(false), 420);
      return true;
    });
  };

  useEffect(() => {
    if (!visible) return undefined;
    const timer = setTimeout(() => {
      dismiss();
    }, SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="VolunTech Intro"
      className={`fixed inset-0 z-[100] flex flex-col justify-between bg-slate-950 text-white overflow-hidden transition-opacity duration-400 ${
        closing ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Background Poster / Volunteers Photo */}
      <img
        src={heroVolunteersImg}
        alt="VOLUNTECH student volunteers"
        className="absolute inset-0 w-full h-full object-cover object-center animate-hero-zoom"
      />

      {/* Rich Dark Gradient Readability Overlay */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-slate-950/90 via-slate-950/70 to-slate-950/95"
      />

      {/* Top Brand Header */}
      <header className="relative z-10 px-6 pt-8 sm:px-10 sm:pt-10 flex items-center justify-between animate-tagline-in">
        <div className="inline-flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-600 border border-brand-400/50 flex items-center justify-center shadow-lg shadow-brand-600/35">
            <svg className="w-6 h-6 text-white" viewBox="0 0 48 48" fill="none">
              <path
                d="M12 17L24 35L36 17"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="24" cy="12" r="3.5" fill="#93C5FD" />
            </svg>
          </div>
          <div>
            <h1 className="font-black text-2xl sm:text-3xl tracking-tight text-white leading-none">
              VOLUN<span className="text-sky-400">TECH</span>
            </h1>
            <p className="text-[11px] font-semibold text-slate-300 tracking-wide mt-1">
              AI-Powered Volunteer Management Platform
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={dismiss}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-white/10 hover:bg-white/20 border border-white/20 text-white backdrop-blur-md transition-colors"
        >
          <span>Skip</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </header>

      {/* Center Sequential Looping Lines */}
      <div className="relative z-10 px-6 sm:px-10 max-w-2xl mx-auto text-center space-y-5">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/35 text-amber-300 text-xs font-bold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Verified Service. Skill-Matched Impact.</span>
        </div>

        <AnimatedTaglineLoop
          lines={SPLASH_LINES}
          intervalMs={1850}
          className="items-center text-center min-h-[4.5rem]"
          textClassName="text-xl sm:text-3xl font-extrabold text-white tracking-tight"
        />
      </div>

      {/* Bottom Launch Progress Bar */}
      <footer className="relative z-10 px-6 pb-8 sm:px-10 sm:pb-10 space-y-2.5">
        <div className="max-w-md mx-auto w-full h-1 rounded-full bg-white/15 overflow-hidden">
          <div
            style={{ animationDuration: `${SPLASH_DURATION_MS}ms` }}
            className="h-full bg-gradient-to-r from-sky-400 via-brand-400 to-emerald-400 animate-line-sweep origin-left"
          />
        </div>
        <p className="text-center text-[11px] font-medium text-slate-300/80">
          Launching VOLUNTECH...
        </p>
      </footer>
    </div>
  );
};

export default SplashIntroOverlay;
