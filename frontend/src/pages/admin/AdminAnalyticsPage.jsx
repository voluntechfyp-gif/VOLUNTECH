import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { adminApi } from '../../api/admin';
import { universityApi } from '../../api/university';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import Toast from '../../components/ui/Toast';
import AnalyticsBarChart from '../../components/analytics/AnalyticsBarChart';
import { cn } from '../../utils/cn';
import {
  ANALYTICS_TIMEFRAMES,
  buildAdminAnalyticsViewModel,
  buildAdminOverviewCsv,
} from '../../utils/analytics';
import { saveBlobAsFile } from '../../utils/studentPortfolio';
import {
  TrendingUp,
  Download,
  Users,
  Building2,
  Clock,
  Globe,
  RefreshCw,
  Award,
  Sparkles,
  Calendar,
  CheckCircle2,
  FileSpreadsheet,
} from 'lucide-react';

const UNIVERSITY_FILTER_OPTIONS = [
  'ALL',
  'NUST',
  'UAF',
  'LUMS',
  'FAST',
  'COMSATS',
];

export const AdminAnalyticsPage = () => {
  const { role } = useAuth();
  const isSystemAdmin = role === 'system_admin' || role === 'SystemAdmin';

  const [rawStats, setRawStats] = useState(null);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(null);
  const [selectedUniversity, setSelectedUniversity] = useState('ALL');
  const [timeframe, setTimeframe] = useState('3M');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchAdminAnalytics = useCallback(async (uniScope) => {
    const params = uniScope && uniScope !== 'ALL' ? { university: uniScope } : {};
    const [statsRes, approvalsRes] = await Promise.allSettled([
      adminApi.getAdminStats(params),
      universityApi.getApprovals({ status: 'Pending', limit: 1 }),
    ]);

    const statsData =
      statsRes.status === 'fulfilled' && statsRes.value?.success
        ? statsRes.value.data
        : null;
    const pendingTotal =
      approvalsRes.status === 'fulfilled' &&
      approvalsRes.value?.success &&
      typeof approvalsRes.value?.data?.total === 'number'
        ? approvalsRes.value.data.total
        : null;

    return { statsData, pendingTotal };
  }, []);

  useEffect(() => {
    let active = true;

    const init = async () => {
      const { statsData, pendingTotal } = await fetchAdminAnalytics(selectedUniversity);
      if (!active) return;

      setRawStats(statsData);
      setPendingApprovalsCount(pendingTotal);
      setLoading(false);
    };

    init();
    return () => {
      active = false;
    };
  }, [fetchAdminAnalytics, selectedUniversity]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const { statsData, pendingTotal } = await fetchAdminAnalytics(selectedUniversity);
      setRawStats(statsData);
      setPendingApprovalsCount(pendingTotal);
    } finally {
      setRefreshing(false);
    }
  };

  const viewModel = useMemo(
    () =>
      buildAdminAnalyticsViewModel({
        stats: rawStats,
        pendingApprovalRecordsCount: pendingApprovalsCount,
        timeframe,
      }),
    [rawStats, pendingApprovalsCount, timeframe]
  );

  const handleExportCsv = () => {
    const csv = buildAdminOverviewCsv(viewModel);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    saveBlobAsFile(blob, `VolunTech-Admin-Analytics-${timeframe}.csv`);
    setToast({
      id: `admin-csv-${Date.now()}`,
      type: 'success',
      title: 'Executive CSV Report Exported',
      message: `Downloaded ${viewModel.scope} metrics and milestone summary.`,
    });
  };

  const { kpis } = viewModel;

  return (
    <div className="space-y-6 pb-8">
      {toast && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 pointer-events-none">
          <Toast toast={toast} onClose={() => setToast(null)} autoHideMs={5000} />
        </div>
      )}

      {/* ── Page Header & Executive Controls ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight">
              University &amp; Platform Analytics
            </h1>
            <Badge variant={viewModel.isDemoFallback ? 'neutral' : 'primary'} size="sm" dot={!viewModel.isDemoFallback}>
              {viewModel.scope}
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-surface-500 mt-1">
            Institutional engagement overview, milestone badge distribution, and executive CSV reporting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSystemAdmin && (
            <select
              aria-label="Filter analytics by university"
              value={selectedUniversity}
              onChange={(e) => setSelectedUniversity(e.target.value)}
              className="text-xs font-bold bg-white border border-surface-200 rounded-xl px-3 py-2 text-surface-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {UNIVERSITY_FILTER_OPTIONS.map((u) => (
                <option key={u} value={u}>
                  {u === 'ALL' ? 'All Universities' : u}
                </option>
              ))}
            </select>
          )}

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
            onClick={handleExportCsv}
            leftIcon={Download}
          >
            Export CSV Report
          </Button>
        </div>
      </div>

      {/* ── 6 Macro Metric Cards (Matching UI/Html → Body-11.png) ── */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>Approved Volunteer Hours</span>
            <Clock className="w-4 h-4 text-brand-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-surface-900 tabular-nums">
            {kpis.totalApprovedHours.toLocaleString()}
          </p>
          <p className="text-[11px] text-emerald-600 font-bold">
            {kpis.hoursApprovalPercent}% verification ratio
          </p>
        </Card>

        <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>Registered Students</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-surface-900 tabular-nums">
            {kpis.totalRegisteredStudents.toLocaleString()}
          </p>
          <p className="text-[11px] text-surface-500 font-semibold">
            {kpis.totalPendingHours.toLocaleString()} hrs awaiting sign-off
          </p>
        </Card>

        <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>Accredited NGOs</span>
            <Building2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-surface-900 tabular-nums">
            {kpis.approvedNgos}
          </p>
          <p className="text-[11px] text-amber-600 font-bold">
            {kpis.pendingNgos} pending accreditation
          </p>
        </Card>

        <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>Events Hosted</span>
            <Calendar className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-surface-900 tabular-nums">
            {kpis.totalEvents}
          </p>
          <p className="text-[11px] text-surface-500 font-semibold">
            {kpis.activeEvents} published active initiatives
          </p>
        </Card>

        <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>Milestone Badges Awarded</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-surface-900 tabular-nums">
            {kpis.totalBadgesAwarded.toLocaleString()}
          </p>
          <p className="text-[11px] text-surface-500 font-semibold">
            {kpis.bronzeCount}B • {kpis.silverCount}S • {kpis.goldCount}G
          </p>
        </Card>

        <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>NGO Accreditation Rate</span>
            <Globe className="w-4 h-4 text-brand-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-brand-700 tabular-nums">
            {kpis.ngoVerificationPercent}%
          </p>
          <p className="text-[11px] text-surface-500 font-semibold">
            Out of {kpis.totalNgos} partner applications
          </p>
        </Card>
      </div>

      {/* ── Growth Trend Chart + AI Insights Card ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8 p-5 sm:p-6 bg-white border border-surface-200 rounded-2xl shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-surface-900">
                Institutional Volunteer Hours Trajectory ({timeframe})
              </h2>
              <p className="text-xs text-surface-500">
                Cumulative verified community service growth across semesters.
              </p>
            </div>
            <TrendingUp className="w-5 h-5 text-brand-600" />
          </div>

          <AnalyticsBarChart
            items={viewModel.growthBars}
            barColorClass="bg-indigo-600"
            unitLabel="h"
          />
        </Card>

        <Card className="lg:col-span-4 p-6 rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 via-indigo-50/70 to-white flex flex-col justify-between space-y-4">
          <div className="space-y-3 text-center">
            <div className="inline-flex items-center gap-1.5 text-brand-700 font-extrabold text-xs">
              <Sparkles className="w-4 h-4" />
              <span>AI Verification &amp; Approval Ratio</span>
            </div>

            <p className="text-4xl font-black text-brand-700 tabular-nums">
              {kpis.hoursApprovalPercent}%
            </p>
            <p className="text-xs text-surface-600 leading-relaxed">
              Verified student hours approved vs awaiting institutional batch review ({kpis.pendingApprovalRecordsCount} logs queued).
            </p>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-brand-100">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-surface-500">
              Badge Distribution
            </p>
            {viewModel.badgeBreakdown.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 font-semibold text-surface-700">
                  <span className={cn('w-2.5 h-2.5 rounded-full', item.color)} />
                  <span>{item.name}</span>
                </span>
                <span className="font-black text-surface-900 tabular-nums">{item.count}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ── Bottom Row: Top NGO Leaderboard + Skill Distribution + CSV Actions ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-0 overflow-hidden bg-white border border-surface-200 rounded-2xl shadow-card">
          <div className="px-5 py-4 border-b border-surface-100 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-surface-900">Top Partner NGOs</h2>
            <Link to="/admin/ngo-verification" className="text-xs font-bold text-brand-600 hover:underline">
              Verify NGOs →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-50 border-b border-surface-200 text-surface-500 font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="p-3.5">Organization</th>
                  <th className="p-3.5">City</th>
                  <th className="p-3.5">Hours Logged</th>
                  <th className="p-3.5">Events</th>
                  <th className="p-3.5 text-right">Turnout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
                {viewModel.topNgos.map((org, idx) => (
                  <tr key={org.name} className="hover:bg-surface-50/70">
                    <td className="p-3.5 font-bold text-surface-900">
                      <span className="text-brand-600 mr-2">#{idx + 1}</span>
                      {org.name}
                    </td>
                    <td className="p-3.5 text-surface-500">{org.city}</td>
                    <td className="p-3.5 font-extrabold text-surface-900 tabular-nums">
                      {org.hoursLogged.toLocaleString()}h
                    </td>
                    <td className="p-3.5 text-surface-600 tabular-nums">{org.events}</td>
                    <td className="p-3.5 text-right font-bold text-emerald-700">
                      {org.attendanceRate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="lg:col-span-5 p-5 sm:p-6 bg-white border border-surface-200 rounded-2xl shadow-card flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-surface-900">Skill Impact Breakdown</h2>
            {viewModel.skillDistribution.map((skill) => (
              <div key={skill.label} className="space-y-1 text-xs">
                <div className="flex justify-between font-semibold text-surface-700">
                  <span>{skill.label}</span>
                  <span className="font-bold text-surface-900">{skill.sharePercent}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-100 overflow-hidden">
                  <div
                    className="h-full bg-brand-600 rounded-full"
                    style={{ width: `${skill.sharePercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-surface-50 border border-surface-200 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold text-surface-900 flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-brand-600" />
                <span>Executive Overview CSV</span>
              </p>
              <p className="text-[11px] text-surface-500 mt-0.5">
                Download normalized KPIs &amp; badge milestones.
              </p>
            </div>
            <Button type="button" size="sm" variant="primary" onClick={handleExportCsv} leftIcon={CheckCircle2}>
              Export CSV
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminAnalyticsPage;
