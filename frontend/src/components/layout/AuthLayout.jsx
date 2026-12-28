import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { Sparkles, ShieldCheck, Award } from 'lucide-react';
import heroVolunteersImg from '../../assets/hero-volunteers.jpg';
import { AnimatedTaglineLoop } from '../common/AnimatedTaglineLoop';

export const AuthLayout = () => {
  return (
    <div className="min-h-screen bg-surface-50 flex flex-col lg:flex-row">
      {/* Left Hero Showcase Panel (Mobile compact banner -> Desktop sticky split half) */}
      <aside className="relative w-full lg:w-[48%] xl:w-[50%] lg:h-screen lg:sticky lg:top-0 overflow-hidden bg-slate-950 text-white flex flex-col justify-between p-6 sm:p-8 lg:p-10 xl:p-14 shrink-0">
        {/* Background Photo */}
        <img
          src={heroVolunteersImg}
          alt="University student volunteers collaborating on campus"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

        {/* Dark Navy Readability Overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-slate-950/90 via-slate-900/75 to-brand-950/60"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-slate-950/65"
        />

        {/* Top Brand Row */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <Link to="/" className="inline-flex items-center gap-3 group">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-brand-600 border border-brand-400/50 flex items-center justify-center shadow-lg shadow-brand-600/30 transition-transform group-hover:scale-105">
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
              <div className="font-black text-xl sm:text-2xl tracking-tight text-white leading-none">
                VOLUN<span className="text-sky-400">TECH</span>
              </div>
              <div className="text-[11px] font-semibold text-slate-300 tracking-wide mt-0.5">
                AI Volunteer Management Platform
              </div>
            </div>
          </Link>

          <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/10 border border-white/20 text-sky-200 backdrop-blur-sm">
            Verified Impact
          </span>
        </div>

        {/* Center Intro Copy */}
        <div className="relative z-10 my-6 sm:my-8 lg:my-auto max-w-xl space-y-3 sm:space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/35 text-amber-300 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Verified Service. Skill-Matched Impact.</span>
          </div>

          <h1 className="text-[22px] sm:text-3xl lg:text-4xl xl:text-[42px] font-black tracking-tight text-white leading-tight pr-2">
            Uniting University Volunteers &amp; Verified NGOs
          </h1>

          <AnimatedTaglineLoop
            intervalMs={2600}
            textClassName="text-xs sm:text-sm lg:text-base text-slate-200/95 font-medium"
            lines={[
              'Discover AI-matched community opportunities near your campus.',
              'Verify attendance with live QR & GPS and earn official volunteer transcripts.',
            ]}
          />

          {/* Compact Highlight Pills (visible on sm+ to keep mobile compact) */}
          <div className="hidden sm:flex flex-wrap gap-2.5 pt-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-semibold text-white backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 text-sky-400" />
              AI Skill Matching
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-semibold text-white backdrop-blur-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              QR &amp; GPS Attendance
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-semibold text-white backdrop-blur-sm">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              Official Transcripts
            </span>
          </div>
        </div>

        {/* Left Footer (Desktop) */}
        <div className="relative z-10 hidden lg:block text-xs text-slate-300/80">
          © 2026 VOLUNTECH · Verified community volunteering for higher education institutions.
        </div>
      </aside>

      {/* Right Auth Form Panel */}
      <main className="flex-1 min-w-0 flex flex-col justify-between p-4 sm:p-8 lg:p-10 xl:p-12 overflow-y-auto">
        <div className="flex-1 flex items-center justify-center py-2 sm:py-4">
          <div className="w-full max-w-2xl flex justify-center">
            <Outlet />
          </div>
        </div>

        {/* Mobile/Tablet Footer */}
        <footer className="lg:hidden pt-6 pb-2 text-center text-xs text-surface-400">
          <p>© 2026 VOLUNTECH. Verified community volunteering for higher education institutions.</p>
        </footer>
      </main>
    </div>
  );
};
