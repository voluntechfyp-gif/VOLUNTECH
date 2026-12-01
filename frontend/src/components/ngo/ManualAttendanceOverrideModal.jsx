import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  UserCheck,
  Mail,
  X,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldAlert,
  RefreshCw,
  Loader2,
  Users,
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';
import {
  OVERRIDE_ACTIONS,
  ATTENDEE_STATUSES,
  PRESET_OVERRIDE_REASONS,
  formatAttendeeInitials,
  filterAttendeesByQuery,
  computeRosterCounts,
  validateManualOverrideForm,
} from '../../utils/manualOverride';

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: ATTENDEE_STATUSES.PENDING, label: 'Pending' },
  { key: ATTENDEE_STATUSES.PRESENT, label: 'Present' },
  { key: ATTENDEE_STATUSES.COMPLETED, label: 'Completed' },
];

/**
 * Reusable NGO Manual Attendance Override Modal (VT-FE-16)
 * Provides live attendee lookup by name/email/code, status filtering,
 * one-click "Mark Present" selection, and audit-logged override confirmation.
 */
export const ManualAttendanceOverrideModal = ({
  onClose,
  event,
  roster = [],
  initialSearch = '',
  initialSelectedId = null,
  onSubmitOverride,
  onRefreshRoster,
  rosterRefreshing = false,
}) => {
  const initialAttendee = useMemo(
    () => roster.find((item) => (item.studentId || item._id) === initialSelectedId) || null,
    [roster, initialSelectedId]
  );

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState(initialSelectedId);
  const [action, setAction] = useState(() =>
    initialAttendee?.status === ATTENDEE_STATUSES.PRESENT
      ? OVERRIDE_ACTIONS.COMPLETE
      : OVERRIDE_ACTIONS.CHECK_IN
  );
  const [reason, setReason] = useState('');
  const [verifiedHours, setVerifiedHours] = useState(() =>
    String(event?.hoursAwarded ?? 4)
  );
  const [formError, setFormError] = useState(null);
  const [modalFeedback, setModalFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const searchInputRef = useRef(null);
  const reasonInputRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 30);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, submitting]);

  const counts = useMemo(() => computeRosterCounts(roster), [roster]);

  const filteredAttendees = useMemo(
    () => filterAttendeesByQuery(roster, searchQuery, statusFilter),
    [roster, searchQuery, statusFilter]
  );

  const selectedAttendee = useMemo(
    () => roster.find((item) => (item.studentId || item._id) === selectedId) || null,
    [roster, selectedId]
  );

  const handleSelectAttendee = (attendee, suggestedAction) => {
    const id = attendee.studentId || attendee._id;
    setSelectedId(id);
    setAction(
      suggestedAction ||
        (attendee.status === ATTENDEE_STATUSES.PRESENT
          ? OVERRIDE_ACTIONS.COMPLETE
          : OVERRIDE_ACTIONS.CHECK_IN)
    );
    setFormError(null);
    setModalFeedback(null);

    setTimeout(() => {
      reasonInputRef.current?.focus();
    }, 30);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    setModalFeedback(null);

    const validation = validateManualOverrideForm({
      studentId: selectedId,
      action,
      reason,
      verifiedHours,
      defaultHours: event?.hoursAwarded ?? 1,
    });

    if (!validation.valid) {
      const firstErr =
        validation.errors.studentId ||
        validation.errors.reason ||
        validation.errors.verifiedHours;
      setFormError(firstErr);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitOverride?.(validation.payload, selectedAttendee);
      setModalFeedback({
        type: 'success',
        message: `${selectedAttendee?.name || 'Attendee'} marked ${
          validation.payload.action === OVERRIDE_ACTIONS.CHECK_IN ? 'Present' : 'Completed'
        } and logged to AuditLog.`,
      });
      setSelectedId(null);
      setReason('');
    } catch (err) {
      setFormError(
        err?.message || 'Unable to apply manual attendance override. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const requiresHours =
    action === OVERRIDE_ACTIONS.COMPLETE || action === OVERRIDE_ACTIONS.CHECK_OUT;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-override-modal-title"
      onClick={() => {
        if (!submitting) onClose?.();
      }}
      className="fixed inset-0 z-50 bg-surface-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] bg-white rounded-3xl border border-surface-200 shadow-2xl flex flex-col overflow-hidden animate-scale-pop"
      >
        {/* ── Modal Header ── */}
        <div className="px-5 sm:px-6 py-4 border-b border-surface-100 bg-surface-50/70 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="manual-override-modal-title"
                  className="text-base sm:text-lg font-extrabold text-surface-900"
                >
                  Manual Attendance Override
                </h2>
                <Badge variant="warning" size="sm">
                  Audit Logged
                </Badge>
              </div>
              <p className="text-xs text-surface-500 mt-0.5 truncate">
                {event?.title || 'Active Volunteering Event'} • Accepted RSVP Roster Lookup
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onRefreshRoster && (
              <button
                type="button"
                onClick={onRefreshRoster}
                disabled={rosterRefreshing || submitting}
                title="Refresh accepted roster"
                className="p-2 rounded-xl border border-surface-200 bg-white hover:bg-surface-50 text-surface-600 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={cn('w-4 h-4', rosterRefreshing && 'animate-spin text-brand-600')} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              aria-label="Close manual override modal"
              className="p-2 rounded-xl border border-surface-200 bg-white hover:bg-surface-50 text-surface-500 hover:text-surface-800 transition-colors disabled:opacity-50"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ── Attendee Lookup Input & Status Filter Pills ── */}
        <div className="px-5 sm:px-6 pt-4 pb-3 border-b border-surface-100 space-y-3 bg-white">
          <div className="relative">
            <Search className="w-4 h-4 text-surface-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search attendee by full name, student email, or volunteer ID..."
              aria-label="Search attendee by name or email"
              className="w-full text-sm bg-surface-50 border border-surface-200 rounded-xl pl-10 pr-9 py-2.5 text-surface-900 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear attendee search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {STATUS_TABS.map((tab) => {
                const countKey = tab.key.toLowerCase();
                const tabCount = counts[countKey] ?? 0;
                const isActive = statusFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={cn(
                      'px-3 py-1 rounded-full text-xs font-bold transition-colors',
                      isActive
                        ? 'bg-brand-600 text-white shadow-2xs'
                        : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
                    )}
                  >
                    {tab.label} ({tabCount})
                  </button>
                );
              })}
            </div>

            <span className="text-[11px] font-medium text-surface-400">
              Showing {filteredAttendees.length} of {roster.length}
            </span>
          </div>

          {modalFeedback && (
            <div
              role="status"
              className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 font-semibold"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{modalFeedback.message}</span>
            </div>
          )}
        </div>

        {/* ── Scrollable Attendee Lookup Results ── */}
        <div className="flex-1 min-h-[180px] max-h-[280px] overflow-y-auto px-5 sm:px-6 divide-y divide-surface-100 bg-white">
          {filteredAttendees.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-surface-100 text-surface-400 flex items-center justify-center mx-auto">
                <Users className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-surface-700">
                No matching attendees found
              </p>
              <p className="text-xs text-surface-400 max-w-sm mx-auto">
                Only volunteers with an Accepted RSVP for this event are eligible for manual attendance override.
              </p>
            </div>
          ) : (
            filteredAttendees.map((attendee) => {
              const id = attendee.studentId || attendee._id;
              const isSelected = id === selectedId;
              const isPresent = attendee.status === ATTENDEE_STATUSES.PRESENT;
              const isCompleted = attendee.status === ATTENDEE_STATUSES.COMPLETED;

              return (
                <div
                  key={id}
                  onClick={() => handleSelectAttendee(attendee)}
                  className={cn(
                    'py-3 px-2 -mx-2 rounded-xl cursor-pointer flex items-center justify-between gap-3 transition-colors',
                    isSelected
                      ? 'bg-brand-50/75 ring-1 ring-brand-200'
                      : 'hover:bg-surface-50'
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={cn(
                        'w-9 h-9 rounded-full font-bold text-xs flex items-center justify-center shrink-0',
                        isSelected
                          ? 'bg-brand-600 text-white'
                          : 'bg-brand-100 text-brand-700'
                      )}
                    >
                      {formatAttendeeInitials(attendee.name)}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-bold text-surface-900 truncate">
                          {attendee.name}
                        </p>
                        <span className="text-[10px] font-mono font-semibold text-surface-400 bg-surface-100 px-1.5 py-0.5 rounded-md">
                          {attendee.code}
                        </span>
                        {attendee.method === 'manual_override' && (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded-md">
                            manual_override
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-surface-500 flex items-center gap-1.5 mt-0.5 truncate">
                        <Mail className="w-3 h-3 text-surface-400 shrink-0" />
                        <span className="truncate">
                          {attendee.email || 'Email not provided on profile'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Badge
                      variant={
                        isPresent ? 'success' : isCompleted ? 'info' : 'neutral'
                      }
                      size="sm"
                    >
                      {attendee.status}
                    </Badge>

                    {!isPresent && !isCompleted ? (
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectAttendee(attendee, OVERRIDE_ACTIONS.CHECK_IN)
                        }
                        className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-2xs transition-colors"
                      >
                        Mark Present
                      </button>
                    ) : isPresent ? (
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectAttendee(attendee, OVERRIDE_ACTIONS.COMPLETE)
                        }
                        className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition-colors"
                      >
                        Complete Shift
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectAttendee(attendee, OVERRIDE_ACTIONS.CHECK_IN)
                        }
                        className="px-2.5 py-1.5 rounded-xl bg-surface-100 hover:bg-surface-200 text-surface-700 text-[11px] font-bold transition-colors"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* ── Audit-Logged Confirmation Panel ── */}
        <form
          onSubmit={handleSubmit}
          className="px-5 sm:px-6 py-4 border-t border-surface-200 bg-surface-50/90 space-y-3"
        >
          {!selectedAttendee ? (
            <div className="flex items-center justify-between gap-3 text-xs text-surface-500">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  Click <strong className="text-surface-800">Mark Present</strong> on any accepted volunteer above to record an audit-logged override.
                </span>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={onClose}>
                Close
              </Button>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
                <div className="text-xs">
                  <span className="text-surface-500 font-semibold">Selected Attendee: </span>
                  <span className="font-extrabold text-surface-900">
                    {selectedAttendee.name}
                  </span>
                  {selectedAttendee.email && (
                    <span className="text-surface-500"> ({selectedAttendee.email})</span>
                  )}
                </div>

                {/* Action Mode Selector */}
                <div className="inline-flex rounded-xl bg-white border border-surface-200 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setAction(OVERRIDE_ACTIONS.CHECK_IN)}
                    className={cn(
                      'px-2.5 py-1 rounded-lg transition-colors',
                      action === OVERRIDE_ACTIONS.CHECK_IN
                        ? 'bg-brand-600 text-white'
                        : 'text-surface-600 hover:text-surface-900'
                    )}
                  >
                    Mark Present
                  </button>
                  <button
                    type="button"
                    onClick={() => setAction(OVERRIDE_ACTIONS.COMPLETE)}
                    className={cn(
                      'px-2.5 py-1 rounded-lg transition-colors',
                      action === OVERRIDE_ACTIONS.COMPLETE
                        ? 'bg-brand-600 text-white'
                        : 'text-surface-600 hover:text-surface-900'
                    )}
                  >
                    Complete + Hours
                  </button>
                </div>
              </div>

              {/* Preset Reasons */}
              <div className="flex flex-wrap gap-1.5">
                {PRESET_OVERRIDE_REASONS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setReason(preset);
                      setFormError(null);
                    }}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors text-left',
                      reason === preset
                        ? 'bg-brand-50 border-brand-300 text-brand-700'
                        : 'bg-white border-surface-200 text-surface-600 hover:bg-surface-100'
                    )}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className={cn('grid gap-3', requiresHours ? 'sm:grid-cols-4' : 'grid-cols-1')}>
                <div className={requiresHours ? 'sm:col-span-3' : ''}>
                  <label
                    htmlFor="override-reason-input"
                    className="block text-[11px] font-bold text-surface-600 mb-1"
                  >
                    Audit Trail Reason (Required)
                  </label>
                  <input
                    ref={reasonInputRef}
                    id="override-reason-input"
                    type="text"
                    value={reason}
                    onChange={(e) => {
                      setReason(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    maxLength={300}
                    placeholder="Explain why manual override is being recorded..."
                    className="w-full text-xs bg-white border border-surface-200 rounded-xl px-3 py-2 text-surface-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                {requiresHours && (
                  <div>
                    <label
                      htmlFor="override-hours-input"
                      className="flex items-center gap-1 text-[11px] font-bold text-surface-600 mb-1"
                    >
                      <Clock className="w-3 h-3 text-brand-600" />
                      <span>Verified Hours</span>
                    </label>
                    <input
                      id="override-hours-input"
                      type="number"
                      min="0"
                      max="24"
                      step="0.5"
                      value={verifiedHours}
                      onChange={(e) => setVerifiedHours(e.target.value)}
                      className="w-full text-xs bg-white border border-surface-200 rounded-xl px-3 py-2 text-surface-900 font-bold focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                )}
              </div>

              {formError && (
                <div
                  role="alert"
                  className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={submitting}
                  onClick={() => {
                    setSelectedId(null);
                    setFormError(null);
                  }}
                >
                  Cancel Selection
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={submitting}
                  leftIcon={submitting ? Loader2 : UserCheck}
                >
                  {submitting
                    ? 'Recording Override...'
                    : action === OVERRIDE_ACTIONS.CHECK_IN
                    ? 'Mark Present'
                    : 'Save Override & Hours'}
                </Button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
};

export default ManualAttendanceOverrideModal;
