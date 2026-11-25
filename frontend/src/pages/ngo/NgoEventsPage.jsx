import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { eventsApi } from '../../api/events';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import {
  Plus,
  Search,
  Calendar,
  MapPin,
  Users,
  QrCode,
  Sparkles,
  Download,
  CheckCircle2,
  Clock,
  XCircle,
  PlayCircle,
  ChevronDown,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { DEMO_NGO_MANAGED_EVENTS } from '../../utils/rsvpManagement';

export const NgoEventsPage = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    let active = true;
    const loadNgoEvents = async () => {
      setLoading(true);
      try {
        const res = await eventsApi.getEvents({ limit: 50 });
        if (active && res?.success && Array.isArray(res.data?.events) && res.data.events.length > 0) {
          setEvents(res.data.events);
          return;
        }
      } catch {
        // Fallback to demo events if offline
      } finally {
        if (active) setLoading(false);
      }
      if (active) setEvents(DEMO_NGO_MANAGED_EVENTS);
    };

    loadNgoEvents();
    return () => {
      active = false;
    };
  }, []);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (statusFilter !== 'All' && (ev.status || 'Published') !== statusFilter) return false;
      if (q) {
        const hay = `${ev.title} ${ev.location?.city || ''} ${ev.location?.address || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, searchQuery, statusFilter]);

  const metrics = useMemo(() => {
    const activeCount = events.filter((e) => (e.status || 'Published') === 'Published').length;
    const completedCount = events.filter((e) => e.status === 'Completed').length;
    const cancelledCount = events.filter((e) => e.status === 'Cancelled').length;
    const draftCount = events.filter((e) => e.status === 'Draft').length;
    return { activeCount, completedCount, cancelledCount, draftCount };
  }, [events]);

  return (
    <div className="space-y-6 pb-8">
      {/* ── Top Header (Matches UI/Events-1.png) ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight">
            Manage Events
          </h1>
          <p className="text-xs sm:text-sm text-surface-500 mt-1">
            Oversee, track, and review applicant queues across all volunteering initiatives.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/ngo/applicants"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-surface-200 hover:bg-surface-50 text-surface-700 text-xs font-bold shadow-2xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Review Queue</span>
          </Link>
          <Link
            to="/ngo/create-event"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Event</span>
          </Link>
        </div>
      </div>

      {/* ── Main Content + Right Insights Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          {/* 4 KPI Cards (Matches UI/Events-1.png) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center">
                  <PlayCircle className="w-4 h-4" />
                </span>
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                  Live
                </span>
              </div>
              <p className="text-[11px] font-semibold text-surface-500">Active Events</p>
              <p className="text-2xl font-black text-surface-900">{metrics.activeCount}</p>
            </Card>

            <Card className="p-4 space-y-2">
              <span className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </span>
              <p className="text-[11px] font-semibold text-surface-500">Draft Events</p>
              <p className="text-2xl font-black text-surface-900">{metrics.draftCount}</p>
            </Card>

            <Card className="p-4 space-y-2">
              <span className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </span>
              <p className="text-[11px] font-semibold text-surface-500">Completed</p>
              <p className="text-2xl font-black text-surface-900">{metrics.completedCount}</p>
            </Card>

            <Card className="p-4 space-y-2">
              <span className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
                <XCircle className="w-4 h-4" />
              </span>
              <p className="text-[11px] font-semibold text-surface-500">Cancelled</p>
              <p className="text-2xl font-black text-surface-900">{metrics.cancelledCount}</p>
            </Card>
          </div>

          {/* Events Table Container */}
          <Card className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-surface-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search events by title or city..."
                  className="w-full text-xs bg-surface-50 border border-surface-200 rounded-full pl-9 pr-4 py-2 text-surface-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="relative min-w-[140px]">
                <select
                  aria-label="Filter event status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full appearance-none text-xs font-semibold bg-white border border-surface-200 rounded-full pl-3.5 pr-8 py-2 text-surface-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="All">Status: All</option>
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-surface-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {loading ? (
              <p className="text-xs text-surface-500 py-8 text-center">Loading initiatives...</p>
            ) : filteredEvents.length === 0 ? (
              <p className="text-xs text-surface-500 py-8 text-center">
                No events matched your filters.
              </p>
            ) : (
              <div className="divide-y divide-surface-100">
                {filteredEvents.map((ev) => {
                  const max = Math.max(1, Number(ev.maxVolunteers) || 50);
                  const current = Math.min(max, Number(ev.currentVolunteers) || 0);
                  const pct = Math.round((current / max) * 100);

                  return (
                    <div
                      key={ev._id}
                      className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              ev.status === 'Cancelled'
                                ? 'danger'
                                : ev.status === 'Completed'
                                  ? 'neutral'
                                  : 'success'
                            }
                            size="sm"
                            dot
                          >
                            {ev.status || 'Published'}
                          </Badge>
                          <span className="text-[11px] text-surface-400 flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(ev.startDate).toLocaleDateString()}
                          </span>
                        </div>
                        <h3 className="text-sm font-extrabold text-surface-900 truncate">
                          {ev.title}
                        </h3>
                        <p className="text-xs text-surface-500 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-surface-400 shrink-0" />
                          <span>
                            {ev.location?.address || 'Venue'}, {ev.location?.city || 'Pakistan'}
                          </span>
                        </p>
                      </div>

                      {/* Capacity Bar */}
                      <div className="w-full md:w-36 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-surface-700">
                            {current} / {max}
                          </span>
                          <span className="font-bold text-brand-600">{pct}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-surface-100 rounded-full overflow-hidden">
                          <div
                            className={cn(
                              'h-full rounded-full',
                              pct >= 90 ? 'bg-amber-500' : 'bg-brand-600'
                            )}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      {/* Row Actions linking cleanly to Applicant Review & QR Attendance */}
                      <div className="flex items-center gap-2 shrink-0">
                        <Link
                          to={`/ngo/applicants?eventId=${ev._id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold transition-colors"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>Applicants</span>
                        </Link>
                        <Link
                          to={`/ngo/attendance?eventId=${ev._id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-900 hover:bg-surface-800 text-white text-xs font-bold transition-colors"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>QR</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right Quick Insights Sidebar (Matches UI/Events-1.png) */}
        <aside className="lg:col-span-4 space-y-5">
          <Card className="p-5 bg-gradient-to-br from-brand-50/80 via-white to-indigo-50/70 border-brand-200 space-y-3">
            <div className="flex items-center gap-2 text-brand-700 font-extrabold text-sm">
              <Sparkles className="w-4 h-4" />
              <span>Quick Insights</span>
            </div>
            <div className="p-3 rounded-xl bg-white border border-brand-100 flex items-center justify-between text-xs">
              <span className="text-surface-600 font-medium">Avg. Fulfillment Rate</span>
              <span className="text-lg font-black text-surface-900">84%</span>
            </div>
            <p className="text-[11px] text-surface-500 leading-relaxed">
              Review pending student RSVPs promptly to lock verified event rosters 24 hours before check-in opens.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
};

export default NgoEventsPage;
