import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { adminApi } from '../../api/admin';
import { universityApi } from '../../api/university';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import Toast from '../../components/ui/Toast';
import {
  Building2,
  Clock,
  ShieldCheck,
  CheckCheck,
  Scale,
  Sparkles,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  Download,
  RefreshCw,
} from 'lucide-react';
import {
  buildAdminAnalyticsViewModel,
  buildAdminOverviewCsv,
} from '../../utils/analytics';
import {
  DEMO_APPROVAL_RECORDS,
  normalizeApprovalRecord,
} from '../../utils/batchApproval';
import { saveBlobAsFile } from '../../utils/studentPortfolio';

export const AdminDashboardPage = () => {
  const { user } = useAuth();

  const [rawStats, setRawStats] = useState(null);
  const [pendingQueue, setPendingQueue] = useState([]);
  const [pendingQueueTotal, setPendingQueueTotal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState(null);

  const loadOverview = useCallback(async () => {
    const [statsRes, approvalsRes] = await Promise.allSettled([
      adminApi.getAdminStats(),
      universityApi.getApprovals({ status: 'Pending', limit: 4 }),
    ]);

    const statsData =
      statsRes.status === 'fulfilled' && statsRes.value?.success
        ? statsRes.value.data
        : null;

    let queueList = null;
    let queueTotal = null;
    if (
      approvalsRes.status === 'fulfilled' &&
      approvalsRes.value?.success &&
      Array.isArray(approvalsRes.value?.data?.approvals)
    ) {
      queueList = approvalsRes.value.data.approvals.map(normalizeApprovalRecord);
      queueTotal =
        typeof approvalsRes.value.data.total === 'number'
          ? approvalsRes.value.data.total
          : queueList.length;
    }

    return { statsData, queueList, queueTotal };
  }, []);

  useEffect(() => {
    let active = true;

    const init = async () => {
      const { statsData, queueList, queueTotal } = await loadOverview();
      if (!active) return;

      setRawStats(statsData);
      setPendingQueue(
        queueList || DEMO_APPROVAL_RECORDS.slice(0, 4).map(normalizeApprovalRecord)
      );
      setPendingQueueTotal(queueTotal);
      setLoading(false);
    };

    init();
    return () => {
      active = false;
    };
  }, [loadOverview]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const { statsData, queueList, queueTotal } = await loadOverview();
      setRawStats(statsData);
      if (queueList) {
        setPendingQueue(queueList);
        setPendingQueueTotal(queueTotal);
      }
    } finally {
      setRefreshing(false);
    }
  };

  const viewModel = useMemo(
    () =>
      buildAdminAnalyticsViewModel({
        stats: rawStats,
        pendingApprovalRecordsCount: pendingQueueTotal,
        timeframe: '3M',
      }),
    [rawStats, pendingQueueTotal]
  );

  const handleExportOverviewCsv = () => {
    const csv = buildAdminOverviewCsv(viewModel);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    saveBlobAsFile(blob, 'VolunTech-University-Admin-Overview.csv');
    setToast({
      id: `overview-csv-${Date.now()}`,
      type: 'success',
      title: 'Overview Report CSV Exported',
      message: 'Downloaded institutional summary of hours, badges, and NGOs.',
    });
  };

  const { kpis } = viewModel;
  const adminFirstName = user?.name?.split(' ')[0] || 'Administrator';
  const flaggedOverride = pendingQueue.find((r) => r.isDurationAnomaly);

  return (
    <div className="space-y-6 pb-8">
      {toast && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 pointer-events-none">
          <Toast toast={toast} onClose={() => setToast(null)} autoHideMs={5000} />
        </div>
      )}

      {/* ── Title Banner & Overview CSV Export Action ── */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight">
              Institutional Administration Overview
            </h1>
            <Badge
              variant={viewModel.isDemoFallback ? 'neutral' : 'primary'}
              size="sm"
              dot={!viewModel.isDemoFallback}
            >
              {viewModel.scope}
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-surface-500 mt-1">
            Welcome, {adminFirstName}. Oversee verified student hours, NGO accreditations, and dispute resolution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            variant="secondary"
            size="sm"
            onClick={handleExportOverviewCsv}
            leftIcon={Download}
          >
            Export Overview CSV
          </Button>

          <Link
            to="/admin/batch-approval"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm transition-all"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Batch Approvals</span>
          </Link>
        </div>
      </div>

      {/* ── 4 Live KPI Metric Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 flex flex-col justify-between bg-white border border-surface-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-surface-600">Pending Records</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl sm:text-3xl font-black text-surface-900 tabular-nums">
              {kpis.pendingApprovalRecordsCount.toLocaleString()}
            </p>
            <span className="text-[11px] font-bold text-brand-600">
              {kpis.totalPendingHours}h queued
            </span>
          </div>
        </Card>

        <Card className="p-5 flex flex-col justify-between bg-white border border-surface-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-surface-600">Approved Hours</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl sm:text-3xl font-black text-surface-900 tabular-nums">
              {kpis.totalApprovedHours.toLocaleString()}
            </p>
            <span className="text-[11px] font-bold text-emerald-600">
              {kpis.hoursApprovalPercent}% approved
            </span>
          </div>
        </Card>

        <Card className="p-5 flex flex-col justify-between bg-white border border-surface-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-surface-600">Registered Students</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl sm:text-3xl font-black text-surface-900 tabular-nums">
              {kpis.totalRegisteredStudents.toLocaleString()}
            </p>
            <span className="text-[11px] font-bold text-surface-500">
              {kpis.totalBadgesAwarded} badges
            </span>
          </div>
        </Card>

        <Card className="p-5 flex flex-col justify-between bg-white border border-surface-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-surface-600">Pending NGO Reviews</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl sm:text-3xl font-black text-surface-900 tabular-nums">
              {kpis.pendingNgos}
            </p>
            <span className="text-[11px] font-bold text-emerald-700">
              {kpis.approvedNgos} approved
            </span>
          </div>
        </Card>
      </div>

      {/* ── Main Layout: Queues & Verification Insights ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              to="/admin/batch-approval"
              className="p-5 rounded-2xl bg-white border border-surface-200 hover:border-brand-400 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                  <CheckCheck className="w-5 h-5" />
                </div>
                <ArrowRight className="w-4 h-4 text-surface-400" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-surface-900">Batch Verification</h3>
                <p className="text-xs text-surface-500 mt-0.5">
                  {kpis.pendingApprovalRecordsCount} logs awaiting sign-off
                </p>
              </div>
            </Link>

            <Link
              to="/admin/ngo-verification"
              className="p-5 rounded-2xl bg-white border border-surface-200 hover:border-brand-400 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <ArrowRight className="w-4 h-4 text-surface-400" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-surface-900">NGO Accreditation</h3>
                <p className="text-xs text-surface-500 mt-0.5">
                  {kpis.pendingNgos} organizations pending
                </p>
              </div>
            </Link>

            <Link
              to="/admin/disputes"
              className="p-5 rounded-2xl bg-white border border-surface-200 hover:border-brand-400 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
                  <Scale className="w-5 h-5" />
                </div>
                <ArrowRight className="w-4 h-4 text-surface-400" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-surface-900">Disputes Queue</h3>
                <p className="text-xs text-surface-500 mt-0.5">
                  Resolve flagged hours &amp; claims
                </p>
              </div>
            </Link>
          </div>

          {/* Live Pending Verification Preview Table */}
          <Card className="p-6 bg-white border border-surface-200 rounded-2xl shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base text-surface-900">
                  Pending Verification Queue
                </h3>
                <p className="text-xs text-surface-500 mt-0.5">
                  Review attendance logs before endorsement on student academic transcripts.
                </p>
              </div>
              <Link to="/admin/batch-approval" className="text-xs font-bold text-brand-600 hover:underline">
                View All
              </Link>
            </div>

            <div className="divide-y divide-surface-100">
              {pendingQueue.length === 0 ? (
                <p className="py-6 text-xs text-center text-surface-500">
                  All institutional attendance records have been reviewed.
                </p>
              ) : (
                pendingQueue.map((item) => (
                  <div key={item._id} className="py-3 flex items-center justify-between text-xs gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center text-xs shrink-0">
                        {item.studentInitials}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-surface-900 truncate">{item.studentName}</p>
                        <p className="text-[11px] text-surface-400 truncate">
                          {item.eventTitle} · {item.ngoName}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-bold text-surface-800">{item.verifiedHours} Hours</span>
                      <span
                        className={`block text-[10px] font-semibold ${
                          item.method === 'manual_override' ? 'text-amber-600' : 'text-blue-600'
                        }`}
                      >
                        {item.method === 'manual_override' ? 'Manual Override' : 'QR Verified'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        {/* Right 1 Column: Verification Insights & Institutional Milestones */}
        <div className="space-y-6">
          <Card className="p-5 bg-gradient-to-br from-indigo-50/70 via-blue-50/50 to-white border border-indigo-100 rounded-2xl shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-600" />
              <h3 className="font-extrabold text-sm text-surface-900">Verification Insights</h3>
            </div>

            <div className="space-y-3 pt-1">
              {flaggedOverride ? (
                <div className="p-3 rounded-xl bg-white border border-amber-200 text-xs space-y-1">
                  <p className="font-bold text-amber-800 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    <span>Review {flaggedOverride.studentName}</span>
                  </p>
                  <p className="text-[11px] text-surface-500">
                    Logged {flaggedOverride.verifiedHours}h manually vs {flaggedOverride.scheduledHours}h scheduled.
                  </p>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-white border border-emerald-200 text-xs space-y-1">
                  <p className="font-bold text-emerald-800">All Override Hours Within Threshold</p>
                  <p className="text-[11px] text-surface-500">
                    No anomalous duration deviations detected in current batch queue.
                  </p>
                </div>
              )}

              <div className="p-3 rounded-xl bg-white border border-blue-200 text-xs space-y-1">
                <p className="font-bold text-blue-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                  <span>Approval Ratio: {kpis.hoursApprovalPercent}%</span>
                </p>
                <p className="text-[11px] text-surface-500">
                  {kpis.totalApprovedHours.toLocaleString()} approved vs {kpis.totalPendingHours.toLocaleString()} pending hours.
                </p>
              </div>
            </div>

            <Link
              to="/admin/analytics"
              className="block w-full py-2.5 rounded-xl bg-white hover:bg-surface-50 border border-surface-200 text-center text-xs font-bold text-brand-600 transition-colors"
            >
              View Full Platform Analytics
            </Link>
          </Card>

          <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-sm space-y-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-surface-400">
              INSTITUTIONAL MILESTONES AWARDED
            </h3>
            {viewModel.badgeBreakdown.map((badge) => (
              <div key={badge.name} className="flex items-center justify-between text-xs">
                <span className="font-semibold text-surface-700">{badge.name}</span>
                <span className="font-black text-surface-900 tabular-nums">{badge.count}</span>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
