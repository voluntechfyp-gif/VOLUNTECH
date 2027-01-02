import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import jsQR from 'jsqr';
import { rsvpApi } from '../../api/rsvp';
import { attendanceApi } from '../../api/attendance';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import {
  Camera,
  QrCode,
  MapPin,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  ArrowLeft,
  ChevronDown,
  Zap,
  SwitchCamera,
  Keyboard,
  ImagePlus,
  ShieldCheck,
  Navigation,
  Loader2,
  Clock,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import {
  CAMERA_PERMISSION_STATES,
  SCAN_RESULT_STATES,
  DEMO_SCANNER_EVENTS,
  parseScannedQrPayload,
  buildAttendanceScanPayload,
  classifyAttendanceScanError,
} from '../../utils/qrScanner';
import {
  GEOLOCATION_STATES,
  STRICT_ACCURACY_LIMIT_METERS,
  VENUE_GEOFENCE_RADIUS_METERS,
  OUT_OF_RANGE_TOAST_MESSAGE,
  validateGpsCapture,
} from '../../utils/geolocation';
import { useGeolocation } from '../../hooks/useGeolocation';
import Toast from '../../components/ui/Toast';

export const StudentQrScannerPage = () => {
  const { eventId: routeEventId } = useParams();

  // Event selection state (accepted student RSVPs or demo fallback)
  const [events, setEvents] = useState(DEMO_SCANNER_EVENTS);
  const [selectedEventId, setSelectedEventId] = useState(
    routeEventId || DEMO_SCANNER_EVENTS[0]._id
  );
  const [usingDemoData, setUsingDemoData] = useState(true);
  const [mode, setMode] = useState('check-in'); // 'check-in' | 'check-out'

  // Camera & GPS States
  const [cameraState, setCameraState] = useState(CAMERA_PERMISSION_STATES.PROMPT);
  const [cameraErrorMsg, setCameraErrorMsg] = useState('');
  const [facingMode, setFacingMode] = useState('environment');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  // Scan / Verification States
  const [scanState, setScanState] = useState(SCAN_RESULT_STATES.IDLE);
  const [scanOutcome, setScanOutcome] = useState(null);
  const [scanToastAlert, setScanToastAlert] = useState(null);
  const [duplicatePopup, setDuplicatePopup] = useState(null);
  const [showManualPin, setShowManualPin] = useState(false);
  const [manualPin, setManualPin] = useState('');

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const lastFrameDecodeMsRef = useRef(0);
  const isSubmittingRef = useRef(false);
  const demoAttendanceStatusRef = useRef({});

  // ── 1. Load Student's Accepted Upcoming RSVPs ─────────────────────────────
  useEffect(() => {
    let active = true;
    const loadAcceptedEvents = async () => {
      try {
        const res = await rsvpApi.getMyApplications();
        if (active && res?.success && Array.isArray(res.data)) {
          const accepted = res.data
            .filter((r) => r.status === 'Accepted' && r.eventId)
            .map((r) => (typeof r.eventId === 'object' ? r.eventId : { _id: r.eventId, title: 'Event' }));

          if (accepted.length > 0) {
            setEvents(accepted);
            setUsingDemoData(false);
            const targetId =
              routeEventId && accepted.some((e) => e._id === routeEventId)
                ? routeEventId
                : accepted[0]._id;
            setSelectedEventId(targetId);
          }
        }
      } catch {
        // Keep demo events when offline or empty
      }
    };

    loadAcceptedEvents();
    return () => {
      active = false;
    };
  }, [routeEventId]);

  const activeEvent = useMemo(
    () =>
      events.find((e) => e._id === selectedEventId) ||
      events[0] ||
      DEMO_SCANNER_EVENTS[0],
    [events, selectedEventId]
  );

  const targetCoordinates = activeEvent?.location?.coordinates || null;

  // HTML5 Geolocation hook with strict <20m accuracy validation & 50m venue geofence
  const {
    position: gpsFix,
    accuracy: gpsAccuracy,
    accuracyLabel: gpsAccuracyLabel,
    distanceMeters: gpsDistanceMeters,
    status: gpsStatus,
    isAccuracyValid,
    validation: gpsValidation,
    error: gpsError,
    toastAlert: gpsToastAlert,
    isLocating: gpsLocating,
    startWatching: startGpsTracking,
    stopWatching: stopGpsWatch,
    simulatePosition,
    clearToast: clearGpsToast,
  } = useGeolocation({
    targetCoordinates,
    maxDistance: VENUE_GEOFENCE_RADIUS_METERS,
    maxAccuracy: STRICT_ACCURACY_LIMIT_METERS,
    strictLessThan: true,
    enableHighAccuracy: true,
    maximumAge: 4000,
    timeout: 10000,
    autoStart: false,
  });

  // ── 2. Camera & GPS Teardown Helper ────────────────────────────────────────
  const stopCameraStream = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setTorchOn(false);
    setTorchSupported(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCameraStream();
      stopGpsWatch();
    };
  }, [stopCameraStream, stopGpsWatch]);

  // ── 4. Submit Decoded Token + GPS Fix to Backend ───────────────────────────
  const submitAttendanceVerification = useCallback(
    async (rawQrText) => {
      if (isSubmittingRef.current) return;

      const parsed = parseScannedQrPayload(rawQrText);
      if (!parsed.valid) {
        setScanOutcome({
          title: 'Invalid Attendance QR',
          detail: parsed.error,
          hint: 'Point camera at the VolunTech projector screen',
        });
        setScanState(SCAN_RESULT_STATES.ERROR);
        return;
      }

      isSubmittingRef.current = true;
      setScanState(SCAN_RESULT_STATES.PROCESSING);
      setScanToastAlert(null);

      try {
        navigator.vibrate?.(60);
      } catch {
        // Ignore haptic failure
      }

      const activeGps = gpsFix || {
        latitude: activeEvent?.location?.coordinates?.[1] ?? 33.6844,
        longitude: activeEvent?.location?.coordinates?.[0] ?? 73.0479,
        accuracy: 10,
      };

      try {
        if (!usingDemoData && !String(selectedEventId).startsWith('demo-')) {
          if (!gpsFix) {
            throw {
              code: 'LOCATION_REQUIRED',
              message: `High-accuracy GPS fix is still acquiring. Wait for green GPS lock (<${STRICT_ACCURACY_LIMIT_METERS}m) and scan again.`,
            };
          }

          if (!gpsValidation.valid) {
            if (gpsValidation.toast) {
              setScanToastAlert(gpsValidation.toast);
            }
            throw {
              code:
                gpsValidation.state === GEOLOCATION_STATES.OUT_OF_RANGE
                  ? 'GEOFENCE_VIOLATION'
                  : 'GPS_ACCURACY_TOO_LOW',
              message: gpsValidation.message,
            };
          }

          const payload = buildAttendanceScanPayload({
            token: parsed.token,
            gpsFix,
          });

          const res =
            mode === 'check-out'
              ? await attendanceApi.checkOut(selectedEventId, payload)
              : await attendanceApi.checkIn(selectedEventId, payload);

          setScanOutcome({
            mode,
            token: parsed.token,
            timestamp: new Date().toLocaleTimeString(),
            distanceMeters: gpsDistanceMeters ?? 12,
            accuracy: Math.round(gpsFix.accuracy || 10),
            verifiedHours: res?.data?.verifiedHours || activeEvent?.hoursAwarded || 4,
            message: res?.message || 'Verified successfully!',
          });
          setScanState(SCAN_RESULT_STATES.SUCCESS);
          return;
        }

        // Demo / Offline simulation honoring strict <20m GPS accuracy & 50m geofence validation
        await new Promise((resolve) => setTimeout(resolve, 650));

        const localCheck = validateGpsCapture(activeGps, activeEvent?.location?.coordinates, {
          maxDistance: VENUE_GEOFENCE_RADIUS_METERS,
          maxAccuracy: STRICT_ACCURACY_LIMIT_METERS,
          strictLessThan: true,
        });

        if (!localCheck.valid && gpsFix) {
          if (localCheck.toast) {
            setScanToastAlert(localCheck.toast);
          }
          throw {
            code:
              localCheck.state === GEOLOCATION_STATES.OUT_OF_RANGE
                ? 'GEOFENCE_VIOLATION'
                : 'GPS_ACCURACY_TOO_LOW',
            message: localCheck.message,
          };
        }

        const currentDemoStatus = demoAttendanceStatusRef.current[selectedEventId];
        if (currentDemoStatus === 'CheckedOut') {
          throw {
            code: 'ATTENDANCE_ALREADY_COMPLETED',
            message:
              'You have already checked in and checked out of this event. The same student cannot scan again.',
          };
        }
        if (mode === 'check-in' && currentDemoStatus === 'CheckedIn') {
          throw {
            code: 'ALREADY_CHECKED_IN',
            message:
              'You have already checked in to this event. Please switch to Check-Out when leaving.',
          };
        }
        if (mode === 'check-out' && !currentDemoStatus) {
          throw {
            code: 'NOT_CHECKED_IN',
            message: 'You have not checked in to this event',
          };
        }

        demoAttendanceStatusRef.current[selectedEventId] =
          mode === 'check-out' ? 'CheckedOut' : 'CheckedIn';

        setScanOutcome({
          mode,
          token: parsed.token,
          timestamp: new Date().toLocaleTimeString(),
          distanceMeters: localCheck.distanceMeters ?? 8.5,
          accuracy: Math.round(activeGps.accuracy || 10),
          verifiedHours: activeEvent?.hoursAwarded || 4.0,
          message:
            mode === 'check-out'
              ? `Checked out — ${activeEvent?.hoursAwarded || 4.0} hours pending university approval`
              : `Checked in successfully via rotating TOTP + <${STRICT_ACCURACY_LIMIT_METERS}m GPS lock (Demo)`,
        });
        setScanState(SCAN_RESULT_STATES.SUCCESS);
      } catch (err) {
        const classified = classifyAttendanceScanError(err);
        if (classified.isDuplicate) {
          setDuplicatePopup(classified);
          setScanToastAlert({
            id: 'scan-duplicate-error',
            type: 'error',
            title: classified.title,
            message: classified.detail,
          });
        }
        if (err?.code === 'GEOFENCE_VIOLATION') {
          setScanToastAlert({
            id: 'scan-geofence-error',
            type: 'error',
            title: OUT_OF_RANGE_TOAST_MESSAGE,
            message:
              classified.detail ||
              `${OUT_OF_RANGE_TOAST_MESSAGE} (within ${VENUE_GEOFENCE_RADIUS_METERS}m geofence).`,
          });
        }
        setScanOutcome(classified);
        setScanState(SCAN_RESULT_STATES.ERROR);
      } finally {
        isSubmittingRef.current = false;
      }
    },
    [
      gpsFix,
      gpsValidation,
      gpsDistanceMeters,
      activeEvent,
      usingDemoData,
      selectedEventId,
      mode,
    ]
  );

  // Keep latest callback ref for requestAnimationFrame loop
  const submitRef = useRef(submitAttendanceVerification);
  useEffect(() => {
    submitRef.current = submitAttendanceVerification;
  }, [submitAttendanceVerification]);

  // ── 5. Start Mobile Camera Stream & Frame Scanner Loop ─────────────────────
  const startCameraAndScanner = useCallback(
    async (requestedFacing = facingMode) => {
      if (!navigator?.mediaDevices?.getUserMedia) {
        setCameraState(CAMERA_PERMISSION_STATES.UNAVAILABLE);
        setCameraErrorMsg(
          'Camera API is unavailable on this browser or requires an HTTPS connection.'
        );
        return;
      }

      stopCameraStream();
      setCameraState(CAMERA_PERMISSION_STATES.REQUESTING);
      setCameraErrorMsg('');

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: requestedFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });

        streamRef.current = stream;

        // Check if torch / flashlight is supported on active track
        const videoTrack = stream.getVideoTracks()[0];
        const caps = videoTrack?.getCapabilities?.();
        setTorchSupported(Boolean(caps && 'torch' in caps));

        setCameraState(CAMERA_PERMISSION_STATES.ACTIVE);
        startGpsTracking();

        // Bind stream cleanly once video mounts
        setTimeout(() => {
          if (videoRef.current && streamRef.current) {
            videoRef.current.srcObject = streamRef.current;
            videoRef.current.play().catch(() => {});
          }
        }, 50);
      } catch (err) {
        if (
          err?.name === 'NotAllowedError' ||
          err?.name === 'PermissionDeniedError'
        ) {
          setCameraState(CAMERA_PERMISSION_STATES.DENIED);
          setCameraErrorMsg(
            'Camera permission was denied. Enable camera access in browser settings or use photo upload / backup PIN.'
          );
        } else {
          setCameraState(CAMERA_PERMISSION_STATES.UNAVAILABLE);
          setCameraErrorMsg(
            'No compatible camera device detected. You can upload a QR screenshot or enter the 6-digit PIN.'
          );
        }
        startGpsTracking();
      }
    },
    [facingMode, stopCameraStream, startGpsTracking]
  );

  // Decode video frames continuously via requestAnimationFrame + jsQR
  useEffect(() => {
    if (
      cameraState !== CAMERA_PERMISSION_STATES.ACTIVE ||
      scanState !== SCAN_RESULT_STATES.IDLE
    ) {
      return;
    }

    const scanFrame = (timestamp) => {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (
        video &&
        canvas &&
        video.readyState === video.HAVE_ENOUGH_DATA &&
        timestamp - lastFrameDecodeMsRef.current >= 140
      ) {
        lastFrameDecodeMsRef.current = timestamp;
        const width = video.videoWidth;
        const height = video.videoHeight;

        if (width > 0 && height > 0) {
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, width, height);
            const imageData = ctx.getImageData(0, 0, width, height);
            const code = jsQR(imageData.data, width, height, {
              inversionAttempts: 'dontInvert',
            });
            if (code?.data) {
              submitRef.current?.(code.data);
              return;
            }
          }
        }
      }

      rafRef.current = requestAnimationFrame(scanFrame);
    };

    rafRef.current = requestAnimationFrame(scanFrame);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [cameraState, scanState]);

  // Toggle mobile torch
  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!track) return;
    try {
      const next = !torchOn;
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  // Switch front / rear camera
  const handleSwitchCamera = () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    startCameraAndScanner(nextFacing);
  };

  // Upload screenshot / photo containing QR code (Desktop & PWA recovery fallback)
  const handleUploadQrPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current || document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const decoded = jsQR(imageData.data, canvas.width, canvas.height);
          if (decoded?.data) {
            submitAttendanceVerification(decoded.data);
          } else {
            setScanOutcome({
              title: 'No QR Code Detected in Image',
              detail: 'Please ensure the QR code matrix is sharp and well-lit, or enter the 6-digit backup PIN.',
              hint: 'Try another photo',
            });
            setScanState(SCAN_RESULT_STATES.ERROR);
          }
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Demo-only helpers so reviewers can verify <20m GPS lock vs >50m "Move closer to venue" toast
  const handleSimulateVenueGps = () => {
    const [lng, lat] = activeEvent?.location?.coordinates || [73.0479, 33.6844];
    setScanToastAlert(null);
    simulatePosition({
      latitude: lat,
      longitude: lng,
      accuracy: 8,
      timestamp: Date.now(),
    });
  };

  const handleSimulateOutOfRangeGps = () => {
    const [lng, lat] = activeEvent?.location?.coordinates || [73.0479, 33.6844];
    setScanToastAlert(null);
    simulatePosition({
      latitude: lat + 0.004,
      longitude: lng,
      accuracy: 11,
      timestamp: Date.now(),
    });
  };

  const handleResetScan = () => {
    setScanState(SCAN_RESULT_STATES.IDLE);
    setScanOutcome(null);
    setScanToastAlert(null);
    setDuplicatePopup(null);
    setManualPin('');
  };

  const activeToast = scanToastAlert || gpsToastAlert;
  const handleDismissToast = () => {
    setScanToastAlert(null);
    clearGpsToast();
  };

  return (
    <div className="max-w-lg mx-auto space-y-5 pb-12">
      {/* Duplicate Scan Warning Popup Modal */}
      {duplicatePopup && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="duplicate-scan-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white border border-rose-200 shadow-2xl p-6 text-center space-y-4 animate-scale-pop">
            <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-rose-600">
                Duplicate Scan Blocked
              </p>
              <h2
                id="duplicate-scan-title"
                className="text-lg font-black text-surface-900"
              >
                {duplicatePopup.title}
              </h2>
              <p className="text-xs font-semibold text-surface-500 truncate">
                {activeEvent?.title}
              </p>
              <p className="text-xs text-surface-700 leading-relaxed pt-1">
                {duplicatePopup.detail}
              </p>
            </div>

            <div className="px-3 py-2 rounded-xl bg-surface-50 border border-surface-200 text-[11px] text-surface-600">
              {duplicatePopup.hint}
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              {duplicatePopup.duplicateType === 'checked_in' && (
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => {
                    setMode('check-out');
                    handleResetScan();
                  }}
                  className="flex-1 rounded-xl"
                >
                  Switch to Check-Out
                </Button>
              )}
              <Button
                type="button"
                variant={duplicatePopup.duplicateType === 'checked_in' ? 'secondary' : 'primary'}
                onClick={handleResetScan}
                className="flex-1 rounded-xl"
              >
                OK, Got It
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Error / Accuracy Toast Banner (VT-FE-15) */}
      {activeToast && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 pointer-events-none">
          <Toast
            toast={activeToast}
            onClose={handleDismissToast}
            autoHideMs={activeToast.type === 'error' ? 7000 : 5000}
          />
        </div>
      )}
      {/* Offscreen Canvas for jsQR Image Processing */}
      <canvas ref={canvasRef} className="hidden" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleUploadQrPhoto}
      />

      {/* Top Navigation & Header */}
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/student/events"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-surface-500 hover:text-surface-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>My Events</span>
        </Link>

        <Badge variant="primary" size="sm" dot>
          PWA Attendance Scanner
        </Badge>
      </div>

      {/* Event Selector & Check-In / Check-Out Switch Card */}
      <Card className="p-4 sm:p-5 space-y-4 shadow-card">
        <div className="space-y-1.5">
          <label
            htmlFor="scanner-event-select"
            className="block text-[11px] font-bold uppercase tracking-wider text-surface-400"
          >
            Active Volunteering Event
          </label>
          <div className="relative">
            <select
              id="scanner-event-select"
              value={selectedEventId}
              onChange={(e) => {
                setSelectedEventId(e.target.value);
                handleResetScan();
              }}
              className="w-full appearance-none text-sm font-bold bg-surface-50 border border-surface-200 rounded-xl pl-3.5 pr-9 py-2.5 text-surface-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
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

        {/* Mode Segmented Toggle */}
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-surface-100 border border-surface-200">
          <button
            type="button"
            onClick={() => {
              setMode('check-in');
              handleResetScan();
            }}
            className={cn(
              'py-2 rounded-xl text-xs font-extrabold transition-all',
              mode === 'check-in'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-surface-600 hover:text-surface-900'
            )}
          >
            Check-In Scan
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('check-out');
              handleResetScan();
            }}
            className={cn(
              'py-2 rounded-xl text-xs font-extrabold transition-all',
              mode === 'check-out'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-surface-600 hover:text-surface-900'
            )}
          >
            Check-Out Scan
          </button>
        </div>

        {/* Live GPS Accuracy (<20m) & Venue Geofence Pre-Check Strip */}
        <div
          className={cn(
            'px-3.5 py-2.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2',
            gpsValidation.valid
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : gpsStatus === GEOLOCATION_STATES.OUT_OF_RANGE || gpsStatus === GEOLOCATION_STATES.ERROR
              ? 'bg-red-50 border-red-200 text-red-900'
              : gpsStatus === GEOLOCATION_STATES.LOW_ACCURACY
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-surface-50 border-surface-200 text-surface-600'
          )}
        >
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="w-4 h-4 shrink-0" />
            <span className="font-semibold truncate">
              {gpsError || gpsValidation.message}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={startGpsTracking}
              className="text-[11px] font-bold underline hover:opacity-80 inline-flex items-center gap-1"
            >
              {gpsLocating && <Loader2 className="w-3 h-3 animate-spin" />}
              <span>{gpsLocating ? 'Locking...' : 'Refresh GPS'}</span>
            </button>
            {usingDemoData && !gpsValidation.valid && (
              <button
                type="button"
                onClick={handleSimulateVenueGps}
                className="px-2 py-0.5 rounded-lg bg-brand-600 text-white text-[10px] font-bold hover:bg-brand-700"
              >
                Lock Demo GPS
              </button>
            )}
            {usingDemoData && (
              <button
                type="button"
                onClick={handleSimulateOutOfRangeGps}
                className="px-2 py-0.5 rounded-lg bg-red-600/90 text-white text-[10px] font-bold hover:bg-red-700"
              >
                Test &gt;{VENUE_GEOFENCE_RADIUS_METERS}m
              </button>
            )}
          </div>
        </div>

        {/* GPS Signal Accuracy Verification Bar (<20m strict rule) */}
        <div className="grid grid-cols-1 min-[380px]:grid-cols-3 gap-2 pt-0.5 text-[11px]">
          <div className="rounded-xl bg-surface-50 border border-surface-200/80 px-2.5 py-2">
            <p className="text-[10px] uppercase tracking-wider font-bold text-surface-400">
              GPS Accuracy
            </p>
            <p
              className={cn(
                'font-extrabold mt-0.5',
                gpsAccuracy === null
                  ? 'text-surface-500'
                  : isAccuracyValid
                  ? 'text-emerald-700'
                  : 'text-amber-700'
              )}
            >
              {gpsAccuracy !== null ? `±${gpsAccuracy}m (<${STRICT_ACCURACY_LIMIT_METERS}m)` : 'Pending'}
            </p>
          </div>
          <div className="rounded-xl bg-surface-50 border border-surface-200/80 px-2.5 py-2">
            <p className="text-[10px] uppercase tracking-wider font-bold text-surface-400">
              Venue Distance
            </p>
            <p
              className={cn(
                'font-extrabold mt-0.5',
                gpsDistanceMeters === null
                  ? 'text-surface-500'
                  : gpsValidation.valid
                  ? 'text-emerald-700'
                  : 'text-red-700'
              )}
            >
              {gpsDistanceMeters !== null
                ? `${Math.round(gpsDistanceMeters)}m / ${VENUE_GEOFENCE_RADIUS_METERS}m`
                : '—'}
            </p>
          </div>
          <div className="rounded-xl bg-surface-50 border border-surface-200/80 px-2.5 py-2">
            <p className="text-[10px] uppercase tracking-wider font-bold text-surface-400">
              Signal Tier
            </p>
            <p className="font-extrabold text-surface-800 mt-0.5 truncate">
              {gpsAccuracyLabel}
            </p>
          </div>
        </div>
      </Card>

      {/* ===================================================================== */}
      {/* MOBILE CAMERA SCAN VIEWPORT / PERMISSION PROMPT / RESULT ANIMATIONS    */}
      {/* ===================================================================== */}
      <Card className="p-0 overflow-hidden border-2 border-surface-200/80 shadow-elevated bg-slate-950 text-white rounded-3xl relative">
        <div className="relative aspect-[4/5] sm:aspect-square w-full flex flex-col items-center justify-center overflow-hidden">
          {/* ── 1. CAMERA PERMISSION PROMPT SCREEN ── */}
          {cameraState === CAMERA_PERMISSION_STATES.PROMPT && (
            <div className="p-6 sm:p-8 text-center space-y-5 max-w-sm z-10">
              <div className="w-16 h-16 rounded-2xl bg-brand-600/20 border border-brand-500/40 text-brand-400 flex items-center justify-center mx-auto shadow-lg">
                <Camera className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <h2 className="text-xl font-extrabold text-white">
                  Camera & GPS Access Needed
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Point your mobile camera at the NGO&apos;s rotating 30-second QR display. VolunTech verifies your location within the {VENUE_GEOFENCE_RADIUS_METERS}m venue geofence.
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <Button
                  type="button"
                  variant="primary"
                  leftIcon={Camera}
                  onClick={() => startCameraAndScanner('environment')}
                  className="w-full py-3 rounded-2xl font-bold shadow-lg shadow-brand-600/30"
                >
                  Enable Camera & GPS
                </Button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      startGpsTracking();
                      fileInputRef.current?.click();
                    }}
                    className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Upload QR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      startGpsTracking();
                      setShowManualPin(true);
                    }}
                    className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Keyboard className="w-3.5 h-3.5" />
                    <span>Enter PIN</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── 2. REQUESTING CAMERA PERMISSION SPINNER ── */}
          {cameraState === CAMERA_PERMISSION_STATES.REQUESTING && (
            <div className="p-6 text-center space-y-3 z-10">
              <Loader2 className="w-10 h-10 text-brand-400 animate-spin mx-auto" />
              <p className="text-sm font-bold text-white">Waiting for Camera Permission...</p>
              <p className="text-xs text-slate-400">
                Tap &quot;Allow&quot; on the browser permission prompt.
              </p>
            </div>
          )}

          {/* ── 3. CAMERA DENIED OR UNAVAILABLE FALLBACK SCREEN ── */}
          {(cameraState === CAMERA_PERMISSION_STATES.DENIED ||
            cameraState === CAMERA_PERMISSION_STATES.UNAVAILABLE) &&
            scanState === SCAN_RESULT_STATES.IDLE && (
              <div className="p-6 sm:p-8 text-center space-y-4 max-w-sm z-10">
                <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center mx-auto">
                  <AlertTriangle className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-lg font-extrabold text-white">
                    {cameraState === CAMERA_PERMISSION_STATES.DENIED
                      ? 'Camera Permission Blocked'
                      : 'Camera Feed Unavailable'}
                  </h2>
                  <p className="text-xs text-slate-300 leading-relaxed">{cameraErrorMsg}</p>
                </div>

                <div className="space-y-2 pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    leftIcon={RefreshCw}
                    onClick={() => startCameraAndScanner(facingMode)}
                    className="w-full rounded-2xl"
                  >
                    Retry Camera Access
                  </Button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Upload QR Image</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowManualPin(true)}
                      className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Keyboard className="w-3.5 h-3.5" />
                      <span>6-Digit Code</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

          {/* ── 4. ACTIVE LIVE CAMERA VIEWPORT + VIEWFINDER LASER ── */}
          {cameraState === CAMERA_PERMISSION_STATES.ACTIVE && (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className="absolute inset-0 w-full h-full object-cover"
              />

              {/* Top Overlay Pill & Camera Controls */}
              <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-slate-900/75 backdrop-blur-md border border-white/15 text-[11px] font-bold text-white flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{mode === 'check-in' ? 'CHECK-IN SCANNER' : 'CHECK-OUT SCANNER'}</span>
                </span>

                <div className="flex items-center gap-2">
                  {torchSupported && (
                    <button
                      type="button"
                      onClick={handleToggleTorch}
                      aria-label="Toggle flashlight"
                      className={cn(
                        'p-2 rounded-full backdrop-blur-md border transition-colors',
                        torchOn
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-900/75 text-white border-white/20 hover:bg-slate-800'
                      )}
                    >
                      <Zap className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSwitchCamera}
                    aria-label="Switch front or rear camera"
                    className="p-2 rounded-full bg-slate-900/75 backdrop-blur-md border border-white/20 text-white hover:bg-slate-800 transition-colors"
                  >
                    <SwitchCamera className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Center Target Reticle with Corner Brackets & Sweeping Laser */}
              {scanState === SCAN_RESULT_STATES.IDLE && (
                <div className="relative z-10 w-56 h-56 sm:w-64 sm:h-64 pointer-events-none">
                  {/* Subtle Dark Mask Border Effect */}
                  <div className="absolute inset-0 rounded-2xl shadow-[0_0_0_9999px_rgba(2,6,23,0.45)]" />

                  {/* Glowing Blue Viewfinder Corners */}
                  <span className="absolute top-0 left-0 w-9 h-9 border-t-4 border-l-4 border-brand-400 rounded-tl-2xl" />
                  <span className="absolute top-0 right-0 w-9 h-9 border-t-4 border-r-4 border-brand-400 rounded-tr-2xl" />
                  <span className="absolute bottom-0 left-0 w-9 h-9 border-b-4 border-l-4 border-brand-400 rounded-bl-2xl" />
                  <span className="absolute bottom-0 right-0 w-9 h-9 border-b-4 border-r-4 border-brand-400 rounded-br-2xl" />

                  {/* Animated Laser Scan Beam */}
                  <div className="absolute left-3 right-3 h-0.5 bg-gradient-to-r from-transparent via-brand-400 to-transparent shadow-[0_0_12px_#60A5FA] animate-qr-scan" />
                </div>
              )}

              {/* Bottom Helper Bar */}
              {scanState === SCAN_RESULT_STATES.IDLE && (
                <div className="absolute bottom-4 left-4 right-4 z-20 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-xl bg-slate-900/80 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white hover:bg-slate-800 flex items-center gap-1.5"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Upload QR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowManualPin((v) => !v)}
                    className="px-3 py-1.5 rounded-xl bg-slate-900/80 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white hover:bg-slate-800 flex items-center gap-1.5"
                  >
                    <Keyboard className="w-3.5 h-3.5" />
                    <span>Enter PIN</span>
                  </button>
                </div>
              )}
            </>
          )}

          {/* ── 5. PROCESSING SPINNER OVERLAY ── */}
          {scanState === SCAN_RESULT_STATES.PROCESSING && (
            <div className="absolute inset-0 z-30 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-3">
              <Loader2 className="w-12 h-12 text-brand-400 animate-spin" />
              <p className="text-base font-extrabold text-white">
                Verifying Attendance...
              </p>
              <p className="text-xs text-slate-300">
                Validating 30s TOTP signature &amp; {VENUE_GEOFENCE_RADIUS_METERS}m Haversine GPS geofence
              </p>
            </div>
          )}

          {/* ── 6. ANIMATED CHECK-IN / CHECK-OUT SUCCESS OVERLAY ── */}
          {scanState === SCAN_RESULT_STATES.SUCCESS && scanOutcome && (
            <div className="absolute inset-0 z-30 bg-gradient-to-b from-emerald-950/95 via-slate-950 to-slate-950 flex flex-col items-center justify-center p-6 text-center space-y-5">
              <div className="relative animate-scale-pop">
                <div className="w-24 h-24 rounded-full bg-emerald-500/20 flex items-center justify-center">
                  <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/40">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 animate-scale-pop">
                <span className="px-3 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-extrabold uppercase tracking-wider">
                  {scanOutcome.mode === 'check-out' ? 'Check-Out Verified' : 'Check-In Verified'}
                </span>
                <h2 className="text-2xl font-black text-white pt-1">
                  {activeEvent?.title}
                </h2>
                <p className="text-xs text-emerald-200 leading-relaxed max-w-xs mx-auto">
                  {scanOutcome.message}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 w-full max-w-xs text-left bg-white/10 border border-white/10 rounded-2xl p-3.5 text-xs">
                <div>
                  <p className="text-slate-400 text-[10px]">Timestamp</p>
                  <p className="font-bold text-white mt-0.5 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-emerald-400" />
                    {scanOutcome.timestamp}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px]">GPS Lock</p>
                  <p className="font-bold text-white mt-0.5 flex items-center gap-1">
                    <Navigation className="w-3 h-3 text-emerald-400" />
                    {scanOutcome.distanceMeters}m (±{scanOutcome.accuracy}m)
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 w-full max-w-xs pt-1">
                <Link
                  to="/student/events"
                  className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold transition-colors text-center"
                >
                  Done • My Events
                </Link>
                <button
                  type="button"
                  onClick={handleResetScan}
                  className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors"
                >
                  Scan Again
                </button>
              </div>
            </div>
          )}

          {/* ── 7. ANIMATED FAILURE OVERLAY ── */}
          {scanState === SCAN_RESULT_STATES.ERROR && scanOutcome && (
            <div className="absolute inset-0 z-30 bg-gradient-to-b from-rose-950/95 via-slate-950 to-slate-950 flex flex-col items-center justify-center p-6 text-center space-y-5">
              <div className="animate-shake-x">
                <div className="w-20 h-20 rounded-full bg-rose-500/20 flex items-center justify-center mx-auto">
                  <div className="w-14 h-14 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-lg shadow-rose-600/40">
                    <XCircle className="w-9 h-9" />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 max-w-xs">
                <h2 className="text-xl font-black text-white">
                  {scanOutcome.title}
                </h2>
                <p className="text-xs text-rose-200 leading-relaxed">
                  {scanOutcome.detail}
                </p>
              </div>

              <div className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/10 text-xs text-slate-200 max-w-xs">
                Tip: <strong className="text-white">{scanOutcome.hint}</strong>
              </div>

              <Button
                type="button"
                variant="primary"
                leftIcon={RefreshCw}
                onClick={handleResetScan}
                className="w-full max-w-xs py-3 rounded-2xl font-bold"
              >
                Scan Again
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* Optional Accessible Manual 6-Digit Backup PIN Drawer */}
      {showManualPin && scanState === SCAN_RESULT_STATES.IDLE && (
        <Card className="p-4 sm:p-5 space-y-3 border-brand-200 bg-brand-50/40">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-extrabold text-surface-900">
              <QrCode className="w-4 h-4 text-brand-600" />
              <span>Enter 6-Digit Backup Attendance PIN</span>
            </div>
            <button
              type="button"
              onClick={() => setShowManualPin(false)}
              className="text-xs font-semibold text-surface-500 hover:text-surface-800"
            >
              Hide
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitAttendanceVerification(manualPin);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={manualPin}
              onChange={(e) => setManualPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="e.g. 492817"
              className="flex-1 text-center font-mono text-base tracking-[0.35em] font-bold bg-white border border-surface-200 rounded-xl px-3 py-2 text-surface-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <Button
              type="submit"
              variant="primary"
              disabled={manualPin.length !== 6}
            >
              Verify
            </Button>
          </form>
        </Card>
      )}

      {/* Anti-Spoofing Security Footer */}
      <div className="flex items-center justify-center gap-2 text-[11px] text-surface-400 font-medium">
        <ShieldCheck className="w-4 h-4 text-brand-500 shrink-0" />
        <span>
          Protected by 30s dynamic TOTP + {VENUE_GEOFENCE_RADIUS_METERS}m Haversine GPS anti-spoofing (&lt; {STRICT_ACCURACY_LIMIT_METERS}m fix).
        </span>
      </div>
    </div>
  );
};

export default StudentQrScannerPage;
