import React, { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { portfolioApi } from '../../api/portfolio';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import TranscriptQrScannerModal from '../../components/portfolio/TranscriptQrScannerModal';
import { cn } from '../../utils/cn';
import {
  VERIFY_STATES,
  DEMO_SAMPLE_VALID_ID,
  DEMO_SAMPLE_TAMPERED_ID,
  DEMO_VERIFIED_TRANSCRIPTS,
  extractTrackingIdFromQrInput,
  normalizeVerificationResponse,
  formatVerificationError,
} from '../../utils/transcriptVerification';
import {
  ShieldCheck,
  ShieldAlert,
  Search,
  QrCode,
  Award,
  CheckCircle2,
  XCircle,
  Printer,
  Copy,
  ArrowLeft,
  Building2,
  GraduationCap,
  Calendar,
  Loader2,
  Sparkles,
  FileCheck2,
} from 'lucide-react';

function formatIssuedDate(dateVal) {
  if (!dateVal) return 'Unknown';
  const parsed = new Date(dateVal);
  if (Number.isNaN(parsed.getTime())) return 'Unknown';
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export const PublicVerifyTranscriptPage = () => {
  const { trackingId: routeTrackingId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, getHomeRoute } = useAuth();

  const [inputQuery, setInputQuery] = useState(() => routeTrackingId || '');
  const [verifyResult, setVerifyResult] = useState(() => ({
    state: routeTrackingId ? VERIFY_STATES.LOADING : VERIFY_STATES.IDLE,
    isValid: false,
    statusLabel: '',
    title: '',
    subtitle: '',
    transcript: null,
  }));
  const [usedDemoData, setUsedDemoData] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const performVerification = useCallback(async (rawCandidate) => {
    const parsed = extractTrackingIdFromQrInput(rawCandidate);
    if (!parsed.valid) {
      setVerifyResult({
        state: VERIFY_STATES.ERROR,
        isValid: false,
        statusLabel: 'INVALID_INPUT',
        title: 'Invalid Tracking ID',
        subtitle: parsed.error,
        transcript: null,
      });
      return;
    }

    const cleanId = parsed.trackingId;
    setInputQuery(cleanId);
    setVerifyResult({
      state: VERIFY_STATES.LOADING,
      isValid: false,
      statusLabel: '',
      title: 'Verifying Cryptographic Seal...',
      subtitle: '',
      transcript: null,
    });

    try {
      const apiRes = await portfolioApi.verifyTranscript(cleanId);
      setUsedDemoData(false);
      setVerifyResult(normalizeVerificationResponse(apiRes, cleanId));
    } catch (err) {
      const demoMatch = DEMO_VERIFIED_TRANSCRIPTS[cleanId];
      if (demoMatch) {
        setUsedDemoData(true);
        setVerifyResult(normalizeVerificationResponse(demoMatch, cleanId));
      } else {
        setUsedDemoData(false);
        setVerifyResult(formatVerificationError(err, cleanId));
      }
    }
  }, []);

  // Auto-verify when opened via direct verification URL / QR code (/verify/:trackingId)
  useEffect(() => {
    if (!routeTrackingId) return undefined;
    let active = true;

    const runInitialLookup = async () => {
      const parsed = extractTrackingIdFromQrInput(routeTrackingId);
      if (!parsed.valid) {
        if (active) {
          setVerifyResult({
            state: VERIFY_STATES.ERROR,
            isValid: false,
            statusLabel: 'INVALID_INPUT',
            title: 'Invalid Tracking ID',
            subtitle: parsed.error,
            transcript: null,
          });
        }
        return;
      }

      const cleanId = parsed.trackingId;
      try {
        const apiRes = await portfolioApi.verifyTranscript(cleanId);
        if (active) {
          setUsedDemoData(false);
          setVerifyResult(normalizeVerificationResponse(apiRes, cleanId));
        }
      } catch (err) {
        if (!active) return;
        const demoMatch = DEMO_VERIFIED_TRANSCRIPTS[cleanId];
        if (demoMatch) {
          setUsedDemoData(true);
          setVerifyResult(normalizeVerificationResponse(demoMatch, cleanId));
        } else {
          setUsedDemoData(false);
          setVerifyResult(formatVerificationError(err, cleanId));
        }
      }
    };

    runInitialLookup();
    return () => {
      active = false;
    };
  }, [routeTrackingId]);

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const parsed = extractTrackingIdFromQrInput(inputQuery);
    if (parsed.valid && parsed.trackingId !== routeTrackingId) {
      navigate(`/verify/${encodeURIComponent(parsed.trackingId)}`);
    } else {
      performVerification(inputQuery);
    }
  };

  const handleQrDecoded = (decodedId) => {
    setInputQuery(decodedId);
    if (decodedId !== routeTrackingId) {
      navigate(`/verify/${encodeURIComponent(decodedId)}`);
    } else {
      performVerification(decodedId);
    }
  };

  const handleCopyShareLink = async () => {
    const targetId = verifyResult?.transcript?.trackingId || inputQuery.trim();
    if (!targetId) return;
    const shareUrl = `${window.location.origin}/verify/${encodeURIComponent(targetId)}`;
    try {
      await navigator.clipboard?.writeText(shareUrl);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2500);
    } catch {
      // ignore clipboard restriction
    }
  };

  const transcript = verifyResult.transcript;

  return (
    <div className="min-h-screen bg-surface-50 flex flex-col">
      {/* ── Public Registry Top Navigation Bar ── */}
      <header className="bg-white/90 backdrop-blur-md border-b border-surface-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center text-white font-black text-base shadow-sm">
              V
            </div>
            <div>
              <span className="font-extrabold text-base text-surface-900 tracking-tight block leading-none">
                Volun<span className="text-brand-600">Tech</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-surface-400">
                Public Credential Verifier
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              to={isAuthenticated ? getHomeRoute() : '/login'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-100 hover:bg-surface-200 text-xs font-bold text-surface-700 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isAuthenticated ? 'Back to Portal' : 'Sign In'}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* ── Main Verification Workspace ── */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        {/* Hero Search Card */}
        <Card className="p-6 sm:p-8 bg-white border border-surface-200 rounded-3xl shadow-card space-y-5">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>HMAC-SHA256 Public Transcript Registry</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 tracking-tight">
              Verify Volunteer Service Transcript
            </h1>
            <p className="text-xs sm:text-sm text-surface-500 leading-relaxed">
              Employers, university registrars, and accreditors can enter a Transcript Tracking UUID or scan a QR seal to verify authenticity instantly.
            </p>
          </div>

          <form onSubmit={handleFormSubmit} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-surface-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  placeholder="Enter Tracking ID (UUID or VT-2026-...) or paste verification URL"
                  aria-label="Transcript Tracking ID or Verification URL"
                  className="w-full text-sm bg-surface-50 border border-surface-200 rounded-2xl pl-10 pr-4 py-3 text-surface-900 font-mono placeholder:font-sans placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-colors"
                />
              </div>

              <div className="flex gap-2 shrink-0">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  leftIcon={QrCode}
                  onClick={() => setScannerOpen(true)}
                >
                  Scan QR
                </Button>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={verifyResult.state === VERIFY_STATES.LOADING}
                  leftIcon={verifyResult.state === VERIFY_STATES.LOADING ? Loader2 : ShieldCheck}
                >
                  {verifyResult.state === VERIFY_STATES.LOADING ? 'Verifying...' : 'Verify Transcript'}
                </Button>
              </div>
            </div>
          </form>

          {/* Reviewer Demo Sample Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px]">
            <span className="inline-flex items-center gap-1 text-surface-400 font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              <span>Try Sample Credential:</span>
            </span>
            <button
              type="button"
              onClick={() => handleQrDecoded(DEMO_SAMPLE_VALID_ID)}
              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 font-bold transition-colors"
            >
              Authentic Transcript ({DEMO_SAMPLE_VALID_ID.slice(0, 8)}…)
            </button>
            <button
              type="button"
              onClick={() => handleQrDecoded(DEMO_SAMPLE_TAMPERED_ID)}
              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold transition-colors"
            >
              Simulate Tampered Seal
            </button>
          </div>
        </Card>

        {/* ── Verification Outcome States ── */}
        {verifyResult.state === VERIFY_STATES.LOADING && (
          <Card className="p-10 text-center rounded-3xl border-surface-200 space-y-3">
            <Loader2 className="w-8 h-8 text-brand-600 animate-spin mx-auto" />
            <p className="text-sm font-bold text-surface-800">
              Validating cryptographic signature against VolunTech registry...
            </p>
          </Card>
        )}

        {(verifyResult.state === VERIFY_STATES.NOT_FOUND ||
          verifyResult.state === VERIFY_STATES.ERROR) && (
          <Card className="p-6 sm:p-8 rounded-3xl border-2 border-amber-200 bg-amber-50/40 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <XCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-extrabold text-surface-900">
                    {verifyResult.title}
                  </h2>
                  <Badge variant="warning" size="sm">
                    {verifyResult.statusLabel}
                  </Badge>
                </div>
                <p className="text-xs text-surface-600 leading-relaxed">
                  {verifyResult.subtitle}
                </p>
              </div>
            </div>
          </Card>
        )}

        {verifyResult.state === VERIFY_STATES.TAMPERED && transcript && (
          <Card className="p-6 sm:p-8 rounded-3xl border-2 border-rose-300 bg-rose-50/60 space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold text-rose-900">
                    {verifyResult.title}
                  </h2>
                  <Badge variant="danger" size="sm">
                    {verifyResult.statusLabel}
                  </Badge>
                </div>
                <p className="text-xs text-rose-800 leading-relaxed">
                  {verifyResult.subtitle}
                </p>
                <p className="text-[11px] font-mono text-rose-700 pt-1">
                  Inspected Tracking ID: {transcript.trackingId}
                </p>
              </div>
            </div>
          </Card>
        )}

        {verifyResult.state === VERIFY_STATES.VERIFIED && transcript && (
          <div className="space-y-5">
            {/* Cryptographic Authenticity Banner */}
            <Card className="p-5 sm:p-6 rounded-3xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-50 to-teal-50/70">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold text-emerald-950">
                        {verifyResult.title}
                      </h2>
                      <Badge variant="success" size="sm">
                        {verifyResult.statusLabel}
                      </Badge>
                      {usedDemoData && (
                        <Badge variant="neutral" size="sm">
                          Demo Credential
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-emerald-800 mt-1">
                      {verifyResult.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 print:hidden">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    leftIcon={Copy}
                    onClick={handleCopyShareLink}
                  >
                    {copiedNotice ? 'Copied URL!' : 'Copy Link'}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    leftIcon={Printer}
                    onClick={() => window.print()}
                  >
                    Print
                  </Button>
                </div>
              </div>
            </Card>

            {/* Student Academic Credential & Verified Hours Sheet */}
            <Card className="p-6 sm:p-8 bg-white border border-surface-200 rounded-3xl shadow-card space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-surface-100">
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-surface-400">
                    Certified Student Volunteer
                  </p>
                  <h3 className="text-2xl font-black text-surface-900">
                    {transcript.studentName}
                  </h3>
                  <p className="text-xs font-semibold text-surface-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="inline-flex items-center gap-1">
                      <GraduationCap className="w-3.5 h-3.5 text-brand-600" />
                      <span>{transcript.department}</span>
                    </span>
                    <span>•</span>
                    <span>{transcript.universityName}</span>
                  </p>
                </div>

                <div className="px-5 py-3.5 rounded-2xl bg-brand-50 border border-brand-100 text-center shrink-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                    Total Approved Hours
                  </p>
                  <p className="text-3xl font-black text-brand-700 tabular-nums mt-0.5">
                    {transcript.totalApprovedHours}h
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-surface-50 border border-surface-200/80">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-surface-400">
                    Registration No
                  </p>
                  <p className="font-mono font-bold text-surface-900 mt-1">
                    {transcript.registrationNumber}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-surface-50 border border-surface-200/80">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-surface-400">
                    Tracking UUID
                  </p>
                  <p className="font-mono font-bold text-surface-900 mt-1 truncate" title={transcript.trackingId}>
                    {transcript.trackingId}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-surface-50 border border-surface-200/80">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-surface-400">
                    Issued Date
                  </p>
                  <p className="font-bold text-surface-900 mt-1">
                    {formatIssuedDate(transcript.issuedAt)}
                  </p>
                </div>
              </div>

              {/* Milestone Badges Earned */}
              <div className="space-y-2.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-surface-500 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-brand-600" />
                  <span>Milestone Badges on Record</span>
                </p>

                {transcript.badges.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {transcript.badges.map((badge, idx) => (
                      <div
                        key={`${badge.name}-${idx}`}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900"
                      >
                        <FileCheck2 className="w-3.5 h-3.5 text-amber-600" />
                        <span>
                          {badge.name} Impact ({badge.hoursThreshold}h)
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-surface-500">
                    No milestone tier unlocked at time of transcript issuance.
                  </p>
                )}
              </div>

              {/* Verified Engagements Table */}
              <div className="space-y-2.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-surface-500">
                  Verified Volunteering Engagements ({transcript.verifiedEventsCount})
                </p>

                <div className="overflow-x-auto rounded-2xl border border-surface-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-surface-50 border-b border-surface-200 text-surface-500 font-bold uppercase tracking-wider text-[11px]">
                      <tr>
                        <th className="p-3.5">Event Title</th>
                        <th className="p-3.5">Partner NGO</th>
                        <th className="p-3.5">Completed</th>
                        <th className="p-3.5 text-right">Verified Hours</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-100">
                      {transcript.verifiedEvents.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="p-6 text-center text-surface-500">
                            No individual completed events attached to this summary snapshot.
                          </td>
                        </tr>
                      ) : (
                        transcript.verifiedEvents.map((ev, idx) => (
                          <tr key={`${ev.title}-${idx}`} className="hover:bg-surface-50/70">
                            <td className="p-3.5 font-bold text-surface-900">{ev.title}</td>
                            <td className="p-3.5 text-surface-600">
                              <span className="inline-flex items-center gap-1.5">
                                <Building2 className="w-3.5 h-3.5 text-surface-400" />
                                <span>{ev.organizationName}</span>
                              </span>
                            </td>
                            <td className="p-3.5 text-surface-500">
                              <span className="inline-flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-surface-400" />
                                <span>{formatIssuedDate(ev.completedAt)}</span>
                              </span>
                            </td>
                            <td className="p-3.5 text-right font-extrabold text-brand-700 tabular-nums">
                              {Number(ev.hoursAwarded).toFixed(1)} hrs
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </Card>
          </div>
        )}
      </main>

      {/* QR Scanner Modal */}
      {scannerOpen && (
        <TranscriptQrScannerModal
          onClose={() => setScannerOpen(false)}
          onQrDecoded={handleQrDecoded}
        />
      )}
    </div>
  );
};

export default PublicVerifyTranscriptPage;
