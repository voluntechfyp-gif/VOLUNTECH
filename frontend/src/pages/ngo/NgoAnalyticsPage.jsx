import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ngoApi } from '../../api/ngo';
import { eventsApi } from '../../api/events';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import Toast from '../../components/ui/Toast';
import AnalyticsBarChart from '../../components/analytics/AnalyticsBarChart';
import { cn } from '../../utils/cn';
import {
  ANALYTICS_TIMEFRAMES,
  buildNgoAnalyticsViewModel,
  buildNgoAnalyticsCsv,
} from '../../utils/analytics';
import { saveBlobAsFile } from '../../utils/studentPortfolio';
import {
  Download,
  RefreshCw,
  Users,
  Clock,
  CheckCircle2,
  TrendingUp,
  Calendar,
  Sparkles,
  FileSpreadsheet,
  ArrowRight,
} from 'lucide-react';

export const NgoAnalyticsPage = () => {
  const [rawStats, setRawStats] = useState(null);
  const [eventsList, setEventsList] = useState([]);
  const [timeframe, setTimeframe] = useState('3M');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exportingEventId, setExportingEventId] = useState(null);
  const [toast, setToast] = useState(null);

  const loadAnalytics = useCallback(async () => {
    const [statsRes, eventsRes] = await Promise.allSettled([
      ngoApi.getDashboardStats(),
      eventsApi.getEvents({ limit: 30 }),
    ]);

    const statsData =
      statsRes.status === 'fulfilled' && statsRes.value?.success
        ? statsRes.value.data
        : null;
    const eventsData =
      eventsRes.status === 'fulfilled' && eventsRes.value?.success
        ? eventsRes.value.data?.events || []
        : [];

    return { statsData, eventsData };
  }, []);

  useEffect(() => {
    let active = true;

    const init = async () => {
      const { statsData, eventsData } = await loadAnalytics();
      if (!active) return;

      setRawStats(statsData);
      setEventsList(eventsData);
      setLoading(false);
    };

    init();
    return () => {
      active = false;
    };
  }, [loadAnalytics]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const { statsData, eventsData } = await loadAnalytics();
      setRawStats(statsData);
      setEventsList(eventsData);
    } finally {
      setRefreshing(false);
    }
  };

  const viewModel = useMemo(
    () =>
      buildNgoAnalyticsViewModel({
        stats: rawStats,
        events: eventsList,
        timeframe,
      }),
    [rawStats, eventsList, timeframe]
  );

  const handleExportAnalyticsCsv = () => {
    const csv = buildNgoAnalyticsCsv(viewModel);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    saveBlobAsFile(blob, `VolunTech-NGO-Analytics-${timeframe}.csv`);
    setToast({
      id: `ngo-csv-${Date.now()}`,
      type: 'success',
      title: 'NGO Analytics CSV Exported',
      message: `Downloaded KPI and event performance summary (${timeframe}).`,
    });
  };

  const handleExportEventRoster = async (ev) => {
    setExportingEventId(ev._id);
    try {
      if (!viewModel.isDemoFallback && !String(ev._id).startsWith('demo-')) {
        const csvBlob = await eventsApi.exportEventRosterCsv(ev._id);
        if (csvBlob instanceof Blob && csvBlob.size > 0) {
          const safeTitle = String(ev.title || 'Event').replace(/[^a-zA-Z0-9_-]/g, '_');
          saveBlobAsFile(csvBlob, `Event-Roster-${safeTitle}.csv`);
          setToast({
            id: `roster-ok-${Date.now()}`,
            type: 'success',
            title: 'Event Roster CSV Downloaded',
            message: `Exported verified attendance roster for "${ev.title}".`,
          });
          return;
        }
      }

      const fallbackCsv = buildNgoAnalyticsCsv({
        kpis: viewModel.kpis,
        eventBreakdown: [ev],
      });
      const fallbackBlob = new Blob([fallbackCsv], { type: 'text/csv;charset=utf-8;' });
      saveBlobAsFile(fallbackBlob, `Event-Summary-${ev._id}.csv`);
      setToast({
        id: `roster-demo-${Date.now()}`,
        type: 'info',
        title: 'Event Summary CSV Downloaded',
        message: `Generated offline summary CSV for "${ev.title}".`,
      });
    } catch (err) {
      setToast({
        id: `roster-err-${Date.now()}`,
        type: 'error',
        title: 'Roster Export Failed',
        message: err?.message || 'Unable to export event roster CSV.',
      });
    } finally {
      setExportingEventId(null);
    }
  };

  const { kpis } = viewModel;

  return (
    <div className="space-y-6 pb-8">
      {toast && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 pointer-events-none">
          <Toast toast={toast} onClose={() => setToast(null)} autoHideMs={5000} />
        </div>
      )}

      {/* ── Page Header & Controls ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight">
              NGO Impact &amp; Volunteer Analytics
            </h1>
            {viewModel.isDemoFallback ? (
              <Badge variant="neutral" size="sm">
                Analytics Preview
              </Badge>
            ) : (
              <Badge variant="success" size="sm" dot>
                Live DB Stats
              </Badge>
            )}
          </div>
          <p className="text-xs sm:text-sm text-surface-500 mt-1">
            Track service hours delivered, RSVP-to-attendance turnout, university approvals, and roster exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-white border border-surface-200 p-1 text-xs font-bold">
            {ANALYTICS_TIMEFRAMES.map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setTimeframe(tf.id)}
                className={cn(
                  'px-2.5 py-1 rounded-lg transition-colors',
                  timeframe === tf.id
                    ? 'bg-brand-600 text-white'
                    : 'text-surface-600 hover:text-surface-900'
                )}
              >
                {tf.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing || loading}
            leftIcon={RefreshCw}
          >
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleExportAnalyticsCsv}
            leftIcon={Download}
          >
            Export Analytics CSV
          </Button>
        </div>
      </div>

      {/* ── 4 Primary KPI Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>Verified Hours Delivered</span>
            <Clock className="w-4 h-4 text-brand-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-surface-900 tabular-nums">
            {kpis.totalHoursDelivered.toLocaleString()}h
          </p>
          <p className="text-[11px] text-emerald-600 font-bold">
            {kpis.recordsApproved} approved check-out logs
          </p>
        </Card>

        <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>Volunteers Attended</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-surface-900 tabular-nums">
            {kpis.attendedVolunteers.toLocaleString()}
          </p>
          <p className="text-[11px] text-surface-500 font-semibold">
            {kpis.acceptedVolunteers.toLocaleString()} accepted ({kpis.totalRsvps.toLocaleString()} RSVPs)
          </p>
        </Card>

        <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>Hosted Initiatives</span>
            <Calendar className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-surface-900 tabular-nums">
            {kpis.totalEvents}
          </p>
          <p className="text-[11px] text-surface-500 font-semibold">
            {kpis.publishedEvents} active • {kpis.completedEvents} completed
          </p>
        </Card>

        <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>Attendance Turnout</span>
            <TrendingUp className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-brand-700 tabular-nums">
            {kpis.attendanceRatePercent}%
          </p>
          <p className="text-[11px] text-surface-500 font-semibold">
            {kpis.recordsPendingApproval} logs awaiting uni review
          </p>
        </Card>
      </div>

      {/* ── Trend Chart + AI Impact Insights ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8 p-5 sm:p-6 bg-white border border-surface-200 rounded-2xl shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-surface-900">
                Service Hours Velocity ({timeframe})
              </h2>
              <p className="text-xs text-surface-500">
                Verified volunteer hours logged across QR TOTP &amp; coordinator overrides.
              </p>
            </div>
            <Badge variant="primary" size="sm">
              {kpis.approvalRatePercent}% Approved Ratio
            </Badge>
          </div>

          <AnalyticsBarChart
            items={viewModel.trendBars}
            barColorClass="bg-brand-600"
            unitLabel="h"
          />
        </Card>

        <Card className="lg:col-span-4 p-5 sm:p-6 rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50/70 via-white to-indigo-50/60 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-brand-700 font-extrabold text-sm">
              <Sparkles className="w-4 h-4" />
              <span>NGO Impact Highlights</span>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-surface-200/80 text-xs space-y-1">
              <p className="font-bold text-surface-900">University Endorsement Health</p>
              <p className="text-surface-600 leading-relaxed">
                <strong>{kpis.approvalRatePercent}%</strong> of submitted attendance logs have been verified by partner universities ({kpis.recordsApproved} approved).
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-surface-200/80 text-xs space-y-1">
              <p className="font-bold text-surface-900">Volunteer Conversion</p>
              <p className="text-surface-600 leading-relaxed">
                <strong>{kpis.attendanceRatePercent}%</strong> of accepted applicants completed on-site check-in using GPS + QR verification.
              </p>
            </div>
          </div>

          <Link
            to="/ngo/attendance"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-white border border-brand-200 hover:bg-brand-50 text-xs font-bold text-brand-700 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Open Live QR Attendance</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </Card>
      </div>

      {/* ── Per-Event Roster Breakdown & CSV Export Table ── */}
      <Card className="p-0 overflow-hidden border border-surface-200 rounded-2xl shadow-card bg-white">
        <div className="px-5 py-4 border-b border-surface-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-surface-900">
              Event Capacity &amp; Roster Export
            </h2>
            <p className="text-xs text-surface-500">
              Inspect turnout per initiative and download official attendee rosters in CSV format.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleExportAnalyticsCsv}
            leftIcon={FileSpreadsheet}
          >
            Export Summary CSV
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-50 border-b border-surface-200 text-surface-500 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-4">Event Initiative</th>
                <th className="p-4">City</th>
                <th className="p-4">Status</th>
                <th className="p-4">Volunteer Fill</th>
                <th className="p-4">Est. Hours</th>
                <th className="p-4 text-right">Roster CSV</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100">
              {viewModel.eventBreakdown.map((ev) => (
                <tr key={ev._id} className="hover:bg-surface-50/70 transition-colors">
                  <td className="p-4 font-bold text-surface-900">{ev.title}</td>
                  <td className="p-4 text-surface-500">{ev.city}</td>
                  <td className="p-4">
                    <Badge
                      variant={ev.status === 'Completed' ? 'success' : 'primary'}
                      size="sm"
                    >
                      {ev.status}
                    </Badge>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2 min-w-[140px]">
                      <div className="flex-1 h-1.5 rounded-full bg-surface-100 overflow-hidden">
                        <div
                          className="h-full bg-brand-600 rounded-full"
                          style={{ width: `${ev.fillPercent}%` }}
                        />
                      </div>
                      <span className="font-bold text-surface-700 tabular-nums">
                        {ev.filled}/{ev.maxCap}
                      </span>
                    </div>
                  </td>
                  <td className="p-4 font-extrabold text-brand-700 tabular-nums">
                    {ev.estimatedHours} hrs
                  </td>
                  <td className="p-4 text-right">
                    <button
                      type="button"
                      disabled={exportingEventId === ev._id}
                      onClick={() => handleExportEventRoster(ev)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-surface-50 hover:bg-brand-50 border border-surface-200 hover:border-brand-200 text-[11px] font-bold text-surface-700 hover:text-brand-700 transition-colors disabled:opacity-50"
                    >
                      <Download className="w-3 h-3" />
                      <span>{exportingEventId === ev._id ? 'Exporting...' : 'CSV'}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default NgoAnalyticsPage;
