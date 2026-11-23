import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/Card';
import { Link } from 'react-router-dom';
import {
  Users,
  Calendar,
  Clock,
  Plus,
  QrCode,
  FileSpreadsheet,
  Megaphone,
  ShieldCheck,
  TrendingUp,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

export const NgoDashboardPage = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      {/* ── Top Header with "+ Post New Event" Button (Matches UI/NGO Dashboard.png) ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight flex items-center gap-2">
            Welcome Back 👋
          </h1>
          <p className="text-xs sm:text-sm text-surface-500 mt-1">
            Manage your volunteers, events, and community impact from one place.
          </p>
        </div>

        <Link
          to="/ngo/create-event"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white font-bold text-sm shadow-md transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Post New Event</span>
        </Link>
      </div>

      {/* ── Verified NGO Banner (Matches UI/NGO Dashboard.png) ── */}
      <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/90 border border-emerald-200/80 flex items-center gap-3.5 text-emerald-900 shadow-xs">
        <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div>
          <h4 className="font-extrabold text-xs sm:text-sm text-emerald-950 flex items-center gap-1.5">
            <span>✔ Verified NGO</span>
          </h4>
          <p className="text-xs text-emerald-700 mt-0.5">
            Your organization is verified and can create volunteer opportunities.
          </p>
        </div>
      </div>

      {/* ── 4 KPI Cards with Sparklines (Matches UI/NGO Dashboard.png) ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Active Volunteers */}
        <Card className="p-5 flex flex-col justify-between bg-white border border-surface-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-0.5">
              ↗ +5%
            </span>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-surface-400">
              ACTIVE VOLUNTEERS
            </p>
            <p className="text-2xl sm:text-3xl font-black text-surface-900 mt-0.5">1,248</p>
          </div>
          {/* Sparkline curve */}
          <div className="mt-3 h-6 w-full flex items-end">
            <svg className="w-full h-full text-blue-400/40" preserveAspectRatio="none" viewBox="0 0 100 25">
              <path
                d="M0,20 Q25,10 50,15 T100,5 L100,25 L0,25 Z"
                fill="currentColor"
                opacity="0.3"
              />
              <path d="M0,20 Q25,10 50,15 T100,5" fill="none" stroke="#3b82f6" strokeWidth="2" />
            </svg>
          </div>
        </Card>

        {/* Card 2: Events Posted */}
        <Card className="p-5 flex flex-col justify-between bg-white border border-surface-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-surface-400">
              EVENTS POSTED
            </p>
            <p className="text-2xl sm:text-3xl font-black text-surface-900 mt-0.5">52</p>
          </div>
          <div className="mt-3 h-6 w-full flex items-end">
            <svg className="w-full h-full text-indigo-400/40" preserveAspectRatio="none" viewBox="0 0 100 25">
              <path
                d="M0,22 Q30,12 60,18 T100,8 L100,25 L0,25 Z"
                fill="currentColor"
                opacity="0.3"
              />
              <path d="M0,22 Q30,12 60,18 T100,8" fill="none" stroke="#6366f1" strokeWidth="2" />
            </svg>
          </div>
        </Card>

        {/* Card 3: Total Hours Contributed */}
        <Card className="p-5 flex flex-col justify-between bg-white border border-surface-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-surface-400">
              TOTAL HOURS CONTRIBUTED
            </p>
            <p className="text-2xl sm:text-3xl font-black text-surface-900 mt-0.5">
              18,540 <span className="text-sm font-normal text-surface-500">Hrs</span>
            </p>
          </div>
          <div className="mt-3 h-6 w-full flex items-end">
            <svg className="w-full h-full text-amber-400/40" preserveAspectRatio="none" viewBox="0 0 100 25">
              <path
                d="M0,23 Q25,18 50,14 T100,6 L100,25 L0,25 Z"
                fill="currentColor"
                opacity="0.3"
              />
              <path d="M0,23 Q25,18 50,14 T100,6" fill="none" stroke="#f59e0b" strokeWidth="2" />
            </svg>
          </div>
        </Card>

        {/* Card 4: Upcoming Events */}
        <Card className="p-5 flex flex-col justify-between bg-white border border-surface-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-surface-400">
              UPCOMING EVENTS
            </p>
            <p className="text-2xl sm:text-3xl font-black text-surface-900 mt-0.5">12</p>
          </div>
          <div className="mt-3 h-6 w-full flex items-end">
            <svg className="w-full h-full text-blue-400/40" preserveAspectRatio="none" viewBox="0 0 100 25">
              <path
                d="M0,21 Q30,17 60,11 T100,7 L100,25 L0,25 Z"
                fill="currentColor"
                opacity="0.3"
              />
              <path d="M0,21 Q30,17 60,11 T100,7" fill="none" stroke="#3b82f6" strokeWidth="2" />
            </svg>
          </div>
        </Card>
      </div>

      {/* ── 4 Action Cards Row (Matches UI/NGO Dashboard.png) ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link
          to="/ngo/create-event"
          className="p-5 rounded-2xl bg-white border border-surface-200 hover:border-brand-300 hover:shadow-md transition-all flex flex-col items-center justify-center gap-3 text-center"
        >
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Plus className="w-6 h-6" />
          </div>
          <span className="text-xs sm:text-sm font-bold text-surface-800">Post New Event</span>
        </Link>

        <Link
          to="/ngo/attendance"
          className="p-5 rounded-2xl bg-white border border-surface-200 hover:border-brand-300 hover:shadow-md transition-all flex flex-col items-center justify-center gap-3 text-center"
        >
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <QrCode className="w-6 h-6" />
          </div>
          <span className="text-xs sm:text-sm font-bold text-surface-800">View Attendance</span>
        </Link>

        <Link
          to="/ngo/roster"
          className="p-5 rounded-2xl bg-white border border-surface-200 hover:border-brand-300 hover:shadow-md transition-all flex flex-col items-center justify-center gap-3 text-center"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <span className="text-xs sm:text-sm font-bold text-surface-800">Export Roster</span>
        </Link>

        <Link
          to="/ngo/broadcasts"
          className="p-5 rounded-2xl bg-white border border-surface-200 hover:border-brand-300 hover:shadow-md transition-all flex flex-col items-center justify-center gap-3 text-center"
        >
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Megaphone className="w-6 h-6" />
          </div>
          <span className="text-xs sm:text-sm font-bold text-surface-800">Send Broadcast</span>
        </Link>
      </div>

      {/* ── Main Layout: Activity & Upcoming Events vs Notifications & Insights ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Activity Feed & Upcoming Drives */}
        <div className="lg:col-span-2 space-y-6">
          {/* Recent Activity List (Matches UI/NGO Dashboard.png) */}
          <Card className="p-6 bg-white border border-surface-200 rounded-2xl shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-surface-900">Recent Activity</h3>
              <Link to="/ngo/events" className="text-xs font-semibold text-brand-600 hover:underline">
                View All
              </Link>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-3.5 pb-4 border-b border-surface-100">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-surface-800">
                    <strong>New Volunteer Registered:</strong> Liam Harrison joined "Community Garden Restoration".
                  </p>
                  <p className="text-[11px] text-surface-400 mt-0.5">2 minutes ago</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 pb-4 border-b border-surface-100">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-surface-800">
                    <strong>Attendance Verified:</strong> 42 volunteers confirmed for "Downtown Soup Kitchen".
                  </p>
                  <p className="text-[11px] text-surface-400 mt-0.5">45 minutes ago</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-surface-800">
                    <strong>Feedback Received:</strong> 5-star rating from Chloe Miller for "Tree Planting Initiative".
                  </p>
                  <p className="text-[11px] text-surface-400 mt-0.5">2 hours ago</p>
                </div>
              </div>
            </div>
          </Card>

          {/* Upcoming Events Carousel Row (Matches UI/NGO Dashboard.png) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-surface-900">Upcoming Events</h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  className="p-1.5 rounded-lg border border-surface-200 hover:bg-surface-50 text-surface-600"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  className="p-1.5 rounded-lg border border-surface-200 hover:bg-surface-50 text-surface-600"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Event 1 */}
              <Card className="p-4 rounded-2xl border border-surface-200 overflow-hidden shadow-sm">
                <div className="relative h-32 rounded-xl bg-emerald-100 flex items-center justify-center mb-3">
                  <span className="text-5xl">🌳</span>
                  <div className="absolute top-2 left-2 px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-surface-900 text-white">
                    OCT 24
                  </div>
                </div>
                <h4 className="font-bold text-sm text-surface-900">Urban Forest Revitalization</h4>
                <p className="text-xs text-surface-500 flex items-center gap-1 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-surface-400" />
                  <span>Central Park West, NY</span>
                </p>
                <div className="pt-3 border-t border-surface-100 mt-3 flex items-center justify-between">
                  <div className="flex items-center -space-x-1.5">
                    <div className="w-6 h-6 rounded-full bg-blue-500 text-white text-[9px] flex items-center justify-center font-bold border border-white">
                      A
                    </div>
                    <div className="w-6 h-6 rounded-full bg-indigo-500 text-white text-[9px] flex items-center justify-center font-bold border border-white">
                      B
                    </div>
                    <span className="text-[10px] font-semibold text-surface-500 pl-2">+28</span>
                  </div>
                  <span className="text-xs font-bold text-brand-600">32/50 Joined</span>
                </div>
              </Card>

              {/* Event 2 */}
              <Card className="p-4 rounded-2xl border border-surface-200 overflow-hidden shadow-sm">
                <div className="relative h-32 rounded-xl bg-amber-100 flex items-center justify-center mb-3">
                  <span className="text-5xl">🍲</span>
                  <div className="absolute top-2 left-2 px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-surface-900 text-white">
                    OCT 28
                  </div>
                </div>
                <h4 className="font-bold text-sm text-surface-900">Night Shelter Support</h4>
                <p className="text-xs text-surface-500 flex items-center gap-1 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-surface-400" />
                  <span>Community Center, Bronx</span>
                </p>
                <div className="pt-3 border-t border-surface-100 mt-3 flex items-center justify-between">
                  <div className="flex items-center -space-x-1.5">
                    <div className="w-6 h-6 rounded-full bg-emerald-500 text-white text-[9px] flex items-center justify-center font-bold border border-white">
                      J
                    </div>
                    <div className="w-6 h-6 rounded-full bg-amber-500 text-white text-[9px] flex items-center justify-center font-bold border border-white">
                      K
                    </div>
                    <span className="text-[10px] font-semibold text-surface-500 pl-2">+12</span>
                  </div>
                  <span className="text-xs font-bold text-brand-600">14/20 Joined</span>
                </div>
              </Card>
            </div>
          </div>
        </div>

        {/* Right 1 Column: Notifications & Quick Insights (Matches UI/NGO Dashboard.png) */}
        <div className="space-y-6">
          {/* Notifications Card */}
          <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-sm space-y-4">
            <h3 className="font-extrabold text-sm text-surface-900">Notifications</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-surface-800">
                    New broadcast message seen by 80%
                  </p>
                  <p className="text-[10px] text-surface-400">10m ago</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-surface-800">
                    Volunteer background check pending
                  </p>
                  <p className="text-[10px] text-surface-400">2h ago</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-surface-300 mt-1.5 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-surface-800">
                    Monthly impact report ready
                  </p>
                  <p className="text-[10px] text-surface-400">1d ago</p>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="w-full py-2 rounded-xl border border-surface-200 text-xs font-bold text-surface-700 hover:bg-surface-50 transition-colors"
            >
              Mark all as read
            </button>
          </Card>

          {/* Quick Insights Card */}
          <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-sm space-y-4">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-brand-600" />
              <h3 className="font-extrabold text-sm text-surface-900">Quick Insights</h3>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-xs space-y-1">
                <p className="font-bold text-blue-900">Engagement Spike</p>
                <p className="text-blue-700 text-[11px] leading-relaxed">
                  Attendance increased by <strong className="text-blue-950">12%</strong> this month compared to September.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 text-xs space-y-1">
                <p className="font-bold text-indigo-900">Peak Participation</p>
                <p className="text-indigo-700 text-[11px] leading-relaxed">
                  Saturdays at 10:00 AM show the highest volunteer sign-up rate.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-100 text-xs space-y-1">
                <p className="font-bold text-amber-900">Skill Gaps</p>
                <p className="text-amber-700 text-[11px] leading-relaxed">
                  Consider posting events requiring "First Aid" certification to utilize idle resources.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
