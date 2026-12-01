import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  RotateCw,
  ShieldCheck,
  AlertCircle,
  Check,
  Building2,
  Mail,
  MapPin,
  Hash,
  Globe,
  FileText,
  Loader2,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { REJECTION_REASONS } from '../../constants/verification';

export { REJECTION_REASONS };

export const DocumentPreviewModal = ({
  ngo,
  isOpen,
  onClose,
  onApprove,
  onReject,
  isProcessing = false,
}) => {
  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [selectedReason, setSelectedReason] = useState(REJECTION_REASONS[0]);
  const [customReason, setCustomReason] = useState('');

  // Handle escape key to close modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setZoomLevel(1);
      setRotation(0);
      setShowRejectForm(false);
      setCustomReason('');
    }
  }, [isOpen, ngo]);

  if (!isOpen || !ngo) return null;

  const docUrl = ngo.regDocUrl;
  const isPdf = docUrl?.toLowerCase().includes('.pdf');

  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev + 0.25, 2.5));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(prev - 0.25, 0.5));
  const handleRotate = () => setRotation((prev) => (prev + 90) % 360);

  const handleConfirmReject = () => {
    const finalReason = customReason.trim() ? customReason.trim() : selectedReason;
    onReject(ngo._id, finalReason);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-surface-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-surface-200 flex flex-col max-h-[92vh] overflow-hidden">
        {/* ── Modal Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-100 bg-surface-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center font-bold text-sm shrink-0">
              {ngo.organizationName?.slice(0, 2).toUpperCase() || 'NG'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base text-surface-900 truncate">
                  {ngo.organizationName}
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                    ngo.verificationStatus === 'Approved'
                      ? 'bg-emerald-100 text-emerald-800'
                      : ngo.verificationStatus === 'Rejected'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {ngo.verificationStatus || 'Pending'}
                </span>
              </div>
              <p className="text-xs text-surface-500">
                Registration No: <strong className="text-surface-700">{ngo.registrationNumber}</strong> • {ngo.city}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {docUrl && (
              <a
                href={docUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-xl text-surface-500 hover:text-surface-900 hover:bg-surface-100 transition-colors"
                title="Download Document"
              >
                <Download className="w-5 h-5" />
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-surface-400 hover:text-surface-900 hover:bg-surface-100 transition-colors"
              title="Close modal (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ── Modal Body: Split Document Viewer & Dossier ── */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-surface-200">
          {/* Document Viewer (7 Cols) */}
          <div className="lg:col-span-7 p-4 sm:p-6 bg-surface-100/50 flex flex-col justify-between min-h-[420px] max-h-[600px] overflow-hidden">
            {/* Controls Bar */}
            <div className="flex items-center justify-between pb-3 border-b border-surface-200/80 mb-3 text-xs">
              <span className="font-semibold text-surface-600 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-brand-600" />
                <span>Submitted Registration Document</span>
              </span>

              {docUrl && !isPdf && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleZoomOut}
                    className="p-1 rounded-md text-surface-600 hover:bg-surface-200"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="text-[11px] font-bold text-surface-500 px-1">
                    {Math.round(zoomLevel * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={handleZoomIn}
                    className="p-1 rounded-md text-surface-600 hover:bg-surface-200"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleRotate}
                    className="p-1 rounded-md text-surface-600 hover:bg-surface-200 ml-1"
                    title="Rotate 90deg"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Viewer Stage */}
            <div className="flex-1 overflow-auto rounded-2xl bg-white border border-surface-200/80 flex items-center justify-center p-2 relative shadow-inner">
              {docUrl ? (
                isPdf ? (
                  <iframe
                    src={docUrl}
                    title="Registration Document"
                    className="w-full h-full min-h-[380px] rounded-xl border-0"
                  />
                ) : (
                  <div className="overflow-auto max-h-[380px] w-full flex items-center justify-center">
                    <img
                      src={docUrl}
                      alt="NGO Registration Document"
                      style={{
                        transform: `scale(${zoomLevel}) rotate(${rotation}deg)`,
                        transition: 'transform 0.2s ease-out',
                      }}
                      className="max-w-full object-contain rounded-lg shadow-sm"
                    />
                  </div>
                )
              ) : (
                <div className="text-center p-8 space-y-2">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-surface-100 flex items-center justify-center text-surface-400">
                    <AlertCircle className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-surface-800">No Document Uploaded</h4>
                  <p className="text-xs text-surface-400 max-w-xs">
                    This organization registered but has not yet submitted an official registration certificate.
                  </p>
                </div>
              )}
            </div>

            {docUrl && (
              <div className="pt-3 flex items-center justify-between text-xs text-surface-500">
                <span>Secure Cloud File</span>
                <a
                  href={docUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-brand-600 hover:underline inline-flex items-center gap-1"
                >
                  <span>Open in Fullscreen Window</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>

          {/* Dossier & Actions (5 Cols) */}
          <div className="lg:col-span-5 p-6 flex flex-col justify-between space-y-6 bg-white overflow-y-auto">
            {/* Dossier Details */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-surface-400">
                Organization Dossier
              </h4>

              <div className="space-y-3 text-xs">
                <div className="flex items-start gap-2.5">
                  <Building2 className="w-4 h-4 text-surface-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-surface-400 text-[11px]">Official Entity Name</p>
                    <p className="font-bold text-surface-900">{ngo.organizationName}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Hash className="w-4 h-4 text-surface-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-surface-400 text-[11px]">Registration / NTN Number</p>
                    <p className="font-bold text-surface-900">{ngo.registrationNumber}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-surface-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-surface-400 text-[11px]">Official Contact Email</p>
                    <a
                      href={`mailto:${ngo.contactEmail}`}
                      className="font-bold text-brand-600 hover:underline"
                    >
                      {ngo.contactEmail}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-surface-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-surface-400 text-[11px]">Operating City</p>
                    <p className="font-bold text-surface-900">{ngo.city}</p>
                  </div>
                </div>

                {ngo.website && (
                  <div className="flex items-start gap-2.5">
                    <Globe className="w-4 h-4 text-surface-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-surface-400 text-[11px]">Official Website</p>
                      <a
                        href={ngo.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-brand-600 hover:underline inline-flex items-center gap-1"
                      >
                        <span className="truncate max-w-[200px]">{ngo.website}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Mission Summary */}
              {ngo.description && (
                <div className="pt-2">
                  <p className="text-surface-400 text-[11px] mb-1 font-semibold">Mission Statement:</p>
                  <p className="text-xs text-surface-600 bg-surface-50 p-3 rounded-xl border border-surface-200/80 leading-relaxed max-h-32 overflow-y-auto">
                    {ngo.description}
                  </p>
                </div>
              )}
            </div>

            {/* Rejection Form vs Actions */}
            {showRejectForm ? (
              <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-3 animate-in fade-in duration-150">
                <div className="flex items-center justify-between">
                  <h5 className="font-bold text-xs text-rose-900 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-rose-600" />
                    <span>Select Reason for Rejection</span>
                  </h5>
                  <button
                    type="button"
                    onClick={() => setShowRejectForm(false)}
                    className="text-[11px] font-bold text-surface-500 hover:text-surface-800"
                  >
                    Cancel
                  </button>
                </div>

                <div className="space-y-1.5">
                  {REJECTION_REASONS.map((reason) => (
                    <label
                      key={reason}
                      className="flex items-start gap-2 text-xs text-surface-700 cursor-pointer select-none"
                    >
                      <input
                        type="radio"
                        name="rejectionReason"
                        checked={selectedReason === reason}
                        onChange={() => {
                          setSelectedReason(reason);
                          setCustomReason('');
                        }}
                        className="w-3.5 h-3.5 mt-0.5 text-rose-600 focus:ring-rose-500 border-surface-300"
                      />
                      <span>{reason}</span>
                    </label>
                  ))}
                </div>

                <div>
                  <textarea
                    rows={2}
                    placeholder="Or enter custom feedback for the organization..."
                    value={customReason}
                    onChange={(e) => setCustomReason(e.target.value)}
                    className="w-full text-xs bg-white border border-rose-200 rounded-xl p-2.5 text-surface-800 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-rose-400"
                  />
                </div>

                <Button
                  variant="danger"
                  className="w-full py-2.5 font-bold text-xs shadow-sm"
                  onClick={handleConfirmReject}
                  isLoading={isProcessing}
                >
                  Confirm Rejection & Send Notice
                </Button>
              </div>
            ) : (
              /* Action Buttons */
              <div className="pt-4 border-t border-surface-100 space-y-2">
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    variant="danger"
                    className="py-2.5 text-xs font-bold"
                    leftIcon={X}
                    disabled={isProcessing}
                    onClick={() => setShowRejectForm(true)}
                  >
                    Reject Application
                  </Button>

                  <Button
                    variant="success"
                    className="py-2.5 text-xs font-bold shadow-sm"
                    leftIcon={Check}
                    isLoading={isProcessing}
                    onClick={() => onApprove(ngo._id)}
                  >
                    Approve Accreditation
                  </Button>
                </div>

                <p className="text-[10px] text-surface-400 text-center">
                  Approval triggers an automated verification confirmation email and grants instant event publishing permissions.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
