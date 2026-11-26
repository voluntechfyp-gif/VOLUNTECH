import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { universityApi } from '../../api/university';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import Toast from '../../components/ui/Toast';
import DisputeResolutionModal from '../../components/admin/DisputeResolutionModal';
import { cn } from '../../utils/cn';
import {
  APPROVAL_STATUSES,
  APPROVAL_STATUS_TABS,
  METHOD_FILTERS,
  DEMO_APPROVAL_RECORDS,
  normalizeApprovalRecord,
  filterApprovalRecords,
  computeApprovalKpis,
  computeSelectionSummary,
  toggleSelectAllPendingVisible,
  buildApprovalsCsvContent,
} from '../../utils/batchApproval';
import {
  CheckCheck,
  Download,
  AlertTriangle,
  Sparkles,
  Search,
  RefreshCw,
  Scale,
  Hourglass,
  CheckCircle2,
  Clock,
  ShieldAlert,
  BarChart3,
  QrCode,
  FileEdit,
  X,
  Loader2,
} from 'lucide-react';

const INITIAL_ACTIVITY_FEED = [
  {
    id: 'act-init-1',
    title: 'Batch Approved 12 records',
    detail: 'Bronze milestone evaluated • 10 mins ago',
    variant: 'approved',
  },
  {
    id: 'act-init-2',
    title: 'Disputed 1 manual override',
    detail: 'Audit reason logged • 45 mins ago',
    variant: 'disputed',
  },
  {
    id: 'act-init-3',
    title: 'System compliance check complete',
    detail: 'Daily automated scan • 2 hours ago',
    variant: 'neutral',
  },
];

export const AdminBatchApprovalPage = () => {
  const [records, setRecords] = useState([]);
  const [usingDemoData, setUsingDemoData] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [batchSubmitting, setBatchSubmitting] = useState(false);

  // Filters & Table Search
  const [statusFilter, setStatusFilter] = useState(APPROVAL_STATUSES.PENDING);
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Selection & Dispute Popup State
  const [selectedIds, setSelectedIds] = useState([]);
  const [disputeModalState, setDisputeModalState] = useState({
    open: false,
    records: [],
    key: 0,
  });

  const [activityFeed, setActivityFeed] = useState(INITIAL_ACTIVITY_FEED);
  const [toast, setToast] = useState(null);

  const selectAllRef = useRef(null);

  // ── 1. Fetch Live Institutional Approvals (Pending + Approved + Disputed) ─
  const fetchInstitutionalRecords = useCallback(async () => {
    const [pendingRes, approvedRes, disputedRes] = await Promise.allSettled([
      universityApi.getApprovals({ status: 'Pending', limit: 100 }),
      universityApi.getApprovals({ status: 'Approved', limit: 50 }),
      universityApi.getApprovals({ status: 'Disputed', limit: 50 }),
    ]);

    const collectLogs = (result) => {
      if (
        result.status === 'fulfilled' &&
        result.value?.success &&
        Array.isArray(result.value?.data?.approvals)
      ) {
        return result.value.data.approvals;
      }
      return null;
    };

    const pLogs = collectLogs(pendingRes);
    const aLogs = collectLogs(approvedRes);
    const dLogs = collectLogs(disputedRes);

    if (pLogs !== null || aLogs !== null || dLogs !== null) {
      const mergedRaw = [...(pLogs || []), ...(aLogs || []), ...(dLogs || [])];
      return {
        records: mergedRaw.map(normalizeApprovalRecord),
        isDemo: false,
      };
    }

    return {
      records: DEMO_APPROVAL_RECORDS.map(normalizeApprovalRecord),
      isDemo: true,
    };
  }, []);

  useEffect(() => {
    let active = true;

    const init = async () => {
      const result = await fetchInstitutionalRecords();
      if (!active) return;

      setRecords(result.records);
      setUsingDemoData(result.isDemo);
      setLoading(false);
    };

    init();
    return () => {
      active = false;
    };
  }, [fetchInstitutionalRecords]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const result = await fetchInstitutionalRecords();
      setRecords(result.records);
      setUsingDemoData(result.isDemo);
      setSelectedIds([]);
    } finally {
      setRefreshing(false);
    }
  };

  // ── 2. Derived Filters, Departments, KPIs, Selection Summary ───────────────
  const departments = useMemo(() => {
    const set = new Set(records.map((r) => r.department).filter(Boolean));
    return ['ALL', ...Array.from(set).sort()];
  }, [records]);

  const filteredRecords = useMemo(
    () =>
      filterApprovalRecords(records, {
        statusFilter,
        methodFilter,
        departmentFilter,
        searchQuery,
      }),
    [records, statusFilter, methodFilter, departmentFilter, searchQuery]
  );

  const kpis = useMemo(() => computeApprovalKpis(records), [records]);

  const selectionSummary = useMemo(
    () => computeSelectionSummary(filteredRecords, records, selectedIds),
    [filteredRecords, records, selectedIds]
  );

  const flaggedAnomalies = useMemo(
    () =>
      records.filter(
        (r) => r.isDurationAnomaly && r.approvalStatus === APPROVAL_STATUSES.PENDING
      ),
    [records]
  );

  // Sync indeterminate state onto native Select-All checkbox without causing re-renders
  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = selectionSummary.isIndeterminate;
    }
  }, [selectionSummary.isIndeterminate]);

  // ── 3. Row & Master Checkbox Handlers ──────────────────────────────────────
  const toggleRowSelection = (record) => {
    if (record.approvalStatus !== APPROVAL_STATUSES.PENDING) return;
    setSelectedIds((prev) =>
      prev.includes(record._id)
        ? prev.filter((id) => id !== record._id)
        : [...prev, record._id]
    );
  };

  const handleToggleSelectAllVisible = () => {
    setSelectedIds((prev) => toggleSelectAllPendingVisible(filteredRecords, prev));
  };

  // ── 4. Batch Approve (PATCH /api/v1/university/batch-approve) ──────────────
  const executeBatchApprove = async (targetIds) => {
    if (!targetIds || targetIds.length === 0) return;

    setBatchSubmitting(true);
    try {
      let badgeAwardSummary = '';
      if (!usingDemoData) {
        const res = await universityApi.batchApprove(targetIds);
        const milestoneUpdates = res?.data?.studentMilestoneUpdates || [];
        if (milestoneUpdates.length > 0) {
          badgeAwardSummary = ` Milestone badge(s) awarded to ${milestoneUpdates.length} student(s)!`;
        }
      }

      const idSet = new Set(targetIds.map(String));
      setRecords((prev) =>
        prev.map((rec) =>
          idSet.has(rec._id)
            ? { ...rec, approvalStatus: APPROVAL_STATUSES.APPROVED }
            : rec
        )
      );
      setSelectedIds((prev) => prev.filter((id) => !idSet.has(String(id))));

      setActivityFeed((prev) => [
        {
          id: `act-${Date.now()}`,
          title: `Batch Approved ${targetIds.length} record${targetIds.length > 1 ? 's' : ''}`,
          detail: 'Updated via updateMany • Just now',
          variant: 'approved',
        },
        ...prev,
      ].slice(0, 6));

      setToast({
        id: `batch-approve-${Date.now()}`,
        type: 'success',
        title: `Approved ${targetIds.length} Attendance Record${targetIds.length > 1 ? 's' : ''}`,
        message: `Student portfolios updated successfully.${badgeAwardSummary}`,
      });
    } catch (err) {
      setToast({
        id: `batch-approve-err-${Date.now()}`,
        type: 'error',
        title: 'Batch Approval Failed',
        message: err?.message || 'Unable to approve selected attendance records.',
      });
      throw err;
    } finally {
      setBatchSubmitting(false);
    }
  };

  // ── 5. Dispute Popup Triggers & Confirmation ───────────────────────────────
  const openDisputePopup = (targetRecords) => {
    const cleanList = Array.isArray(targetRecords) ? targetRecords.filter(Boolean) : [];
    if (cleanList.length === 0) return;
    setDisputeModalState((prev) => ({
      open: true,
      records: cleanList,
      key: prev.key + 1,
    }));
  };

  const closeDisputePopup = () => {
    setDisputeModalState((prev) => ({ ...prev, open: false }));
  };

  const handleConfirmDispute = async (targetIds, reason) => {
    if (!usingDemoData) {
      await Promise.all(
        targetIds.map((id) => universityApi.disputeAttendance(id, reason))
      );
    }

    const idSet = new Set(targetIds.map(String));
    setRecords((prev) =>
      prev.map((rec) =>
        idSet.has(rec._id)
          ? {
              ...rec,
              approvalStatus: APPROVAL_STATUSES.DISPUTED,
              disputeReason: reason,
            }
          : rec
      )
    );
    setSelectedIds((prev) => prev.filter((id) => !idSet.has(String(id))));

    setActivityFeed((prev) => [
      {
        id: `act-disp-${Date.now()}`,
        title: `Flagged ${targetIds.length} Dispute${targetIds.length > 1 ? 's' : ''}`,
        detail: `${reason.slice(0, 44)}${reason.length > 44 ? '...' : ''} • Just now`,
        variant: 'disputed',
      },
      ...prev,
    ].slice(0, 6));

    setToast({
      id: `dispute-ok-${Date.now()}`,
      type: 'warning',
      title: `Dispute Recorded (${targetIds.length})`,
      message: 'Pending hours deducted and written to institutional AuditLog.',
    });
  };

  const handleExportCsv = () => {
    const csv = buildApprovalsCsvContent(filteredRecords);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `University-Batch-Approvals-${statusFilter}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const tabCounts = useMemo(
    () => ({
      Pending: kpis.pendingCount,
      Approved: kpis.approvedCount,
      Disputed: kpis.disputedCount,
      ALL: kpis.total,
    }),
    [kpis]
  );

  const qrRatePercent =
    kpis.total > 0
      ? Math.round(((kpis.total - kpis.manualOverrideCount) / kpis.total) * 100)
      : 100;

  return (
    <div className="space-y-6 pb-20">
      {/* Floating Feedback Toast */}
      {toast && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 pointer-events-none">
          <Toast toast={toast} onClose={() => setToast(null)} autoHideMs={5500} />
        </div>
      )}

      {/* ── Page Header & Action Controls ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight">
              Batch Approval Dashboard
            </h1>
            {usingDemoData ? (
              <Badge variant="neutral" size="sm">
                Demo Ledger
              </Badge>
            ) : (
              <Badge variant="primary" size="sm" dot>
                Live University Queue
              </Badge>
            )}
          </div>
          <p className="text-xs sm:text-sm text-surface-500 mt-1">
            Review student attendance records, batch approve hours via updateMany, or flag disputes to AuditLog.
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
            onClick={handleExportCsv}
            leftIcon={Download}
          >
            Export CSV
          </Button>

          <Link
            to="/admin/disputes"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-surface-200 hover:bg-surface-50 text-xs font-bold text-surface-700 transition-colors"
          >
            <Scale className="w-3.5 h-3.5 text-rose-600" />
            <span>Disputes Console</span>
          </Link>

          <Link
            to="/admin/analytics"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-xs transition-colors"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Approval Analytics</span>
          </Link>
        </div>
      </div>

      {/* ── 4 KPI Stat Cards (Matching UI/Html → Body-7.png) ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 sm:p-5 bg-white border border-surface-200/80 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>Pending Records</span>
            <Hourglass className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-surface-900 mt-2 tabular-nums">
            {kpis.pendingCount}
          </p>
        </Card>

        <Card className="p-4 sm:p-5 bg-white border border-surface-200/80 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>Approved Records</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-emerald-700 mt-2 tabular-nums">
            {kpis.approvedCount}
          </p>
        </Card>

        <Card className="p-4 sm:p-5 bg-white border border-surface-200/80 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>Hours Awaiting Approval</span>
            <Clock className="w-4 h-4 text-brand-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-surface-900 mt-2 tabular-nums">
            {kpis.pendingHours}
          </p>
        </Card>

        <Card className="p-4 sm:p-5 bg-white border border-surface-200/80 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-surface-500">
            <span>Manual Override Records</span>
            <ShieldAlert className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-surface-900 mt-2 tabular-nums">
            {kpis.manualOverrideCount}
          </p>
        </Card>
      </div>

      {/* ── Main 2-Column Workspace ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Batch Table & Checkboxes */}
        <div className="lg:col-span-8 space-y-4">
          <Card className="p-0 overflow-hidden border border-surface-200 rounded-2xl shadow-card bg-white">
            {/* Toolbar: Status Tabs + Search + Dropdown Filters */}
            <div className="p-4 sm:p-5 border-b border-surface-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {APPROVAL_STATUS_TABS.map((tab) => {
                    const active = statusFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setStatusFilter(tab.key)}
                        className={cn(
                          'px-3 py-1.5 rounded-full text-xs font-bold transition-colors',
                          active
                            ? 'bg-brand-600 text-white shadow-2xs'
                            : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
                        )}
                      >
                        {tab.label} ({tabCounts[tab.key] ?? 0})
                      </button>
                    );
                  })}
                </div>

                {selectionSummary.eligibleVisibleCount > 0 && (
                  <button
                    type="button"
                    onClick={handleToggleSelectAllVisible}
                    className="text-xs font-bold text-brand-600 hover:underline"
                  >
                    {selectionSummary.allEligibleVisibleSelected
                      ? 'Unselect Visible Pending'
                      : `Select All Pending (${selectionSummary.eligibleVisibleCount})`}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-6 relative">
                  <Search className="w-4 h-4 text-surface-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search student, reg #, event, or NGO..."
                    aria-label="Search attendance records"
                    className="w-full text-xs bg-surface-50 border border-surface-200 rounded-xl pl-9 pr-8 py-2.5 text-surface-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear table search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-700"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="sm:col-span-3">
                  <select
                    aria-label="Filter by verification method"
                    value={methodFilter}
                    onChange={(e) => setMethodFilter(e.target.value)}
                    className="w-full text-xs font-semibold bg-surface-50 border border-surface-200 rounded-xl px-3 py-2.5 text-surface-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    {METHOD_FILTERS.map((m) => (
                      <option key={m.key} value={m.key}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <select
                    aria-label="Filter by department"
                    value={departmentFilter}
                    onChange={(e) => setDepartmentFilter(e.target.value)}
                    className="w-full text-xs font-semibold bg-surface-50 border border-surface-200 rounded-xl px-3 py-2.5 text-surface-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    {departments.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept === 'ALL' ? 'All Departments' : dept}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Data Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-50/90 border-b border-surface-200 text-surface-500 font-bold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="p-3.5 w-10 text-center">
                      <input
                        ref={selectAllRef}
                        type="checkbox"
                        aria-label="Select all pending attendance records"
                        disabled={selectionSummary.eligibleVisibleCount === 0}
                        checked={selectionSummary.allEligibleVisibleSelected}
                        onChange={handleToggleSelectAllVisible}
                        className="w-4 h-4 rounded border-surface-300 text-brand-600 focus:ring-brand-500 disabled:opacity-40 cursor-pointer"
                      />
                    </th>
                    <th className="p-3.5">Student</th>
                    <th className="p-3.5">Event &amp; NGO</th>
                    <th className="p-3.5">Hours</th>
                    <th className="p-3.5">Method</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Dispute / Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-surface-100">
                  {loading ? (
                    [1, 2, 3, 4].map((row) => (
                      <tr key={row} className="animate-pulse">
                        <td colSpan={7} className="p-4">
                          <div className="h-6 bg-surface-100 rounded-lg" />
                        </td>
                      </tr>
                    ))
                  ) : filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-10 text-center text-surface-500 space-y-2">
                        <p className="text-sm font-bold text-surface-800">
                          No matching attendance records found
                        </p>
                        <p className="text-xs text-surface-400">
                          Adjust status tabs, verification method filters, or search text.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((rec) => {
                      const isPending = rec.approvalStatus === APPROVAL_STATUSES.PENDING;
                      const isSelected = selectedIds.includes(rec._id);

                      return (
                        <tr
                          key={rec._id}
                          className={cn(
                            'transition-colors',
                            isSelected ? 'bg-brand-50/50' : 'hover:bg-surface-50/80'
                          )}
                        >
                          <td className="p-3.5 text-center">
                            <input
                              type="checkbox"
                              aria-label={`Select attendance record for ${rec.studentName}`}
                              disabled={!isPending}
                              checked={isSelected}
                              onChange={() => toggleRowSelection(rec)}
                              className="w-4 h-4 rounded border-surface-300 text-brand-600 focus:ring-brand-500 disabled:opacity-35 cursor-pointer"
                            />
                          </td>

                          <td className="p-3.5">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center shrink-0">
                                {rec.studentInitials}
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-surface-900 truncate">
                                  {rec.studentName}
                                </p>
                                <p className="text-[11px] text-surface-400 truncate">
                                  {rec.registrationNumber} • {rec.department}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="p-3.5">
                            <p className="font-semibold text-surface-800 line-clamp-1">
                              {rec.eventTitle}
                            </p>
                            <p className="text-[11px] text-surface-400 line-clamp-1">
                              {rec.ngoName} • {rec.city}
                            </p>
                          </td>

                          <td className="p-3.5 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-brand-700">
                                {rec.verifiedHours} hrs
                              </span>
                              {rec.isDurationAnomaly && isPending && (
                                <AlertTriangle
                                  title="Manual hours deviate from scheduled duration"
                                  className="w-3.5 h-3.5 text-amber-500 shrink-0"
                                />
                              )}
                            </div>
                            <p className="text-[10px] text-surface-400">
                              Sched: {rec.scheduledHours}h
                            </p>
                          </td>

                          <td className="p-3.5 whitespace-nowrap">
                            {rec.method === 'manual_override' ? (
                              <Badge variant="warning" size="sm">
                                <FileEdit className="w-3 h-3 mr-1 inline" />
                                Manual Override
                              </Badge>
                            ) : (
                              <Badge variant="primary" size="sm">
                                <QrCode className="w-3 h-3 mr-1 inline" />
                                QR Scan
                              </Badge>
                            )}
                          </td>

                          <td className="p-3.5 whitespace-nowrap">
                            <Badge
                              variant={
                                rec.approvalStatus === APPROVAL_STATUSES.APPROVED
                                  ? 'success'
                                  : rec.approvalStatus === APPROVAL_STATUSES.DISPUTED
                                  ? 'danger'
                                  : 'warning'
                              }
                              size="sm"
                            >
                              {rec.approvalStatus}
                            </Badge>
                          </td>

                          <td className="p-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openDisputePopup([rec])}
                              className={cn(
                                'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-colors',
                                rec.isDurationAnomaly && isPending
                                  ? 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                                  : rec.approvalStatus === APPROVAL_STATUSES.DISPUTED
                                  ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                                  : 'bg-white border-surface-200 text-surface-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200'
                              )}
                            >
                              <Scale className="w-3 h-3" />
                              <span>
                                {isPending
                                  ? rec.isDurationAnomaly
                                    ? 'Review Flag'
                                    : 'Dispute'
                                  : 'Inspect'}
                              </span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Right 4 Columns: Verification Insights & Activity Feed */}
        <aside className="lg:col-span-4 space-y-5">
          {/* AI Verification Insights Card (Matching UI/Html → Body-7.png) */}
          <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-card space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <h2 className="text-base font-extrabold text-surface-900">
                Verification Insights
              </h2>
            </div>

            {flaggedAnomalies.length > 0 ? (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    {flaggedAnomalies.length} Manual Override{' '}
                    {flaggedAnomalies.length === 1 ? 'Anomaly' : 'Anomalies'} Flagged
                  </span>
                </p>
                <p className="text-[11px] leading-relaxed">
                  <strong>{flaggedAnomalies[0].studentName}</strong> logged{' '}
                  <strong>{flaggedAnomalies[0].verifiedHours} hrs</strong> manually vs scheduled{' '}
                  <strong>{flaggedAnomalies[0].scheduledHours} hrs</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => openDisputePopup([flaggedAnomalies[0]])}
                  className="px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-800 text-[11px] font-bold hover:bg-amber-100/70 transition-colors"
                >
                  Open Dispute Resolution Popup
                </button>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                <p className="font-bold">Zero Pending Duration Anomalies</p>
                <p className="text-[11px] mt-0.5">
                  All awaiting hours align within expected scheduled event windows.
                </p>
              </div>
            )}

            <div className="p-3.5 rounded-2xl bg-brand-50/70 border border-brand-100 text-xs text-surface-700 space-y-1">
              <p className="font-bold text-brand-800">QR + GPS Integrity Rate: {qrRatePercent}%</p>
              <p className="text-[11px] text-surface-600">
                Records verified via 30-second rotating TOTP &amp; 50m Haversine geofence can be safely batch-approved together.
              </p>
            </div>
          </Card>

          {/* Recent Activity Log Card */}
          <Card className="p-5 bg-white border border-surface-200 rounded-2xl shadow-card space-y-4">
            <h3 className="text-sm font-extrabold text-surface-900">Recent Activity</h3>

            <div className="space-y-3.5 relative before:absolute before:inset-y-1 before:left-1.5 before:w-0.5 before:bg-surface-200 pl-5">
              {activityFeed.map((item) => (
                <div key={item.id} className="relative space-y-0.5">
                  <span
                    className={cn(
                      'absolute -left-5 top-1 w-2.5 h-2.5 rounded-full ring-4 ring-white',
                      item.variant === 'approved'
                        ? 'bg-emerald-600'
                        : item.variant === 'disputed'
                        ? 'bg-rose-600'
                        : 'bg-surface-300'
                    )}
                  />
                  <p className="text-xs font-bold text-surface-900">{item.title}</p>
                  <p className="text-[11px] text-surface-500">{item.detail}</p>
                </div>
              ))}
            </div>
          </Card>
        </aside>
      </div>

      {/* ── Sticky Bottom Batch Action Bar ── */}
      {selectionSummary.selectedCount > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-3xl bg-brand-700 text-white rounded-2xl shadow-2xl border border-brand-500/40 px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <CheckCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold">
                {selectionSummary.selectedCount} Record
                {selectionSummary.selectedCount > 1 ? 's' : ''} Selected
              </p>
              <p className="text-xs text-brand-100">
                Total: <strong>{selectionSummary.totalSelectedHours} Verified Hours</strong>{' '}
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="underline ml-2 hover:text-white"
                >
                  Clear selection
                </button>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="danger"
              disabled={batchSubmitting}
              leftIcon={Scale}
              onClick={() =>
                openDisputePopup(
                  records.filter((r) => selectedIds.includes(r._id))
                )
              }
            >
              Dispute Selected
            </Button>

            <button
              type="button"
              disabled={batchSubmitting}
              onClick={() => executeBatchApprove(selectedIds)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-brand-50 text-brand-700 text-xs font-extrabold shadow-sm transition-colors disabled:opacity-50"
            >
              {batchSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              )}
              <span>{batchSubmitting ? 'Approving...' : 'Approve Selected'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ── Dispute Resolution Popup Modal (VT-FE-18) ── */}
      {disputeModalState.open && (
        <DisputeResolutionModal
          key={disputeModalState.key}
          records={disputeModalState.records}
          onClose={closeDisputePopup}
          onDisputeConfirm={handleConfirmDispute}
          onApproveSingle={(rec) => executeBatchApprove([rec._id])}
        />
      )}
    </div>
  );
};

export default AdminBatchApprovalPage;
