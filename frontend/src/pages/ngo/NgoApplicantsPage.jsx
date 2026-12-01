import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { eventsApi } from '../../api/events';
import { rsvpApi } from '../../api/rsvp';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import {
  Users,
  Search,
  ChevronDown,
  Check,
  X,
  Download,
  Lock,
  BadgeCheck,
  GraduationCap,
  Bot,
  CheckCircle2,
  AlertCircle,
  ClipboardCheck,
  MoreVertical,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import {
  RSVP_STATUS_META,
  DEMO_NGO_MANAGED_EVENTS,
  DEMO_APPLICANTS_LIST,
  normalizeApplicantRecord,
  filterApplicants,
  computeApplicantStats,
  computeUniversityBreakdown,
  applyApplicantDecision,
  buildApplicantsCsv,
} from '../../utils/rsvpManagement';

export const NgoApplicantsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryEventId = searchParams.get('eventId');

  // Event selection state
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(queryEventId || '');
  const [usingDemoData, setUsingDemoData] = useState(false);

  // Applicants state
  const [applicants, setApplicants] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingApplicants, setLoadingApplicants] = useState(false);

  // Filters & batch selection
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedIds, setSelectedIds] = useState([]);
  const [processingId, setProcessingId] = useState(null);
  const [batchProcessing, setBatchProcessing] = useState(false);
  const [banner, setBanner] = useState(null); // { type: 'success' | 'error' | 'info', message }

  // 1. Load NGO's Events to populate selector
  useEffect(() => {
    let active = true;
    const loadEvents = async () => {
      setLoadingEvents(true);
      try {
        const res = await eventsApi.getEvents({ limit: 50 });
        const list = res?.data?.events || [];
        if (active && res?.success && list.length > 0) {
          setEvents(list);
          setUsingDemoData(false);
          const initialId =
            queryEventId && list.some((e) => e._id === queryEventId)
              ? queryEventId
              : list[0]._id;
          setSelectedEventId(initialId);
          return;
        }
      } catch {
        // Fallback to demo NGO events
      }

      if (active) {
        setEvents(DEMO_NGO_MANAGED_EVENTS);
        setUsingDemoData(true);
        const initialId =
          queryEventId && DEMO_NGO_MANAGED_EVENTS.some((e) => e._id === queryEventId)
            ? queryEventId
            : DEMO_NGO_MANAGED_EVENTS[0]._id;
        setSelectedEventId(initialId);
      }
      if (active) setLoadingEvents(false);
    };

    loadEvents().finally(() => {
      if (active) setLoadingEvents(false);
    });
    return () => {
      active = false;
    };
  }, [queryEventId]);

  const activeEvent = useMemo(
    () => events.find((ev) => ev._id === selectedEventId) || events[0] || DEMO_NGO_MANAGED_EVENTS[0],
    [events, selectedEventId]
  );

  // 2. Load Applicants for selected event asynchronously
  useEffect(() => {
    if (!selectedEventId) return;
    let active = true;

    const fetchApplicants = async () => {
      try {
        if (!usingDemoData) {
          const res = await rsvpApi.getApplicants(selectedEventId);
          if (active && res?.success && Array.isArray(res.data)) {
            setApplicants(res.data.map(normalizeApplicantRecord));
            setSelectedIds([]);
            setLoadingApplicants(false);
            return;
          }
        }
      } catch {
        // Fall back to demo applicants if unauthenticated or owner mismatch in preview
      }

      if (active) {
        const demoFiltered = DEMO_APPLICANTS_LIST.filter(
          (a) => a.eventId === selectedEventId || selectedEventId === 'demo-evt-10'
        );
        setApplicants(
          (demoFiltered.length > 0 ? demoFiltered : DEMO_APPLICANTS_LIST).map(normalizeApplicantRecord)
        );
        setSelectedIds([]);
        setLoadingApplicants(false);
      }
    };

    fetchApplicants();
    return () => {
      active = false;
    };
  }, [selectedEventId, usingDemoData]);

  // Derived data & stats
  const filteredApplicants = useMemo(
    () => filterApplicants(applicants, { searchQuery, statusFilter }),
    [applicants, searchQuery, statusFilter]
  );

  const stats = useMemo(
    () => computeApplicantStats(applicants, activeEvent),
    [applicants, activeEvent]
  );

  const universityBreakdown = useMemo(
    () => computeUniversityBreakdown(applicants),
    [applicants]
  );

  const selectablePendingIds = useMemo(
    () =>
      filteredApplicants
        .filter((a) => a.status === 'Pending')
        .map((a) => a._id),
    [filteredApplicants]
  );

  const allPendingSelected =
    selectablePendingIds.length > 0 &&
    selectablePendingIds.every((id) => selectedIds.includes(id));

  // Toggle row checkboxes
  const toggleSelectRow = (rsvpId) => {
    setSelectedIds((prev) =>
      prev.includes(rsvpId) ? prev.filter((id) => id !== rsvpId) : [...prev, rsvpId]
    );
  };

  const toggleSelectAllPending = () => {
    if (allPendingSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(selectablePendingIds);
    }
  };

  // Single Approve / Reject action (calls PATCH /api/v1/rsvp/:eventId/respond/:rsvpId)
  const handleDecision = async (applicant, decisionStatus) => {
    setProcessingId(applicant._id);
    setBanner(null);

    try {
      if (!usingDemoData) {
        await rsvpApi.respondToApplicant(activeEvent._id, applicant._id, decisionStatus);
      }

      const { updatedList, capacityDelta } = applyApplicantDecision(
        applicants,
        applicant._id,
        decisionStatus
      );
      setApplicants(updatedList);
      setSelectedIds((prev) => prev.filter((id) => id !== applicant._id));

      if (capacityDelta !== 0) {
        setEvents((prev) =>
          prev.map((ev) =>
            ev._id === activeEvent._id
              ? {
                  ...ev,
                  currentVolunteers: Math.max(0, (ev.currentVolunteers || 0) + capacityDelta),
                }
              : ev
          )
        );
      }

      setBanner({
        type: 'success',
        message: `${applicant.studentName} marked as ${
          decisionStatus === 'Accepted' ? 'Approved' : 'Rejected'
        }.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        message: err?.message || `Failed to update status for ${applicant.studentName}.`,
      });
    } finally {
      setProcessingId(null);
    }
  };

  // Bulk Approve Selected action
  const handleBatchApprove = async () => {
    if (selectedIds.length === 0) return;
    setBatchProcessing(true);
    setBanner(null);

    let workingList = applicants;
    let totalDelta = 0;
    let approvedCount = 0;

    try {
      for (const rsvpId of selectedIds) {
        if (!usingDemoData) {
          await rsvpApi.respondToApplicant(activeEvent._id, rsvpId, 'Accepted');
        }
        const { updatedList, capacityDelta } = applyApplicantDecision(
          workingList,
          rsvpId,
          'Accepted'
        );
        workingList = updatedList;
        totalDelta += capacityDelta;
        approvedCount++;
      }

      setApplicants(workingList);
      setSelectedIds([]);
      if (totalDelta !== 0) {
        setEvents((prev) =>
          prev.map((ev) =>
            ev._id === activeEvent._id
              ? { ...ev, currentVolunteers: Math.max(0, (ev.currentVolunteers || 0) + totalDelta) }
              : ev
          )
        );
      }

      setBanner({
        type: 'success',
        message: `Batch approved ${approvedCount} volunteer application${
          approvedCount === 1 ? '' : 's'
        }.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        message: err?.message || 'Some selected applications could not be approved.',
      });
    } finally {
      setBatchProcessing(false);
    }
  };

  // CSV Export Download
  const handleExportCsv = () => {
    const csvContent = buildApplicantsCsv(filteredApplicants, activeEvent?.title || 'Event');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeTitle = (activeEvent?.title || 'Applicants').replace(/[^a-zA-Z0-9_-]/g, '_');
    link.setAttribute('download', `Applicants-${safeTitle}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* ── Top Title & Event Switcher (Matches UI/Manage Event Applications.png) ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0 mt-0.5">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight">
              Manage Event Applicants
            </h1>
            <p className="text-xs sm:text-sm text-surface-500 mt-0.5">
              Review volunteer applications and manage participant approvals.
            </p>
          </div>
        </div>

        {/* Select Active Event */}
        <div className="relative w-full sm:w-auto sm:min-w-[240px]">
          <select
            aria-label="Select event"
            disabled={loadingEvents}
            value={selectedEventId}
            onChange={(e) => {
              setLoadingApplicants(true);
              setSelectedEventId(e.target.value);
              setSearchParams({ eventId: e.target.value });
            }}
            className="w-full appearance-none text-xs font-bold bg-white border border-surface-200 rounded-xl pl-3.5 pr-9 py-2.5 text-surface-800 shadow-2xs focus:outline-none focus:ring-2 focus:ring-brand-500"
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

      {/* Feedback Banner */}
      {banner && (
        <div
          className={cn(
            'px-4 py-3 rounded-xl border flex items-center justify-between text-xs sm:text-sm shadow-2xs',
            banner.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          )}
        >
          <div className="flex items-center gap-2">
            {banner.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span className="font-semibold">{banner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="opacity-60 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Main 2-Column Grid (Matches UI/Manage Event Applications.png) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ============================================================= */}
        {/* LEFT COLUMN (8/12): Capacity Summary, Filter Bar & Table      */}
        {/* ============================================================= */}
        <div className="lg:col-span-8 space-y-5">
          {/* Event Capacity Summary Card */}
          <Card className="p-5 sm:p-6 shadow-card space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-lg sm:text-xl font-extrabold text-brand-600">
                {activeEvent?.title || 'Selected Volunteering Event'}
              </h2>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold w-fit">
                <Lock className="w-3 h-3" />
                <span>Restricted Event (Manual Approval)</span>
              </span>
            </div>

            {/* Capacity Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-surface-500 font-medium">Capacity</span>
                <span className="font-bold text-brand-600">
                  {stats.filledDisplay} / {stats.maxCapacity} Filled
                </span>
              </div>
              <div className="w-full h-2.5 bg-surface-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand-600 rounded-full transition-all duration-300"
                  style={{ width: `${stats.fillPercent}%` }}
                />
              </div>
            </div>

            {/* 4 Metric Columns: MAX, APPROVED, PENDING, REMAINING */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-surface-100 text-center">
              <div className="py-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-surface-400">
                  Max
                </p>
                <p className="text-xl font-black text-surface-900 mt-0.5">{stats.maxCapacity}</p>
              </div>
              <div className="py-1 sm:border-l border-surface-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-surface-400">
                  Approved
                </p>
                <p className="text-xl font-black text-emerald-600 mt-0.5">
                  {stats.approvedCount}
                </p>
              </div>
              <div className="py-1 sm:border-l border-surface-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-surface-400">
                  Pending
                </p>
                <p className="text-xl font-black text-amber-500 mt-0.5">{stats.pendingCount}</p>
              </div>
              <div className="py-1 sm:border-l border-surface-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-surface-400">
                  Remaining
                </p>
                <p className="text-xl font-black text-brand-600 mt-0.5">{stats.remaining}</p>
              </div>
            </div>
          </Card>

          {/* Search, Status Filter & Bulk Action Card */}
          <Card className="p-4 shadow-card space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-surface-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search applicants by name, university, or skill..."
                  className="w-full text-xs bg-surface-50 border border-surface-200 rounded-xl pl-9 pr-3 py-2.5 text-surface-800 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white"
                />
              </div>

              <div className="relative min-w-[145px]">
                <select
                  aria-label="Filter applicant status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full appearance-none text-xs font-semibold bg-surface-50 border border-surface-200 rounded-xl pl-3.5 pr-8 py-2.5 text-surface-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="All">Status: All</option>
                  <option value="Pending">Status: Pending</option>
                  <option value="Accepted">Status: Approved</option>
                  <option value="Rejected">Status: Rejected</option>
                  <option value="Withdrawn">Status: Withdrawn</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-surface-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleBatchApprove}
                  disabled={selectedIds.length === 0 || batchProcessing}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shadow-2xs transition-colors inline-flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>
                    Approve Selected
                    {selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={filteredApplicants.length === 0}
                  className="px-4 py-2 rounded-xl bg-surface-100 hover:bg-surface-200 disabled:opacity-50 text-surface-700 text-xs font-bold transition-colors inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>

              {selectablePendingIds.length > 0 && (
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-surface-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allPendingSelected}
                    onChange={toggleSelectAllPending}
                    className="w-4 h-4 rounded border-surface-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>Select all pending ({selectablePendingIds.length})</span>
                </label>
              )}
            </div>
          </Card>

          {/* Applicant Review Table / Rows */}
          <div className="space-y-3">
            {loadingApplicants ? (
              <Card className="p-8 text-center text-xs text-surface-500">
                Loading event applicants...
              </Card>
            ) : filteredApplicants.length === 0 ? (
              <Card className="p-8 text-center space-y-2">
                <Users className="w-8 h-8 text-surface-300 mx-auto" />
                <p className="text-sm font-bold text-surface-800">No applicants found</p>
                <p className="text-xs text-surface-500">
                  Adjust your status filter or search query to view applications.
                </p>
              </Card>
            ) : (
              filteredApplicants.map((applicant) => {
                const statusMeta =
                  RSVP_STATUS_META[applicant.status] || RSVP_STATUS_META.Pending;
                const isSelected = selectedIds.includes(applicant._id);
                const isBusy = processingId === applicant._id;

                return (
                  <Card
                    key={applicant._id}
                    className={cn(
                      'p-4 sm:p-5 transition-all',
                      isSelected && 'ring-2 ring-brand-500 bg-brand-50/15'
                    )}
                  >
                    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                      {/* Left: Checkbox + Avatar + Name + Status */}
                      <div className="flex items-start gap-3.5 min-w-0 sm:min-w-[200px]">
                        <input
                          type="checkbox"
                          disabled={applicant.status !== 'Pending'}
                          checked={isSelected}
                          onChange={() => toggleSelectRow(applicant._id)}
                          aria-label={`Select ${applicant.studentName}`}
                          className="mt-2.5 w-4 h-4 rounded border-surface-300 text-brand-600 focus:ring-brand-500 disabled:opacity-30"
                        />

                        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-brand-500 to-indigo-600 text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-xs">
                          {applicant.studentName
                            .split(' ')
                            .slice(0, 2)
                            .map((n) => n.charAt(0))
                            .join('')}
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-sm font-extrabold text-surface-900">
                              {applicant.studentName}
                            </h3>
                            <BadgeCheck className="w-4 h-4 text-brand-600 shrink-0" />
                          </div>
                          <Badge variant={statusMeta.badgeVariant} size="sm">
                            {statusMeta.label}
                          </Badge>
                        </div>
                      </div>

                      {/* Middle: University + AI Skill Match Bar */}
                      <div className="flex-1 space-y-2 min-w-0 sm:min-w-[220px]">
                        <div className="text-xs">
                          <p className="font-bold text-surface-800 flex items-center gap-1.5">
                            <GraduationCap className="w-3.5 h-3.5 text-surface-400 shrink-0" />
                            <span>{applicant.universityName}</span>
                          </p>
                          <p className="text-[11px] text-surface-500 mt-0.5">
                            {applicant.department} • {applicant.graduationYear}
                          </p>
                        </div>

                        {/* AI Skill Match Box matching mockup */}
                        <div className="p-2.5 rounded-xl bg-surface-50 border border-surface-200/70 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-surface-700">AI Skill Match</span>
                            <span className="font-extrabold text-emerald-600">
                              {applicant.aiMatchPercent}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-surface-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 rounded-full"
                              style={{ width: `${applicant.aiMatchPercent}%` }}
                            />
                          </div>
                          <p className="text-[11px] text-surface-500 truncate">
                            Has: {applicant.matchedSkills.join(', ')}
                          </p>
                        </div>
                      </div>

                      {/* Right Metrics + Approve / Reject Actions */}
                      <div className="flex flex-col sm:flex-row xl:flex-col items-start sm:items-center xl:items-end justify-between gap-3 shrink-0">
                        {/* Mini Metrics Row */}
                        <div className="flex items-center gap-4 text-xs">
                          <div>
                            <p className="font-extrabold text-surface-900">
                              {applicant.eventsCount}
                            </p>
                            <p className="text-[10px] text-surface-400">Events</p>
                          </div>
                          <div>
                            <p className="font-extrabold text-surface-900">
                              {applicant.verifiedHours}h
                            </p>
                            <p className="text-[10px] text-surface-400">Verified</p>
                          </div>
                          <div>
                            <p className="font-extrabold text-emerald-600">
                              {applicant.attendanceRate}%
                            </p>
                            <p className="text-[10px] text-surface-400">Attend.</p>
                          </div>
                        </div>

                        {/* Approve / Reject Action Buttons */}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy || applicant.status === 'Accepted'}
                            onClick={() => handleDecision(applicant, 'Accepted')}
                            className={cn(
                              'px-3.5 py-2 rounded-xl text-xs font-bold transition-colors shadow-2xs',
                              applicant.status === 'Accepted'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                                : 'bg-brand-600 hover:bg-brand-700 text-white disabled:opacity-50'
                            )}
                          >
                            {applicant.status === 'Accepted' ? 'Approved ✓' : 'Approve'}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy || applicant.status === 'Rejected'}
                            onClick={() => handleDecision(applicant, 'Rejected')}
                            className={cn(
                              'px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors',
                              applicant.status === 'Rejected'
                                ? 'bg-rose-50 text-rose-700 border-rose-200 cursor-default'
                                : 'bg-white hover:bg-rose-50 text-surface-700 hover:text-rose-700 border-surface-200 hover:border-rose-200 disabled:opacity-50'
                            )}
                          >
                            {applicant.status === 'Rejected' ? 'Rejected' : 'Reject'}
                          </button>

                          <Link
                            to={`/ngo/attendance?eventId=${activeEvent?._id}`}
                            title="Open Event Attendance Controls"
                            className="p-2 rounded-xl border border-surface-200 text-surface-400 hover:text-surface-700 hover:bg-surface-50"
                          >
                            <MoreVertical className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        </div>

        {/* ============================================================= */}
        {/* RIGHT INSIGHTS SIDEBAR (4/12 — Matches UI Mockup)             */}
        {/* ============================================================= */}
        <aside className="lg:col-span-4 space-y-5">
          {/* AI Insight Card */}
          <Card className="p-5 border-t-4 border-t-brand-600 shadow-card relative overflow-hidden">
            <Bot className="w-12 h-12 text-brand-100 absolute right-3 top-3 pointer-events-none" />
            <h3 className="text-sm font-extrabold text-surface-900">AI Insight</h3>
            <p className="text-xs text-surface-600 mt-2 leading-relaxed relative z-10">
              We recommend prioritizing applicants with high AI skill match scores and strong historical attendance to maximize session completion reliability.
            </p>
          </Card>

          {/* University Breakdown Card */}
          <Card className="p-5 shadow-card space-y-3">
            <h3 className="text-sm font-extrabold text-surface-900">University Breakdown</h3>
            <div className="space-y-2.5 text-xs">
              {universityBreakdown.length === 0 ? (
                <p className="text-surface-400">No active applicant campuses yet.</p>
              ) : (
                universityBreakdown.map((item) => (
                  <div key={item.university} className="flex items-center justify-between">
                    <span className="text-surface-700 font-medium truncate pr-2">
                      {item.university}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 font-extrabold">
                      {item.count}
                    </span>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Attendance Rate Preview Card */}
          <Card className="p-5 shadow-card space-y-3.5">
            <h3 className="text-sm font-extrabold text-surface-900">Attendance</h3>
            <div className="space-y-3">
              {applicants.slice(0, 3).map((app) => (
                <div key={app._id} className="flex items-center gap-2.5 text-xs">
                  <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 font-bold text-[11px] flex items-center justify-center shrink-0">
                    {app.studentName.charAt(0)}
                  </div>
                  <span className="w-14 truncate font-medium text-surface-700">
                    {app.studentName.split(' ')[0]}
                  </span>
                  <div className="flex-1 h-1.5 bg-surface-100 rounded-full overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full',
                        app.attendanceRate >= 90 ? 'bg-emerald-500' : 'bg-amber-500'
                      )}
                      style={{ width: `${app.attendanceRate}%` }}
                    />
                  </div>
                  <span
                    className={cn(
                      'font-bold w-8 text-right',
                      app.attendanceRate >= 90 ? 'text-emerald-600' : 'text-amber-600'
                    )}
                  >
                    {app.attendanceRate}%
                  </span>
                </div>
              ))}
            </div>

            <Link
              to="/ngo/attendance"
              className="w-full py-2.5 px-4 rounded-xl bg-surface-100 hover:bg-surface-200 text-surface-800 text-xs font-bold flex items-center justify-center gap-2 transition-colors mt-2"
            >
              <ClipboardCheck className="w-4 h-4 text-surface-600" />
              <span>View Full Attendance</span>
            </Link>
          </Card>
        </aside>
      </div>
    </div>
  );
};

export default NgoApplicantsPage;
