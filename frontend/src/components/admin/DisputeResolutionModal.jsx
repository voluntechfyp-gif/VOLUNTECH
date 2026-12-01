import React, { useState, useEffect, useRef } from 'react';
import {
  Scale,
  AlertTriangle,
  CheckCircle2,
  X,
  Clock,
  MapPin,
  ShieldAlert,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';
import {
  APPROVAL_STATUSES,
  PRESET_DISPUTE_REASONS,
  validateDisputeForm,
} from '../../utils/batchApproval';

/**
 * Reusable University Admin Dispute Resolution Popup (VT-FE-18)
 * Inspects single-record GPS/manual override metadata or flags batch records
 * as Disputed with a mandatory AuditLog reason, or approves validated pending hours.
 */
export const DisputeResolutionModal = ({
  records = [],
  onClose,
  onDisputeConfirm,
  onApproveSingle,
}) => {
  const isBatchMode = records.length > 1;
  const primaryRecord = records[0] || null;
  const totalHours = Number(
    records.reduce((sum, r) => sum + (Number(r.verifiedHours) || 0), 0).toFixed(1)
  );

  const [reason, setReason] = useState(() => primaryRecord?.disputeReason || '');
  const [formError, setFormError] = useState(null);
  const [submittingMode, setSubmittingMode] = useState(null); // 'dispute' | 'approve' | null

  const reasonInputRef = useRef(null);

  useEffect(() => {
    const focusTimer = setTimeout(() => {
      reasonInputRef.current?.focus();
    }, 30);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !submittingMode) {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, submittingMode]);

  if (!primaryRecord) return null;

  const canApproveDirectly =
    !isBatchMode &&
    primaryRecord.approvalStatus === APPROVAL_STATUSES.PENDING &&
    typeof onApproveSingle === 'function';

  const handleDisputeSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    const targetIds = records.map((r) => r._id);
    const validation = validateDisputeForm({ targetIds, reason });
    if (!validation.valid) {
      setFormError(validation.errors.reason || validation.errors.targetIds);
      return;
    }

    setSubmittingMode('dispute');
    try {
      await onDisputeConfirm?.(targetIds, validation.cleanedReason);
      onClose?.();
    } catch (err) {
      setFormError(err?.message || 'Failed to flag attendance record(s) as disputed.');
    } finally {
      setSubmittingMode(null);
    }
  };

  const handleApproveClick = async () => {
    if (!canApproveDirectly) return;
    setFormError(null);
    setSubmittingMode('approve');
    try {
      await onApproveSingle?.(primaryRecord);
      onClose?.();
    } catch (err) {
      setFormError(err?.message || 'Unable to approve attendance record.');
    } finally {
      setSubmittingMode(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dispute-resolution-modal-title"
      onClick={() => {
        if (!submittingMode) onClose?.();
      }}
      className="fixed inset-0 z-50 bg-surface-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[92vh] bg-white rounded-3xl border border-surface-200 shadow-2xl flex flex-col overflow-hidden animate-scale-pop"
      >
        {/* ── Modal Header ── */}
        <div className="px-5 sm:px-6 py-4 border-b border-surface-100 bg-rose-50/40 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Scale className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="dispute-resolution-modal-title"
                  className="text-base sm:text-lg font-extrabold text-surface-900"
                >
                  {isBatchMode
                    ? `Dispute Resolution (${records.length} Records)`
                    : 'Attendance Dispute & Verification Popup'}
                </h2>
                <Badge variant="danger" size="sm">
                  AuditLog Required
                </Badge>
              </div>
              <p className="text-xs text-surface-500 mt-0.5 truncate">
                {isBatchMode
                  ? `${totalHours} combined verified hours selected across ${records.length} attendance logs`
                  : `${primaryRecord.studentName} (${primaryRecord.registrationNumber}) • ${primaryRecord.eventTitle}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(submittingMode)}
            aria-label="Close dispute resolution popup"
            className="p-2 rounded-xl border border-surface-200 bg-white hover:bg-surface-50 text-surface-500 hover:text-surface-800 transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── Verification Context Summary ── */}
        <div className="px-5 sm:px-6 py-4 space-y-3 overflow-y-auto">
          {!isBatchMode ? (
            <div className="space-y-3">
              {/* Anomaly Warning Banner if Override Deviates */}
              {primaryRecord.isDurationAnomaly && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Duration Deviation Detected</p>
                    <p className="mt-0.5 text-[11px]">
                      Logged <strong>{primaryRecord.verifiedHours} hrs</strong> via manual override vs scheduled shift of <strong>{primaryRecord.scheduledHours} hrs</strong>.
                    </p>
                  </div>
                </div>
              )}

              {/* Telemetry Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-surface-50 border border-surface-200/80">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-surface-400">
                    Verification Method
                  </p>
                  <p className="font-bold text-surface-900 mt-1">
                    {primaryRecord.methodLabel}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-surface-50 border border-surface-200/80">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-surface-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Logged Hours</span>
                  </p>
                  <p className="font-bold text-brand-700 mt-1">
                    {primaryRecord.verifiedHours} hrs{' '}
                    <span className="text-surface-400 font-medium">
                      (sched. {primaryRecord.scheduledHours}h)
                    </span>
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-surface-50 border border-surface-200/80">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-surface-400 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    <span>GPS Evidence</span>
                  </p>
                  <p className="font-bold text-surface-900 mt-1">
                    {primaryRecord.distanceMeters !== null
                      ? `${primaryRecord.distanceMeters}m away (±${primaryRecord.accuracy ?? '?'}m)`
                      : 'No GPS Telemetry'}
                  </p>
                </div>
              </div>

              {/* NGO Manual Override Statement */}
              {primaryRecord.manualOverrideReason && (
                <div className="p-3 rounded-xl bg-surface-50 border border-surface-200 text-xs space-y-1">
                  <p className="text-[11px] font-bold text-surface-600">
                    NGO Coordinator Override Reason:
                  </p>
                  <p className="italic text-surface-700">
                    &ldquo;{primaryRecord.manualOverrideReason}&rdquo;
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-surface-50 border border-surface-200 space-y-2 max-h-36 overflow-y-auto text-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-surface-500">
                Targeted Pending Records
              </p>
              <div className="flex flex-wrap gap-1.5">
                {records.map((rec) => (
                  <span
                    key={rec._id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-surface-200 text-[11px] font-semibold text-surface-800"
                  >
                    <span>{rec.studentName}</span>
                    <span className="text-brand-600 font-bold">{rec.verifiedHours}h</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Dispute Form */}
          <form id="dispute-resolution-form" onSubmit={handleDisputeSubmit} className="space-y-3 pt-1">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-surface-500 mb-1.5">
                Quick Dispute Templates
              </p>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_DISPUTE_REASONS.map((preset) => (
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
                        ? 'bg-rose-50 border-rose-300 text-rose-700'
                        : 'bg-surface-50 border-surface-200 text-surface-600 hover:bg-surface-100'
                    )}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="dispute-reason-textarea"
                  className="text-xs font-bold text-surface-700"
                >
                  Official Dispute / Audit Reason
                </label>
                <span className="text-[11px] text-surface-400">
                  {reason.trim().length}/300
                </span>
              </div>
              <textarea
                ref={reasonInputRef}
                id="dispute-reason-textarea"
                rows={3}
                maxLength={300}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="State findings from GPS coordinates, shift logs, or NGO confirmation..."
                className="w-full text-xs bg-white border border-surface-200 rounded-xl p-3 text-surface-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="flex items-center gap-2 text-[11px] text-surface-500 bg-surface-50 px-3 py-2 rounded-xl border border-surface-200/70">
              <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0" />
              <span>
                Flagging deducts <strong>{totalHours} pending hrs</strong> from student portfolios and writes an immutable entry to AuditLog.
              </span>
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
          </form>
        </div>

        {/* ── Modal Footer Actions ── */}
        <div className="px-5 sm:px-6 py-4 border-t border-surface-100 bg-surface-50/70 flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={Boolean(submittingMode)}
            onClick={onClose}
          >
            Cancel
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            {canApproveDirectly && (
              <Button
                type="button"
                variant="success"
                size="sm"
                disabled={Boolean(submittingMode)}
                onClick={handleApproveClick}
                leftIcon={submittingMode === 'approve' ? Loader2 : CheckCircle2}
              >
                {submittingMode === 'approve' ? 'Approving...' : 'Validate & Approve Hours'}
              </Button>
            )}

            <Button
              type="submit"
              form="dispute-resolution-form"
              variant="danger"
              size="sm"
              disabled={Boolean(submittingMode)}
              leftIcon={submittingMode === 'dispute' ? Loader2 : Scale}
            >
              {submittingMode === 'dispute'
                ? 'Flagging Dispute...'
                : isBatchMode
                ? `Flag ${records.length} as Disputed`
                : 'Flag as Disputed'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DisputeResolutionModal;
