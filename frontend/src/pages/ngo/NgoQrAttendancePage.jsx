import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { eventsApi } from '../../api/events';
import { attendanceApi } from '../../api/attendance';
import { rsvpApi } from '../../api/rsvp';
import { useLiveAttendance } from '../../hooks/useLiveAttendance';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import {
  QrCode,
  RefreshCw,
  Download,
  Maximize2,
  Minimize2,
  BarChart3,
  ChevronDown,
  MapPin,
  Calendar,
  Radio,
  Search,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  X,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  Users,
  UserCheck,
  Mail,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { DEMO_NGO_MANAGED_EVENTS } from '../../utils/rsvpManagement';
import ManualAttendanceOverrideModal from '../../components/ngo/ManualAttendanceOverrideModal';
import {
  OVERRIDE_ACTIONS,
  ATTENDEE_STATUSES,
  normalizeAttendeeRecord,
  filterAttendeesByQuery,
  applyManualOverrideMetricsDelta,
} from '../../utils/manualOverride';
import {
  TOTP_PERIOD_SECONDS,
  DEMO_QR_RECENT_ACTIVITY,
  DEMO_ROSTER_OVERRIDES,
  computeTotpRemainingSeconds,
  getTotpStepIndex,
  computeCountdownRingGeometry,
  formatTotpCodeDisplay,
  generateDemoTotpToken,
  computeLiveAttendanceMetrics,
  mergeLiveActivityEvent,
} from '../../utils/qrAttendance';

export const NgoQrAttendancePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryEventId = searchParams.get('eventId');

  // Event List & Active Event
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(queryEventId || '');
  const [usingDemoData, setUsingDemoData] = useState(false);

  // QR Presentation State
  const [mode, setMode] = useState('check-in'); // 'check-in' | 'check-out'
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [totpToken, setTotpToken] = useState('492817');
  const [showTokenCode, setShowTokenCode] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(() => computeTotpRemainingSeconds());
  const [refreshingQr, setRefreshingQr] = useState(false);
  const [qrError, setQrError] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Live Socket & Attendance Metrics State
  const [liveStats, setLiveStats] = useState({
    totalCheckedIn: 42,
    currentlyPresent: 24,
    checkedOut: 18,
    manualOverrides: 2,
  });
  const [recentActivity, setRecentActivity] = useState(DEMO_QR_RECENT_ACTIVITY);

  // Manual Override Quick List & Modal State
  const [overrideRoster, setOverrideRoster] = useState(() =>
    DEMO_ROSTER_OVERRIDES.map(normalizeAttendeeRecord)
  );
  const [rosterSearch, setRosterSearch] = useState('');
  const [rosterRefreshing, setRosterRefreshing] = useState(false);
  const [overrideModalState, setOverrideModalState] = useState({
    open: false,
    initialSelectedId: null,
    key: 0,
  });
  const [toast, setToast] = useState(null);

  const projectorContainerRef = useRef(null);
  const lastFetchedStepRef = useRef(-1);
  const fetchingQrRef = useRef(false);

  // ── 1. Load Active Events for Selector ─────────────────────────────────────
  useEffect(() => {
    let active = true;

    const loadEvents = async () => {
      try {
        const res = await eventsApi.getEvents({ limit: 50 });
        const list = res?.data?.events || [];
        if (active && res?.success && list.length > 0) {
          setEvents(list);
          setUsingDemoData(false);
          const pickId =
            queryEventId && list.some((e) => e._id === queryEventId)
              ? queryEventId
              : list[0]._id;
          setSelectedEventId(pickId);
          return;
        }
      } catch {
        // Fallback to seeded demo event
      }

      if (active) {
        setEvents(DEMO_NGO_MANAGED_EVENTS);
        setUsingDemoData(true);
        const pickId =
          queryEventId && DEMO_NGO_MANAGED_EVENTS.some((e) => e._id === queryEventId)
            ? queryEventId
            : DEMO_NGO_MANAGED_EVENTS[0]._id;
        setSelectedEventId(pickId);
      }
    };

    loadEvents();
    return () => {
      active = false;
    };
  }, [queryEventId]);

  const activeEvent = useMemo(
    () =>
      events.find((ev) => ev._id === selectedEventId) ||
      events[0] ||
      DEMO_NGO_MANAGED_EVENTS[0],
    [events, selectedEventId]
  );

  // ── 2. QR Refresh Function (Fetches Live TOTP QR or Generates Demo Matrix) ─
  const fetchOrRotateQr = useCallback(
    async (targetId, force = false) => {
      if (!targetId || fetchingQrRef.current) return;

      const currentStep = getTotpStepIndex(Date.now(), TOTP_PERIOD_SECONDS);
      if (!force && lastFetchedStepRef.current === currentStep) return;

      fetchingQrRef.current = true;
      setRefreshingQr(true);

      try {
        if (!usingDemoData && !String(targetId).startsWith('demo-')) {
          try {
            const res = await attendanceApi.generateQr(targetId);
            if (res?.success && res.data?.qrCode) {
              lastFetchedStepRef.current = currentStep;
              setQrDataUrl(res.data.qrCode);
              setTotpToken(res.data.token || '');
              if (typeof res.data.expiresInSeconds === 'number') {
                setSecondsLeft(Math.max(1, res.data.expiresInSeconds));
              }
              setQrError(null);
              return;
            }
          } catch (err) {
            if (err?.statusCode === 429) {
              setQrError('Rate limit reached. Paused auto-refresh briefly.');
              return;
            }
            // Fall through silently to client QR generation in offline sessions
          }
        }

        const demoCode = generateDemoTotpToken(targetId, Date.now());
        const generatedDataUrl = await QRCode.toDataURL(demoCode, {
          width: 300,
          margin: 2,
          color: { dark: '#0F172A', light: '#FFFFFF' },
        });
        lastFetchedStepRef.current = currentStep;
        setQrDataUrl(generatedDataUrl);
        setTotpToken(demoCode);
        setQrError(null);
      } catch {
        // Fallback safely
      } finally {
        fetchingQrRef.current = false;
        setRefreshingQr(false);
      }
    },
    [usingDemoData]
  );

  // Trigger initial QR load when activeEvent changes
  useEffect(() => {
    if (!selectedEventId) return;
    lastFetchedStepRef.current = -1;
    const timer = setTimeout(() => {
      fetchOrRotateQr(selectedEventId, true);
    }, 0);
    return () => clearTimeout(timer);
  }, [selectedEventId, fetchOrRotateQr]);

  // ── 3. 30-Second Synchronized Countdown & Auto-Refresh Interval ────────────
  useEffect(() => {
    if (!selectedEventId) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const remaining = computeTotpRemainingSeconds(now, TOTP_PERIOD_SECONDS);
      const stepIdx = getTotpStepIndex(now, TOTP_PERIOD_SECONDS);

      setSecondsLeft(remaining);

      if (stepIdx !== lastFetchedStepRef.current) {
        fetchOrRotateQr(selectedEventId, false);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [selectedEventId, fetchOrRotateQr]);

  // ── 4. Fetch Live Attendance Count + Accepted Roster + Subscribe Socket Hook ─
  useEffect(() => {
    if (!selectedEventId) return;
    let active = true;

    const loadLiveSummaryAndRoster = async () => {
      if (usingDemoData || String(selectedEventId).startsWith('demo-')) return;

      try {
        const liveRes = await attendanceApi.getLiveCount(selectedEventId);
        if (active && liveRes?.success && liveRes.data) {
          setLiveStats(liveRes.data);
        }
      } catch {
        // Keep defaults if offline
      }

      try {
        const rosterRes = await rsvpApi.getApplicants(selectedEventId, { status: 'Accepted' });
        if (active && rosterRes?.success && Array.isArray(rosterRes.data)) {
          setOverrideRoster(rosterRes.data.map(normalizeAttendeeRecord));
        }
      } catch {
        // Retain fallback quick roster if offline
      }
    };

    loadLiveSummaryAndRoster();
    return () => {
      active = false;
    };
  }, [selectedEventId, usingDemoData]);

  const handleRefreshRoster = useCallback(async () => {
    if (!selectedEventId || usingDemoData || String(selectedEventId).startsWith('demo-')) {
      return;
    }
    setRosterRefreshing(true);
    try {
      const rosterRes = await rsvpApi.getApplicants(selectedEventId, { status: 'Accepted' });
      if (rosterRes?.success && Array.isArray(rosterRes.data)) {
        setOverrideRoster(rosterRes.data.map(normalizeAttendeeRecord));
      }
    } catch {
      setToast({
        type: 'error',
        message: 'Could not refresh accepted volunteer roster.',
      });
    } finally {
      setRosterRefreshing(false);
    }
  }, [selectedEventId, usingDemoData]);

  const handleQrLiveUpdate = useCallback(
    (payload) => {
      if (String(payload?.eventId) !== String(selectedEventId)) return;

      setRecentActivity((prev) => mergeLiveActivityEvent(prev, payload));

      if (payload?.studentId) {
        const act = String(payload.action || '').toLowerCase();
        const nextStatus =
          act.includes('out') || act.includes('complete')
            ? ATTENDEE_STATUSES.COMPLETED
            : ATTENDEE_STATUSES.PRESENT;
        setOverrideRoster((prev) =>
          prev.map((item) =>
            String(item.studentId || item._id) === String(payload.studentId)
              ? {
                  ...item,
                  status: nextStatus,
                  method: act.includes('manual') ? 'manual_override' : item.method || 'qr_totp',
                }
              : item
          )
        );
      }

      attendanceApi
        .getLiveCount(selectedEventId)
        .then((res) => {
          if (res?.success && res.data) {
            setLiveStats(res.data);
          }
        })
        .catch(() => {
          setLiveStats((prev) => ({
            ...prev,
            totalCheckedIn: payload.liveCount ?? prev.totalCheckedIn + 1,
          }));
        });
    },
    [selectedEventId]
  );

  const { isConnected: socketConnected } = useLiveAttendance({
    eventIds: selectedEventId ? [selectedEventId] : [],
    enabled: Boolean(selectedEventId),
    onAttendanceUpdate: handleQrLiveUpdate,
  });

  // Listen to native fullscreen exit events
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && projectorContainerRef.current?.requestFullscreen) {
        await projectorContainerRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      } else {
        setIsFullscreen((v) => !v);
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  };

  const openOverrideModal = (volunteer = null) => {
    setOverrideModalState((prev) => ({
      open: true,
      initialSelectedId: volunteer ? volunteer.studentId || volunteer._id : null,
      key: prev.key + 1,
    }));
  };

  const closeOverrideModal = () => {
    setOverrideModalState((prev) => ({ ...prev, open: false }));
  };

  // Audit-logged Manual Override handler used by ManualAttendanceOverrideModal
  const handleApplyManualOverride = async (payload, volunteer) => {
    if (!usingDemoData && !String(selectedEventId).startsWith('demo-')) {
      await attendanceApi.manualOverride(selectedEventId, payload);
    }

    const nextStatus =
      payload.action === OVERRIDE_ACTIONS.CHECK_IN
        ? ATTENDEE_STATUSES.PRESENT
        : ATTENDEE_STATUSES.COMPLETED;

    const existing = overrideRoster.find(
      (item) => String(item.studentId || item._id) === String(payload.studentId)
    );
    const prevStatus = existing?.status || ATTENDEE_STATUSES.PENDING;
    const wasManual = existing?.method === 'manual_override';

    setOverrideRoster((prev) =>
      prev.map((v) =>
        String(v.studentId || v._id) === String(payload.studentId)
          ? {
              ...v,
              status: nextStatus,
              method: 'manual_override',
              verifiedHours: payload.verifiedHours ?? v.verifiedHours,
            }
          : v
      )
    );

    setLiveStats((prev) =>
      applyManualOverrideMetricsDelta(prev, prevStatus, payload.action, wasManual)
    );

    const displayName = volunteer?.name || existing?.name || 'Approved Volunteer';
    setRecentActivity((prev) =>
      mergeLiveActivityEvent(prev, {
        studentId: payload.studentId,
        studentName: displayName,
        action: `manual-override-${payload.action}`,
      })
    );

    setToast({
      type: 'success',
      message: `${displayName} marked ${
        nextStatus === ATTENDEE_STATUSES.PRESENT ? 'Present' : 'Completed'
      } (Audit logged as manual_override).`,
    });
  };

  // Export live session snapshot CSV
  const handleExportSessionCsv = () => {
    const headers = ['Volunteer', 'Method', 'Action', 'Time'];
    const rows = recentActivity.map((item) =>
      [item.name, item.method.toUpperCase(), item.label, item.time]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Attendance-Session-${selectedEventId || 'event'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const ringGeometry = useMemo(
    () => computeCountdownRingGeometry(secondsLeft, TOTP_PERIOD_SECONDS, 20),
    [secondsLeft]
  );

  const metrics = useMemo(
    () =>
      computeLiveAttendanceMetrics({
        totalCheckedIn: liveStats.totalCheckedIn,
        currentlyPresent: liveStats.currentlyPresent,
        checkedOut: liveStats.checkedOut,
        registeredCount: activeEvent?.maxVolunteers || 50,
      }),
    [liveStats, activeEvent]
  );

  const filteredRoster = useMemo(
    () => filterAttendeesByQuery(overrideRoster, rosterSearch),
    [overrideRoster, rosterSearch]
  );

  const formattedCode = formatTotpCodeDisplay(totpToken);
  const isExpiringSoon = secondsLeft <= 5;

  return (
    <div
      ref={projectorContainerRef}
      className={cn(
        'space-y-6 pb-8',
        isFullscreen && 'bg-surface-50 p-6 sm:p-10 min-h-screen overflow-y-auto'
      )}
    >
      {/* ── Header Row & Projector Controls (Matches UI/Html -> Body.png) ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight">
              QR Attendance Management
            </h1>
            <p className="text-xs text-surface-500 mt-0.5">
              30-second rotating TOTP check-in station with 300m GPS geofence validation.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={refreshingQr}
            onClick={() => fetchOrRotateQr(selectedEventId, true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-surface-200 hover:bg-surface-50 text-xs font-bold text-surface-700 shadow-2xs transition-colors"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', refreshingQr && 'animate-spin text-brand-600')} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportSessionCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-surface-200 hover:bg-surface-50 text-xs font-bold text-surface-700 shadow-2xs transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>

          <button
            type="button"
            onClick={() => openOverrideModal(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-surface-200 hover:bg-surface-50 text-xs font-bold text-surface-700 shadow-2xs transition-colors"
          >
            <UserCheck className="w-3.5 h-3.5 text-brand-600" />
            <span>Manual Override</span>
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm transition-colors"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Exit Fullscreen</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Fullscreen</span>
              </>
            )}
          </button>

          <Link
            to="/ngo/analytics"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-colors"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Attendance Analytics</span>
          </Link>
        </div>
      </div>

      {/* Feedback Toast */}
      {toast && (
        <div
          className={cn(
            'px-4 py-3 rounded-xl border flex items-center justify-between text-xs sm:text-sm',
            toast.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          )}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span className="font-semibold">{toast.message}</span>
          </div>
          <button type="button" onClick={() => setToast(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Main 2-Column Dashboard Grid (Matches UI/Html -> Body.png) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ============================================================= */}
        {/* LEFT / CENTER COLUMN (8/12): Active Event, QR Display & Override */}
        {/* ============================================================= */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: Active Event Summary + Selector */}
          <Card className="p-5 shadow-card space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-extrabold text-surface-900">Active Event</h2>

              <div className="relative w-full sm:w-auto sm:min-w-[240px]">
                <select
                  aria-label="Select event for QR attendance"
                  value={selectedEventId}
                  onChange={(e) => {
                    setSelectedEventId(e.target.value);
                    setSearchParams({ eventId: e.target.value });
                  }}
                  className="w-full appearance-none text-xs font-bold bg-white border border-surface-200 rounded-xl pl-3.5 pr-8 py-2 text-surface-800 shadow-2xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  {events.map((ev) => (
                    <option key={ev._id} value={ev._id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-surface-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3 rounded-2xl bg-surface-50 border border-surface-200/70">
              {/* Thumbnail */}
              <div className="w-full sm:w-44 h-24 rounded-xl bg-gradient-to-br from-slate-800 via-brand-900 to-indigo-800 p-3 flex flex-col justify-between text-white shrink-0">
                <span className="self-end px-2 py-0.5 rounded-full bg-white/25 backdrop-blur-xs text-[10px] font-bold">
                  Ongoing
                </span>
                <div className="flex items-center gap-1.5 text-xs font-bold text-brand-100">
                  <Users className="w-3.5 h-3.5" />
                  <span>QR Active</span>
                </div>
              </div>

              <div className="flex-1 space-y-1.5 min-w-0 w-full">
                <h3 className="text-base font-extrabold text-surface-900 truncate">
                  {activeEvent?.title || 'Community Coding Bootcamp'}
                </h3>
                <p className="text-xs text-surface-500 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-surface-400 shrink-0" />
                  <span className="truncate">
                    {activeEvent?.location?.address || 'Tech Hub'},{' '}
                    {activeEvent?.location?.city || 'Islamabad'}
                  </span>
                </p>
                <p className="text-xs text-surface-500 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-surface-400 shrink-0" />
                  <span>
                    {activeEvent?.startDate
                      ? new Date(activeEvent.startDate).toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'Today, 09:00 AM - 05:00 PM'}
                  </span>
                </p>

                <div className="flex items-center gap-3 pt-1">
                  <div className="flex-1 h-1.5 bg-surface-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand-600 rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            ((activeEvent?.currentVolunteers || 42) /
                              Math.max(1, activeEvent?.maxVolunteers || 50)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                  <span className="text-xs font-bold text-surface-700 shrink-0">
                    {activeEvent?.currentVolunteers || 42} / {activeEvent?.maxVolunteers || 50}{' '}
                    Registered
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {/* Card 2: LIVE QR DISPLAY CARD WITH 30s COUNTDOWN RING */}
          <Card className="p-6 sm:p-8 shadow-card flex flex-col items-center text-center space-y-6">
            {/* Check-In / Check-Out Segmented Toggle */}
            <div className="inline-flex items-center p-1 rounded-full bg-surface-100 border border-surface-200">
              <button
                type="button"
                onClick={() => setMode('check-in')}
                className={cn(
                  'px-5 py-1.5 rounded-full text-xs font-bold transition-all',
                  mode === 'check-in'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-surface-600 hover:text-surface-900'
                )}
              >
                Check-In
              </button>
              <button
                type="button"
                onClick={() => setMode('check-out')}
                className={cn(
                  'px-5 py-1.5 rounded-full text-xs font-bold transition-all',
                  mode === 'check-out'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-surface-600 hover:text-surface-900'
                )}
              >
                Check-Out
              </button>
            </div>

            {qrError && (
              <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                {qrError}
              </div>
            )}

            {/* QR Frame Container with Corner Bracket Viewfinders (Matches UI/Html -> Body.png) */}
            <div className="relative p-6 sm:p-8 rounded-3xl bg-white border border-surface-200/80 shadow-elevated max-w-sm w-full flex flex-col items-center space-y-6">
              {/* Four Blue Corner Brackets */}
              <span className="absolute top-4 left-4 w-7 h-7 border-t-[3px] border-l-[3px] border-brand-600 rounded-tl-xl pointer-events-none" />
              <span className="absolute top-4 right-4 w-7 h-7 border-t-[3px] border-r-[3px] border-brand-600 rounded-tr-xl pointer-events-none" />
              <span className="absolute bottom-24 left-4 w-7 h-7 border-b-[3px] border-l-[3px] border-brand-600 rounded-bl-xl pointer-events-none" />
              <span className="absolute bottom-24 right-4 w-7 h-7 border-b-[3px] border-r-[3px] border-brand-600 rounded-br-xl pointer-events-none" />

              {/* QR Matrix Image */}
              <div className="w-56 h-56 sm:w-64 sm:h-64 bg-surface-50 rounded-2xl border border-surface-200/80 p-3 flex items-center justify-center shadow-inner relative">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="Rotating 30-second TOTP attendance QR code"
                    className={cn(
                      'w-full h-full object-contain rounded-lg transition-opacity duration-200',
                      refreshingQr && 'opacity-60'
                    )}
                  />
                ) : (
                  <QrCode className="w-32 h-32 text-surface-300 animate-pulse" />
                )}

                <span
                  className={cn(
                    'absolute -bottom-3 px-3 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider shadow-xs border',
                    mode === 'check-in'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  )}
                >
                  {mode === 'check-in' ? 'Scanning Check-In' : 'Scanning Check-Out'}
                </span>
              </div>

              {/* 30-Second SVG Countdown Ring & Active GPS Badge */}
              <div className="w-full pt-2 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {/* Animated 30-second SVG Countdown Ring */}
                  <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                    <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                      <circle
                        cx="24"
                        cy="24"
                        r={ringGeometry.radius}
                        strokeWidth="3.5"
                        fill="none"
                        className="text-surface-200"
                        stroke="currentColor"
                      />
                      <circle
                        cx="24"
                        cy="24"
                        r={ringGeometry.radius}
                        strokeWidth="3.5"
                        fill="none"
                        strokeLinecap="round"
                        stroke="currentColor"
                        strokeDasharray={ringGeometry.strokeDasharray}
                        strokeDashoffset={ringGeometry.strokeDashoffset}
                        className={cn(
                          'transition-all duration-500 ease-linear',
                          isExpiringSoon ? 'text-amber-500' : 'text-brand-600'
                        )}
                      />
                    </svg>
                    <span
                      className={cn(
                        'absolute text-xs font-black tabular-nums',
                        isExpiringSoon ? 'text-amber-600' : 'text-brand-700'
                      )}
                    >
                      {secondsLeft}s
                    </span>
                  </div>

                  <div className="text-left">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-surface-400">
                      Refreshing In
                    </p>
                    <p className="text-xs font-extrabold text-surface-900">
                      Dynamic TOTP
                    </p>
                  </div>
                </div>

                <div className="text-right space-y-1">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600">
                    Active
                  </p>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-extrabold">
                    <MapPin className="w-3 h-3" />
                    <span>GPS ENFORCED</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Optional Accessible Backup 6-Digit Code Bar */}
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setShowTokenCode((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-100 hover:bg-surface-200 text-surface-700 font-semibold transition-colors"
              >
                {showTokenCode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>
                  {showTokenCode ? `Manual PIN: ${formattedCode}` : 'Reveal Backup 6-Digit PIN'}
                </span>
              </button>
              <span className="text-surface-400">
                • Volunteers can scan this code using the VolunTech app (300m geofence, ≤250m GPS).
              </span>
            </div>
          </Card>

          {/* Bottom 2-Card Grid: Quick Manual Override + Session Analytics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Manual Override Quick Lookup & Modal Trigger */}
            <Card className="p-5 shadow-card space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-surface-900">Manual Override</h3>
                  <p className="text-xs text-surface-500 mt-0.5">
                    Lookup accepted volunteers by name or email to mark present.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openOverrideModal(null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 text-[11px] font-bold transition-colors shrink-0"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Open Modal</span>
                </button>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-surface-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  placeholder="Search by name, ID, or email..."
                  aria-label="Quick search attendee by name or email"
                  className="w-full text-xs bg-surface-50 border border-surface-200 rounded-xl pl-8 pr-3 py-2 text-surface-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="divide-y divide-surface-100 text-xs">
                {filteredRoster.length === 0 ? (
                  <div className="py-6 text-center space-y-2">
                    <p className="text-surface-500 font-medium">
                      No matching attendees in quick view.
                    </p>
                    <button
                      type="button"
                      onClick={() => openOverrideModal(null)}
                      className="text-[11px] font-bold text-brand-600 hover:underline"
                    >
                      Open full Manual Override lookup
                    </button>
                  </div>
                ) : (
                  filteredRoster.slice(0, 4).map((vol) => (
                    <div key={vol._id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center shrink-0">
                          {vol.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-surface-900 truncate">{vol.name}</p>
                          <p className="text-[10px] text-surface-400 truncate flex items-center gap-1">
                            {vol.email ? (
                              <>
                                <Mail className="w-2.5 h-2.5 shrink-0" />
                                <span className="truncate">{vol.email}</span>
                              </>
                            ) : (
                              <span>ID: {vol.code}</span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Badge
                          variant={
                            vol.status === ATTENDEE_STATUSES.PRESENT
                              ? 'success'
                              : vol.status === ATTENDEE_STATUSES.COMPLETED
                              ? 'info'
                              : 'neutral'
                          }
                          size="sm"
                        >
                          {vol.status}
                        </Badge>
                        {vol.status === ATTENDEE_STATUSES.PENDING && (
                          <button
                            type="button"
                            onClick={() => openOverrideModal(vol)}
                            className="px-2.5 py-1 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-bold transition-colors"
                          >
                            Mark Present
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {filteredRoster.length > 4 && (
                <button
                  type="button"
                  onClick={() => openOverrideModal(null)}
                  className="w-full py-2 rounded-xl bg-surface-50 hover:bg-surface-100 border border-surface-200/80 text-[11px] font-bold text-brand-700 transition-colors"
                >
                  View all {filteredRoster.length} attendees in Override Modal
                </button>
              )}
            </Card>

            {/* Session Analytics Card */}
            <Card className="p-5 shadow-card space-y-4">
              <h3 className="text-sm font-extrabold text-surface-900">Session Analytics</h3>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-surface-50 border border-surface-200/70 flex flex-col items-center justify-center text-center space-y-1.5">
                  <p className="text-[11px] font-bold text-surface-500">Verification Method</p>
                  <div className="w-20 h-20 rounded-full border-4 border-brand-600 flex flex-col items-center justify-center bg-white">
                    <span className="text-sm font-black text-surface-900">100%</span>
                    <span className="text-[9px] text-surface-400 font-semibold">Verified</span>
                  </div>
                  <p className="text-[10px] text-surface-500">
                    QR + GPS • Manual ({liveStats.manualOverrides || 0})
                  </p>
                </div>

                <div className="p-3 rounded-2xl bg-brand-50/70 border border-brand-100 flex flex-col justify-between space-y-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-brand-700 font-bold text-xs">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>AI Insight</span>
                    </div>
                    <p className="text-[11px] text-surface-700 leading-relaxed">
                      Arrival pace is 15% faster than average for this venue. Keep QR displayed at main entrance.
                    </p>
                  </div>
                  <Link
                    to="/ngo/analytics"
                    className="w-full py-1.5 rounded-lg bg-white border border-brand-200 text-center text-[11px] font-bold text-brand-700 hover:bg-brand-50"
                  >
                    View Full Report
                  </Link>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* ============================================================= */}
        {/* RIGHT COLUMN (4/12): REAL-TIME SOCKET.IO LIVE FEED            */}
        {/* ============================================================= */}
        <aside className="lg:col-span-4 space-y-5">
          <Card className="p-5 shadow-card space-y-5">
            {/* Header + Socket Status */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-brand-600 animate-pulse" />
                <h2 className="text-base font-extrabold text-surface-900">Live Feed</h2>
              </div>
              <Badge variant={socketConnected ? 'success' : 'neutral'} size="sm" dot>
                {socketConnected ? 'Connected' : usingDemoData ? 'Demo Sync' : 'Polling'}
              </Badge>
            </div>

            {/* 2x2 Metrics Tiles */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-surface-50 border border-surface-200/70">
                <p className="text-[11px] font-semibold text-surface-500">Checked In</p>
                <p className="text-2xl font-black text-brand-600 mt-1 tabular-nums">
                  {metrics.checkedInCount}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-surface-50 border border-surface-200/70">
                <p className="text-[11px] font-semibold text-surface-500">Pending</p>
                <p className="text-2xl font-black text-amber-600 mt-1 tabular-nums">
                  {metrics.pendingCount}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-surface-50 border border-surface-200/70">
                <p className="text-[11px] font-semibold text-surface-500">Checked Out</p>
                <p className="text-2xl font-black text-surface-900 mt-1 tabular-nums">
                  {metrics.checkedOutCount}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-surface-50 border border-surface-200/70">
                <p className="text-[11px] font-semibold text-surface-500">Rate</p>
                <p className="text-2xl font-black text-surface-900 mt-1 tabular-nums">
                  {metrics.attendanceRate}%
                </p>
              </div>
            </div>

            {/* Overall Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-surface-600">Overall Progress</span>
                <span className="font-extrabold text-surface-900">
                  {metrics.checkedInCount} / {metrics.totalRegistered} Present
                </span>
              </div>
              <div className="w-full h-2 bg-surface-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand-600 rounded-full transition-all duration-300"
                  style={{ width: `${metrics.attendanceRate}%` }}
                />
              </div>
            </div>

            {/* Recent Activity Stream */}
            <div className="space-y-3 pt-2 border-t border-surface-100">
              <h3 className="text-xs font-extrabold text-surface-900">Recent Activity</h3>

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {recentActivity.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2.5 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-brand-50 text-brand-700 font-bold text-[11px] flex items-center justify-center shrink-0">
                        {item.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-surface-900 truncate">{item.name}</p>
                        <p className="text-[11px] text-surface-500 flex items-center gap-1">
                          {item.type === 'in' ? (
                            <LogIn className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <LogOut className="w-3 h-3 text-indigo-600" />
                          )}
                          <span>
                            {item.label} • {item.time}
                          </span>
                        </p>
                      </div>
                    </div>

                    <MapPin className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </aside>
      </div>

      {/* NGO Manual Attendance Override Modal (VT-FE-16) */}
      {overrideModalState.open && (
        <ManualAttendanceOverrideModal
          key={overrideModalState.key}
          onClose={closeOverrideModal}
          event={activeEvent}
          roster={overrideRoster}
          initialSearch={rosterSearch}
          initialSelectedId={overrideModalState.initialSelectedId}
          onSubmitOverride={handleApplyManualOverride}
          onRefreshRoster={!usingDemoData ? handleRefreshRoster : undefined}
          rosterRefreshing={rosterRefreshing}
        />
      )}
    </div>
  );
};

export default NgoQrAttendancePage;
