import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { rsvpApi } from '../../api/rsvp';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import {
  QrCode,
  Calendar,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  XCircle,
  Sparkles,
  Award,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { DEMO_STUDENT_APPLICATIONS, RSVP_STATUS_META } from '../../utils/rsvpManagement';

export const StudentEventsPage = () => {
  const [tab, setTab] = useState('upcoming'); // 'upcoming' | 'completed' | 'pending' | 'cancelled'
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingDemoData, setUsingDemoData] = useState(false);
  const [withdrawingId, setWithdrawingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let active = true;
    const loadMyApplications = async () => {
      setLoading(true);
      try {
        const res = await rsvpApi.getMyApplications();
        if (active && res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setApplications(res.data);
          setUsingDemoData(false);
          return;
        }
      } catch {
        // Fall back to demo schedule
      } finally {
        if (active) setLoading(false);
      }

      if (active) {
        setApplications(DEMO_STUDENT_APPLICATIONS);
        setUsingDemoData(true);
        setLoading(false);
      }
    };

    loadMyApplications();
    return () => {
      active = false;
    };
  }, []);

  const handleWithdraw = async (rsvp) => {
    const eventObj = typeof rsvp.eventId === 'object' ? rsvp.eventId : { _id: rsvp.eventId };
    const eventId = eventObj._id;
    setWithdrawingId(rsvp._id);
    setFeedback(null);

    try {
      if (!usingDemoData && !String(eventId).startsWith('demo-')) {
        await rsvpApi.withdrawRsvp(eventId);
      }
      setApplications((prev) =>
        prev.map((item) =>
          item._id === rsvp._id ? { ...item, status: 'Withdrawn' } : item
        )
      );
      setFeedback({
        type: 'info',
        message: `Cancelled RSVP for "${eventObj.title || 'Event'}".`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to cancel RSVP at this moment.',
      });
    } finally {
      setWithdrawingId(null);
    }
  };

  // Filtered tab lists
  const tabLists = useMemo(() => {
    const upcoming = [];
    const completed = [];
    const pending = [];
    const cancelled = [];

    for (const app of applications) {
      const ev = typeof app.eventId === 'object' ? app.eventId : {};
      if (app.status === 'Withdrawn' || app.status === 'Rejected' || ev.status === 'Cancelled') {
        cancelled.push(app);
      } else if (ev.status === 'Completed') {
        completed.push(app);
      } else if (app.status === 'Pending') {
        pending.push(app);
      } else {
        upcoming.push(app);
      }
    }

    return { upcoming, completed, pending, cancelled };
  }, [applications]);

  const activeList = tabLists[tab] || tabLists.upcoming;
  const featuredUpcoming = tabLists.upcoming[0];

  return (
    <div className="space-y-6 pb-8">
      {/* Header Matching UI/Events.png */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight">
            My Events
          </h1>
          <p className="text-xs sm:text-sm text-surface-500 mt-1">
            Manage your volunteer commitments, check-in passes, and participation history.
          </p>
        </div>

        <Link
          to="/student/opportunities"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm w-fit"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Browse Opportunities</span>
        </Link>
      </div>

      {feedback && (
        <div
          className={cn(
            'px-4 py-3 rounded-xl border flex items-center justify-between text-xs sm:text-sm',
            feedback.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-brand-50 border-brand-200 text-brand-800'
          )}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-brand-600" />
            )}
            <span className="font-semibold">{feedback.message}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4 KPI Summary Cards (Matches UI/Events.png) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 space-y-1.5">
          <div className="w-8 h-8 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center">
            <Calendar className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-surface-900">{tabLists.upcoming.length}</p>
          <p className="text-[11px] font-semibold text-surface-500">Upcoming Events</p>
        </Card>

        <Card className="p-4 space-y-1.5">
          <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-surface-900">{tabLists.completed.length}</p>
          <p className="text-[11px] font-semibold text-surface-500">Completed Events</p>
        </Card>

        <Card className="p-4 space-y-1.5">
          <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
            <Award className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-surface-900">128 <span className="text-xs font-bold text-surface-400">hrs</span></p>
          <p className="text-[11px] font-semibold text-surface-500">Volunteer Hours</p>
        </Card>

        <Card className="p-4 space-y-1.5">
          <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-surface-900">{tabLists.pending.length}</p>
          <p className="text-[11px] font-semibold text-surface-500">Pending Applications</p>
        </Card>
      </div>

      {/* Tabs Matching UI/Events.png */}
      <div className="flex gap-6 border-b border-surface-200 text-xs sm:text-sm font-semibold overflow-x-auto">
        {[
          { key: 'upcoming', label: 'Upcoming', count: tabLists.upcoming.length },
          { key: 'completed', label: 'Completed', count: tabLists.completed.length },
          { key: 'pending', label: 'Pending', count: tabLists.pending.length },
          { key: 'cancelled', label: 'Cancelled', count: tabLists.cancelled.length },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              'pb-3 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap',
              tab === item.key
                ? 'border-brand-600 text-brand-600 font-bold'
                : 'border-transparent text-surface-500 hover:text-surface-800'
            )}
          >
            <span>{item.label}</span>
            <span className="px-2 py-0.5 rounded-full bg-surface-100 text-surface-600 text-[10px] font-bold">
              {item.count}
            </span>
          </button>
        ))}
      </div>

      {/* Active Event Hero Card (When on Upcoming tab and accepted event exists) */}
      {tab === 'upcoming' && featuredUpcoming && (
        <div className="p-6 rounded-3xl bg-gradient-to-r from-brand-600 to-indigo-700 text-white shadow-elevated flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-300" />
              Confirmed Slot
            </span>
            <h2 className="text-xl font-black">
              {featuredUpcoming.eventId?.title || 'Upcoming Volunteering Drive'}
            </h2>
            <div className="flex flex-wrap items-center gap-4 text-xs text-brand-100">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {featuredUpcoming.eventId?.startDate
                  ? new Date(featuredUpcoming.eventId.startDate).toLocaleString()
                  : 'Upcoming'}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                {featuredUpcoming.eventId?.location?.city || 'On-site'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to={`/student/scan/${featuredUpcoming.eventId?._id}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-brand-700 hover:bg-brand-50 text-xs font-extrabold shadow-sm"
            >
              <QrCode className="w-4 h-4" />
              <span>Scan Attendance</span>
            </Link>
            <Link
              to={`/student/events/details/${featuredUpcoming.eventId?._id}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors"
            >
              <span>Event Details</span>
            </Link>
          </div>
        </div>
      )}

      {/* Application Cards Grid */}
      {loading ? (
        <p className="text-xs text-surface-500 py-6">Loading your applications...</p>
      ) : activeList.length === 0 ? (
        <Card className="p-8 text-center space-y-2">
          <Calendar className="w-8 h-8 text-surface-300 mx-auto" />
          <h3 className="text-sm font-bold text-surface-900">
            No {tab} volunteering engagements
          </h3>
          <p className="text-xs text-surface-500">
            Explore verified NGO initiatives in the Opportunities feed to apply.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeList.map((rsvp) => {
            const ev = typeof rsvp.eventId === 'object' ? rsvp.eventId : { _id: rsvp.eventId };
            const statusMeta = RSVP_STATUS_META[rsvp.status] || RSVP_STATUS_META.Pending;
            const canCancel = rsvp.status === 'Pending' || rsvp.status === 'Accepted';

            return (
              <Card key={rsvp._id} className="p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-surface-400">
                      {ev.startDate ? new Date(ev.startDate).toLocaleDateString() : 'Scheduled'}
                    </span>
                    <Badge variant={statusMeta.badgeVariant} size="sm" dot>
                      {statusMeta.label}
                    </Badge>
                  </div>

                  <h3 className="text-base font-extrabold text-surface-900">
                    {ev.title || 'Volunteering Event'}
                  </h3>

                  <div className="space-y-1 text-xs text-surface-500">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-surface-400 shrink-0" />
                      <span>
                        {ev.location?.address || 'Venue'}, {ev.location?.city || 'Pakistan'}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-surface-400 shrink-0" />
                      <span>
                        {ev.hoursAwarded ? `${ev.hoursAwarded} Hours` : 'Verified Service Hours'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-surface-100">
                  <Link
                    to={`/student/events/details/${ev._id}`}
                    className="flex-1 py-2 px-3 rounded-xl border border-surface-200 hover:bg-surface-50 text-center text-xs font-bold text-surface-800 transition-colors"
                  >
                    View Event
                  </Link>

                  {canCancel && ev.status !== 'Completed' && (
                    <button
                      type="button"
                      disabled={withdrawingId === rsvp._id}
                      onClick={() => handleWithdraw(rsvp)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>{withdrawingId === rsvp._id ? 'Cancelling...' : 'Cancel RSVP'}</span>
                    </button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default StudentEventsPage;
