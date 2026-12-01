import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ngoApi } from '../../api/ngo';
import { eventsApi } from '../../api/events';
import { useLiveAttendance } from '../../hooks/useLiveAttendance';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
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
  Radio,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import {
  reduceLiveAttendanceDelta,
  formatLiveDashboardActivity,
} from '../../utils/liveAttendanceSocket';

const DEMO_RECENT_ACTIVITY = [
  {
    id: 'demo-act-1',
    title: 'New Volunteer Registered',
    detail: 'Liam Harrison joined "Community Garden Restoration".',
    category: 'check-in',
    timeLabel: '2 minutes ago',
  },
  {
    id: 'demo-act-2',
    title: 'Attendance Verified',
    detail: '42 volunteers confirmed for "Downtown Soup Kitchen".',
    category: 'check-in',
    timeLabel: '45 minutes ago',
  },
  {
    id: 'demo-act-3',
    title: 'Feedback Received',
    detail: '5-star rating received for "Tree Planting Initiative".',
    category: 'manual',
    timeLabel: '2 hours ago',
  },
];

const DEMO_UPCOMING_EVENTS = [
  {
    _id: 'demo-evt-10',
    title: 'Urban Forest Revitalization',
    startDate: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString(),
    location: { address: 'Central Park West', city: 'Islamabad' },
    currentVolunteers: 32,
    maxVolunteers: 50,
    emoji: '🌳',
    accentBg: 'bg-emerald-100',
  },
  {
    _id: 'demo-evt-09',
    title: 'Night Shelter Support',
    startDate: new Date(Date.now() + 4 * 24 * 3600 * 1000).toISOString(),
    location: { address: 'Community Center', city: 'Lahore' },
    currentVolunteers: 14,
    maxVolunteers: 20,
    emoji: '🍲',
    accentBg: 'bg-amber-100',
  },
];

export const NgoDashboardPage = () => {
  const { profile } = useAuth();

  // Live NGO Stats & Event List
  const [events, setEvents] = useState([]);
  const [usingDemoData, setUsingDemoData] = useState(true);
  const [liveCounters, setLiveCounters] = useState({
    eventsPosted: 52,
    upcomingCount: 12,
    acceptedVolunteers: 1248,
    attendedTotal: 1248,
    presentNow: 42,
    checkedOutTotal: 0,
    hoursDelivered: 18540,
    perEventCounts: {},
  });
  const [activityFeed, setActivityFeed] = useState(DEMO_RECENT_ACTIVITY);
  const [unreadNotifications, setUnreadNotifications] = useState(2);

  // Fetch initial dashboard stats & events from backend
  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      try {
        const [statsRes, eventsRes] = await Promise.all([
          ngoApi.getDashboardStats().catch(() => null),
          eventsApi.getEvents({ limit: 20 }).catch(() => null),
        ]);

        if (!active) return;

        const fetchedEvents = eventsRes?.data?.events || [];
        if (fetchedEvents.length > 0) {
          setEvents(fetchedEvents);
          setUsingDemoData(false);
        }

        if (statsRes?.success && statsRes.data) {
          const d = statsRes.data;
          setLiveCounters((prev) => ({
            ...prev,
            eventsPosted: d.events?.total ?? prev.eventsPosted,
            upcomingCount: d.events?.published ?? prev.upcomingCount,
            acceptedVolunteers: d.volunteers?.accepted ?? prev.acceptedVolunteers,
            attendedTotal:
              (d.volunteers?.attended ?? 0) > 0
                ? d.volunteers.attended
                : d.volunteers?.accepted ?? fetchedEvents.reduce((acc, e) => acc + (e.currentVolunteers || 0), 0),
            hoursDelivered:
              (d.hours?.totalDelivered ?? 0) > 0
                ? d.hours.totalDelivered
                : fetchedEvents.reduce((acc, e) => acc + (e.hoursAwarded || 0), 0),
          }));
        }
      } catch {
        // Retain graceful demo defaults if backend offline
      }
    };

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const eventTitleMap = useMemo(() => {
    const map = {};
    for (const ev of events) {
      map[ev._id] = ev.title;
    }
    return map;
  }, [events]);

  // Real-time Socket.io handler (< 1.5s latency without reload)
  const handleAttendanceSocketUpdate = useCallback(
    (payload) => {
      setLiveCounters((prev) => reduceLiveAttendanceDelta(prev, payload));

      const activityEntry = formatLiveDashboardActivity(payload, eventTitleMap);
      setActivityFeed((prev) => [activityEntry, ...prev].slice(0, 12));

      // Authoritative reconciliation in background
      ngoApi
        .getDashboardStats()
        .then((res) => {
          if (res?.success && res.data) {
            const d = res.data;
            setLiveCounters((prev) => ({
              ...prev,
              eventsPosted: d.events?.total ?? prev.eventsPosted,
              upcomingCount: d.events?.published ?? prev.upcomingCount,
              acceptedVolunteers: d.volunteers?.accepted ?? prev.acceptedVolunteers,
              attendedTotal:
                (d.volunteers?.attended ?? 0) > 0
                  ? d.volunteers.attended
                  : prev.attendedTotal,
              hoursDelivered:
                (d.hours?.totalDelivered ?? 0) > 0
                  ? d.hours.totalDelivered
                  : prev.hoursDelivered,
            }));
          }
        })
        .catch(() => {});
    },
    [eventTitleMap]
  );

  // Subscribe across all NGO event rooms cleanly via shared hook
  const { isConnected, lastLatencyMs, pulseActive } = useLiveAttendance({
    eventIds: events,
    enabled: true,
    onAttendanceUpdate: handleAttendanceSocketUpdate,
  });

  const verificationStatus = profile?.verificationStatus || 'Approved';
  const displayedEvents = events.length > 0 ? events.slice(0, 2) : DEMO_UPCOMING_EVENTS;

  return (
    <div className="space-y-6">
      {/* ── Top Header with Live Socket Badge & "+ Post New Event" Button (Matches UI/NGO Dashboard.png) ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight">
              Welcome Back 👋
            </h1>
            <Badge
              variant={isConnected ? 'success' : 'neutral'}
              size="sm"
              dot
            >
              <Radio className="w-3 h-3" />
              <span>
                {isConnected
                  ? lastLatencyMs !== null
                    ? `Live Sync (${lastLatencyMs}ms)`
                    : 'Socket.io Live'
                  : usingDemoData
                  ? 'Demo Preview'
                  : 'Syncing...'}
              </span>
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-surface-500 mt-1">
            Manage your volunteers, live check-ins, events, and community impact from one place.
          </p>
        </div>

        <Link
          to="/ngo/create-event"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white font-bold text-sm shadow-md transition-all shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Post New Event</span>
        </Link>
      </div>

      {/* ── Verified NGO Banner (Matches UI/NGO Dashboard.png) ── */}
      {verificationStatus === 'Approved' ? (
        <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/90 border border-emerald-200/80 flex items-center gap-3.5 text-emerald-900 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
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
      ) : (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-4 text-amber-900">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" />
            <div>
              <h4 className="font-extrabold text-xs sm:text-sm">
                Verification Status: {verificationStatus}
              </h4>
              <p className="text-xs text-amber-700 mt-0.5">
                Complete accreditation upload under Settings to publish events and scan QR attendance.
              </p>
            </div>
          </div>
          <Link to="/ngo/settings" className="btn-secondary text-xs shrink-0">
            Upload Docs
          </Link>
        </div>
      )}

      {/* ── 4 KPI Cards with Real-Time Socket Counter Highlight (Matches UI/NGO Dashboard.png) ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Live Attendees / Active Volunteers (Updates in < 1.5s on Socket attendance:update) */}
        <Card
          className={cn(
            'p-5 flex flex-col justify-between bg-white border rounded-2xl shadow-sm transition-all duration-300',
            pulseActive
              ? 'border-emerald-400 ring-2 ring-emerald-400/50 bg-emerald-50/30'
              : 'border-surface-200'
          )}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <span
              className={cn(
                'text-[11px] font-bold flex items-center gap-1 px-2 py-0.5 rounded-full transition-colors',
                pulseActive
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'text-emerald-600'
              )}
            >
              {pulseActive ? '● Live Update!' : '↗ +5%'}
            </span>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-surface-400">
              {usingDemoData ? 'ACTIVE VOLUNTEERS' : 'LIVE ATTENDEES'}
            </p>
            <p
              data-testid="live-attendee-counter"
              className="text-2xl sm:text-3xl font-black text-surface-900 mt-0.5 tabular-nums"
            >
              {liveCounters.attendedTotal.toLocaleString()}
            </p>
          </div>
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
            <p className="text-2xl sm:text-3xl font-black text-surface-900 mt-0.5 tabular-nums">
              {liveCounters.eventsPosted}
            </p>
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
            <p className="text-2xl sm:text-3xl font-black text-surface-900 mt-0.5 tabular-nums">
              {liveCounters.hoursDelivered.toLocaleString()}{' '}
              <span className="text-sm font-normal text-surface-500">Hrs</span>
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

        {/* Card 4: Upcoming / Published Events */}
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
            <p className="text-2xl sm:text-3xl font-black text-surface-900 mt-0.5 tabular-nums">
              {liveCounters.upcomingCount}
            </p>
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

      {/* ── Main Layout: Live Recent Activity & Upcoming Events vs Notifications & Insights ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Activity Feed & Upcoming Drives */}
        <div className="lg:col-span-2 space-y-6">
          {/* Live Recent Activity Feed (Updates via Socket.io attendance:update) */}
          <Card className="p-6 bg-white border border-surface-200 rounded-2xl shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base text-surface-900">Recent Activity</h3>
                {isConnected && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Real-Time
                  </span>
                )}
              </div>
              <Link to="/ngo/events" className="text-xs font-semibold text-brand-600 hover:underline">
                View All
              </Link>
            </div>

            <div className="space-y-4">
              {activityFeed.slice(0, 5).map((item, idx) => (
                <div
                  key={item.id}
                  className={cn(
                    'flex items-start gap-3.5',
                    idx < Math.min(activityFeed.length, 5) - 1 && 'pb-4 border-b border-surface-100'
                  )}
                >
                  <div
                    className={cn(
                      'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
                      item.category === 'check-out'
                        ? 'bg-emerald-50 text-emerald-600'
                        : item.category === 'manual'
                        ? 'bg-amber-50 text-amber-600'
                        : 'bg-blue-50 text-blue-600'
                    )}
                  >
                    {item.category === 'check-out' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : item.category === 'manual' ? (
                      <Sparkles className="w-4 h-4" />
                    ) : (
                      <Users className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-surface-800">
                      <strong>{item.title}:</strong> {item.detail}
                    </p>
                    <p className="text-[11px] text-surface-400 mt-0.5">{item.timeLabel}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Upcoming Events Carousel Row (with live per-event Socket counters!) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-surface-900">Upcoming Events</h3>
              <div className="flex items-center gap-1.5">
                <Link
                  to="/ngo/events"
                  className="p-1.5 rounded-lg border border-surface-200 hover:bg-surface-50 text-surface-600"
                  aria-label="Previous events"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Link>
                <Link
                  to="/ngo/events"
                  className="p-1.5 rounded-lg border border-surface-200 hover:bg-surface-50 text-surface-600"
                  aria-label="Next events"
                >
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {displayedEvents.map((ev, i) => {
                const liveEvt = liveCounters.perEventCounts[ev._id];
                const joined = ev.currentVolunteers || 0;
                const max = ev.maxVolunteers || 50;

                return (
                  <Card
                    key={ev._id}
                    className="p-4 rounded-2xl border border-surface-200 overflow-hidden shadow-sm"
                  >
                    <div
                      className={cn(
                        'relative h-32 rounded-xl flex items-center justify-center mb-3',
                        ev.accentBg || (i % 2 === 0 ? 'bg-emerald-100' : 'bg-amber-100')
                      )}
                    >
                      <span className="text-5xl">{ev.emoji || (i % 2 === 0 ? '🌳' : '🩺')}</span>
                      <div className="absolute top-2 left-2 px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-surface-900 text-white">
                        {new Date(ev.startDate).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </div>
                      {liveEvt && liveEvt.totalAttended > 0 && (
                        <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold shadow-xs">
                          ● {liveEvt.totalAttended} Live Present
                        </div>
                      )}
                    </div>
                    <Link
                      to={`/ngo/attendance?eventId=${ev._id}`}
                      className="font-bold text-sm text-surface-900 hover:text-brand-600 line-clamp-1 block"
                    >
                      {ev.title}
                    </Link>
                    <p className="text-xs text-surface-500 flex items-center gap-1 mt-1 truncate">
                      <MapPin className="w-3.5 h-3.5 text-surface-400 shrink-0" />
                      <span className="truncate">
                        {ev.location?.address || 'Venue'}, {ev.location?.city || 'Pakistan'}
                      </span>
                    </p>
                    <div className="pt-3 border-t border-surface-100 mt-3 flex items-center justify-between">
                      <div className="flex items-center -space-x-1.5">
                        <div className="w-6 h-6 rounded-full bg-blue-500 text-white text-[9px] flex items-center justify-center font-bold border border-white">
                          A
                        </div>
                        <div className="w-6 h-6 rounded-full bg-indigo-500 text-white text-[9px] flex items-center justify-center font-bold border border-white">
                          B
                        </div>
                        <span className="text-[10px] font-semibold text-surface-500 pl-2">
                          +{Math.max(0, joined)}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-brand-600">
                        {joined}/{max} Joined
                      </span>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 1 Column: Notifications & Quick Insights (Matches UI/NGO Dashboard.png) */}
        <div className="space-y-6">
          <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-sm space-y-4">
            <h3 className="font-extrabold text-sm text-surface-900">Notifications</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-2.5">
                <span
                  className={cn(
                    'w-2 h-2 rounded-full mt-1.5 shrink-0',
                    unreadNotifications > 0 ? 'bg-blue-600' : 'bg-surface-300'
                  )}
                />
                <div>
                  <p className="text-xs font-bold text-surface-800">
                    New broadcast message seen by 80%
                  </p>
                  <p className="text-[10px] text-surface-400">10m ago</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span
                  className={cn(
                    'w-2 h-2 rounded-full mt-1.5 shrink-0',
                    unreadNotifications > 1 ? 'bg-blue-600' : 'bg-surface-300'
                  )}
                />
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
              onClick={() => setUnreadNotifications(0)}
              className="w-full py-2 rounded-xl border border-surface-200 text-xs font-bold text-surface-700 hover:bg-surface-50 transition-colors"
            >
              {unreadNotifications === 0 ? 'All caught up ✓' : 'Mark all as read'}
            </button>
          </Card>

          <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-sm space-y-4">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-brand-600" />
              <h3 className="font-extrabold text-sm text-surface-900">Quick Insights</h3>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-xs space-y-1">
                <p className="font-bold text-blue-900">Engagement Spike</p>
                <p className="text-blue-700 text-[11px] leading-relaxed">
                  Attendance increased by <strong className="text-blue-950">12%</strong> this month compared to last period.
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
                  Consider posting events requiring &quot;First Aid&quot; certification to utilize idle resources.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default NgoDashboardPage;
