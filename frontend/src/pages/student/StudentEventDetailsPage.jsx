import React, { useState, useEffect, useMemo } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { eventsApi } from '../../api/events';
import { rsvpApi } from '../../api/rsvp';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  MapPin,
  Calendar,
  Clock,
  Users,
  BadgeCheck,
  Bookmark,
  Share2,
  CheckCircle2,
  AlertCircle,
  X,
  XCircle,
  QrCode,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { DEMO_DISCOVERY_EVENTS, computeEventMatchPercentage } from '../../utils/eventDiscovery';
import { getStudentRsvpButtonState } from '../../utils/rsvpManagement';

const SAVED_EVENTS_KEY = 'voluntech_saved_event_ids';

export const StudentEventDetailsPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const { profile } = useAuth();

  const stateEvent = location.state?.event || null;
  const targetEventId = id || stateEvent?._id || 'demo-evt-10';

  const [event, setEvent] = useState(stateEvent || DEMO_DISCOVERY_EVENTS[0]);
  const [rsvpStatus, setRsvpStatus] = useState(null); // null | 'Pending' | 'Accepted' | 'Rejected' | 'Withdrawn'
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error' | 'info', message }
  const [isBookmarked, setIsBookmarked] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED_EVENTS_KEY) || '[]');
      return saved.includes(targetEventId);
    } catch {
      return false;
    }
  });

  // Load Event Details + Student's Current RSVP Status
  useEffect(() => {
    let active = true;

    const loadDetailsAndRsvp = async () => {
      setLoading(true);
      try {
        // 1. Fetch event if ID is a real Mongo ObjectId or direct link
        if (!targetEventId.startsWith('demo-')) {
          try {
            const evRes = await eventsApi.getEventById(targetEventId);
            if (active && evRes?.success && evRes.data) {
              setEvent(evRes.data);
            }
          } catch {
            // Keep passed state or fallback demo event
          }
        } else {
          const demoMatch = DEMO_DISCOVERY_EVENTS.find((d) => d._id === targetEventId);
          if (active && demoMatch) setEvent(demoMatch);
        }

        // 2. Check existing RSVP for this student
        try {
          const appsRes = await rsvpApi.getMyApplications();
          if (active && appsRes?.success && Array.isArray(appsRes.data)) {
            const existing = appsRes.data.find(
              (r) => String(r.eventId?._id || r.eventId) === String(targetEventId)
            );
            if (existing) {
              setRsvpStatus(existing.status);
            }
          }
        } catch {
          // Demo session storage fallback for offline preview
          try {
            const demoRsvps = JSON.parse(localStorage.getItem('voluntech_demo_rsvps') || '{}');
            if (active && demoRsvps[targetEventId]) {
              setRsvpStatus(demoRsvps[targetEventId]);
            }
          } catch {
            // ignore
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDetailsAndRsvp();
    return () => {
      active = false;
    };
  }, [targetEventId]);

  const matchPercent = useMemo(
    () =>
      computeEventMatchPercentage(
        event,
        profile?.skillTags || ['web development', 'teaching'],
        profile?.city || ''
      ),
    [event, profile]
  );

  const buttonState = useMemo(
    () =>
      getStudentRsvpButtonState({
        rsvpStatus,
        currentVolunteers: event?.currentVolunteers,
        maxVolunteers: event?.maxVolunteers,
        eventStatus: event?.status || 'Published',
      }),
    [rsvpStatus, event]
  );

  // Student Apply Action (POST /api/v1/rsvp/:eventId/apply)
  const handleApply = async () => {
    setActionLoading(true);
    setFeedback(null);
    try {
      if (!targetEventId.startsWith('demo-')) {
        const res = await rsvpApi.applyToEvent(targetEventId);
        setRsvpStatus(res?.data?.status || 'Pending');
      } else {
        setRsvpStatus('Pending');
        const demoRsvps = JSON.parse(localStorage.getItem('voluntech_demo_rsvps') || '{}');
        demoRsvps[targetEventId] = 'Pending';
        localStorage.setItem('voluntech_demo_rsvps', JSON.stringify(demoRsvps));
      }

      setEvent((prev) => ({
        ...prev,
        currentVolunteers: Math.min(
          prev.maxVolunteers || 50,
          (prev.currentVolunteers || 0) + 1
        ),
      }));

      setFeedback({
        type: 'success',
        message: 'Application submitted! Your seat slot has been reserved while awaiting NGO review.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to submit application for this event.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Student Cancel / Withdraw RSVP Action (DELETE /api/v1/rsvp/:eventId/withdraw)
  const handleWithdrawRsvp = async () => {
    setActionLoading(true);
    setFeedback(null);
    try {
      if (!targetEventId.startsWith('demo-')) {
        await rsvpApi.withdrawRsvp(targetEventId);
      } else {
        const demoRsvps = JSON.parse(localStorage.getItem('voluntech_demo_rsvps') || '{}');
        demoRsvps[targetEventId] = 'Withdrawn';
        localStorage.setItem('voluntech_demo_rsvps', JSON.stringify(demoRsvps));
      }

      setRsvpStatus('Withdrawn');
      setConfirmWithdraw(false);
      setEvent((prev) => ({
        ...prev,
        currentVolunteers: Math.max(0, (prev.currentVolunteers || 0) - 1),
      }));

      setFeedback({
        type: 'info',
        message: 'RSVP cancelled. Your spot has been released back to the volunteer pool.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to cancel your RSVP right now.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleSave = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED_EVENTS_KEY) || '[]');
      const next = saved.includes(targetEventId)
        ? saved.filter((item) => item !== targetEventId)
        : [...saved, targetEventId];
      localStorage.setItem(SAVED_EVENTS_KEY, JSON.stringify(next));
      setIsBookmarked(!isBookmarked);
    } catch {
      setIsBookmarked(!isBookmarked);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setFeedback({ type: 'info', message: 'Event link copied to clipboard!' });
    } catch {
      setFeedback({ type: 'info', message: 'Share this URL with fellow volunteers.' });
    }
  };

  const ngoName =
    event?.ngoProfileId?.organizationName || event?.organizationName || 'Tech For Youth Foundation';
  const eventCity = event?.location?.city || 'Lahore';
  const eventAddress = event?.location?.address || 'City Hub';
  const maxSpots = Number(event?.maxVolunteers) || 50;
  const filledSpots = Math.min(maxSpots, Number(event?.currentVolunteers) || 0);

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-10">
      <Link
        to="/student/opportunities"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-surface-500 hover:text-surface-900 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Opportunities</span>
      </Link>

      {/* Action Feedback Banner */}
      {feedback && (
        <div
          className={cn(
            'px-4 py-3 rounded-xl border flex items-center justify-between text-xs sm:text-sm',
            feedback.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-brand-50 border-brand-200 text-brand-800'
          )}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span className="font-semibold">{feedback.message}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} className="opacity-60 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Layout Matching UI/Event Details.png */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (8/12) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Hero Artwork Banner Card */}
          <div className="rounded-3xl overflow-hidden bg-gradient-to-br from-slate-800 via-brand-900 to-indigo-900 p-6 sm:p-8 min-h-[210px] flex flex-col justify-end text-white shadow-elevated relative">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-3 py-1 rounded-full bg-brand-600 text-white text-[11px] font-bold">
                {event?.category || 'Education'}
              </span>
              <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs text-white text-[11px] font-semibold">
                {event?.format || 'In-Person'}
              </span>
              {rsvpStatus && (
                <span className="px-3 py-1 rounded-full bg-emerald-500 text-white text-[11px] font-bold">
                  RSVP: {rsvpStatus}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black leading-tight">
              {loading ? 'Loading Opportunity...' : event?.title}
            </h1>
          </div>

          {/* Verified Partner NGO Bar */}
          <Card className="p-4 sm:p-5 flex items-center gap-4 shadow-card">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 border border-brand-100 flex items-center justify-center font-black text-brand-700 text-lg shrink-0">
              {ngoName
                .split(' ')
                .slice(0, 2)
                .map((w) => w.charAt(0))
                .join('')}
            </div>
            <div>
              <h2 className="text-base font-extrabold text-surface-900 flex items-center gap-1.5">
                <span>{ngoName}</span>
                <BadgeCheck className="w-4 h-4 text-brand-600" />
              </h2>
              <p className="text-xs text-surface-500 mt-0.5">
                Verified Platform Partner • Hosting community volunteer programs
              </p>
            </div>
          </Card>

          {/* 4 Quick Info Stat Tiles (Date, Duration, Location, Capacity) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card className="p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-surface-400">Date</p>
                <p className="text-xs font-extrabold text-surface-900 truncate">
                  {event?.startDate
                    ? new Date(event.startDate).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : 'TBD'}
                </p>
              </div>
            </Card>

            <Card className="p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-surface-400">Duration</p>
                <p className="text-xs font-extrabold text-surface-900 truncate">
                  {event?.hoursAwarded || 4} Hours
                </p>
              </div>
            </Card>

            <Card className="p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-surface-400">Location</p>
                <p className="text-xs font-extrabold text-surface-900 truncate">{eventCity}</p>
              </div>
            </Card>

            <Card className="p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-surface-400">Capacity</p>
                <p className="text-xs font-extrabold text-surface-900 truncate">
                  {filledSpots} / {maxSpots} Spots
                </p>
              </div>
            </Card>
          </div>

          {/* About the Event Card */}
          <Card className="p-6 space-y-4 shadow-card">
            <h2 className="text-base font-extrabold text-surface-900">About the Event</h2>
            <p className="text-sm text-surface-600 leading-relaxed whitespace-pre-line">
              {event?.description}
            </p>

            <div className="pt-3 border-t border-surface-100 space-y-2">
              <p className="text-xs font-bold text-surface-700">Venue & Required Skills</p>
              <p className="text-xs text-surface-500 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-brand-600" />
                <span>
                  {eventAddress}, {eventCity}
                </span>
              </p>

              {Array.isArray(event?.skillTags) && event.skillTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {event.skillTags.map((tag, i) => (
                    <Badge key={i} variant="primary" size="sm">
                      {typeof tag === 'object' ? tag.name : tag}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* RIGHT COLUMN (4/12): AI Match Score Card & Apply / Cancel RSVP Actions */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-gradient-to-br from-indigo-100/95 via-brand-50 to-indigo-200/80 border border-indigo-200 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-surface-900 font-extrabold text-sm">
              <Sparkles className="w-4 h-4 text-brand-600" />
              <span>AI Match Score</span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black text-brand-600">{matchPercent}%</span>
              <span className="text-xs font-bold text-surface-600">Match</span>
            </div>

            <p className="text-xs text-surface-700 leading-relaxed">
              Based on your profile skills and location preferences, you are a strong fit for this opportunity.
            </p>

            {/* Primary Apply / Cancel RSVP CTA */}
            <div className="space-y-2.5 pt-1">
              {buttonState.canApply && (
                <Button
                  type="button"
                  variant="primary"
                  isLoading={actionLoading}
                  rightIcon={ArrowRight}
                  onClick={handleApply}
                  className="w-full py-3 rounded-2xl font-bold shadow-md shadow-brand-500/20"
                >
                  Apply Now
                </Button>
              )}

              {buttonState.canWithdraw && !confirmWithdraw && (
                <div className="space-y-2">
                  <div className="px-3.5 py-2 rounded-xl bg-white/80 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between">
                    <span>{buttonState.primaryLabel}</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                  {rsvpStatus === 'Accepted' && (
                    <Link
                      to={`/student/scan/${targetEventId}`}
                      className="w-full py-2.5 px-4 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>Scan Attendance QR</span>
                    </Link>
                  )}
                  <Button
                    type="button"
                    variant="danger"
                    leftIcon={XCircle}
                    onClick={() => setConfirmWithdraw(true)}
                    className="w-full py-2.5 rounded-2xl text-xs font-bold"
                  >
                    Cancel RSVP
                  </Button>
                </div>
              )}

              {buttonState.canWithdraw && confirmWithdraw && (
                <div className="p-3.5 rounded-2xl bg-white border border-rose-200 space-y-2.5 text-xs">
                  <p className="font-bold text-surface-900">
                    Withdraw from this opportunity?
                  </p>
                  <p className="text-surface-500">
                    Your spot will be freed immediately for waitlisted students.
                  </p>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setConfirmWithdraw(false)}
                      className="flex-1"
                    >
                      Keep Spot
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      isLoading={actionLoading}
                      onClick={handleWithdrawRsvp}
                      className="flex-1"
                    >
                      Confirm Cancel
                    </Button>
                  </div>
                </div>
              )}

              {buttonState.disabled && (
                <Button
                  type="button"
                  variant="secondary"
                  disabled
                  className="w-full py-3 rounded-2xl font-bold bg-white/70"
                >
                  {buttonState.actionLabel}
                </Button>
              )}

              {/* Save & Share Quick Buttons */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleToggleSave}
                  className={cn(
                    'py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors',
                    isBookmarked
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-white/80 hover:bg-white text-surface-700 border-indigo-200'
                  )}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>{isBookmarked ? 'Saved' : 'Save'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  className="py-2 px-3 rounded-xl bg-white/80 hover:bg-white border border-indigo-200 text-surface-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default StudentEventDetailsPage;
