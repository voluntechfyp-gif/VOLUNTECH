import React, { useState, useEffect, useRef, useCallback } from 'react';
import jsQR from 'jsqr';
import {
  Camera,
  ImagePlus,
  X,
  AlertCircle,
  Loader2,
  QrCode,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { extractTrackingIdFromQrInput } from '../../utils/transcriptVerification';

/**
 * Modal QR Code Scanner for Public Transcript Verification (VT-FE-20)
 * Decodes Verification URLs or Tracking UUIDs via live webcam stream or uploaded QR screenshot.
 */
export const TranscriptQrScannerModal = ({ onClose, onQrDecoded }) => {
  const [cameraStatus, setCameraStatus] = useState('idle'); // 'idle' | 'requesting' | 'active' | 'error'
  const [errorMessage, setErrorMessage] = useState('');

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const lastDecodeMsRef = useRef(0);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        stopCamera();
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      stopCamera();
    };
  }, [onClose, stopCamera]);

  const handleDecodedPayload = useCallback(
    (rawText) => {
      const parsed = extractTrackingIdFromQrInput(rawText);
      if (!parsed.valid) {
        setErrorMessage(parsed.error || 'Scanned QR does not belong to a VolunTech transcript.');
        return false;
      }
      stopCamera();
      onQrDecoded?.(parsed.trackingId);
      onClose?.();
      return true;
    },
    [stopCamera, onQrDecoded, onClose]
  );

  const startCamera = useCallback(async () => {
    if (!navigator?.mediaDevices?.getUserMedia) {
      setCameraStatus('error');
      setErrorMessage('Camera API unavailable in this browser. Upload a QR screenshot instead.');
      return;
    }

    stopCamera();
    setCameraStatus('requesting');
    setErrorMessage('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      streamRef.current = stream;
      setCameraStatus('active');

      setTimeout(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          videoRef.current.play().catch(() => {});
        }
      }, 40);
    } catch {
      setCameraStatus('error');
      setErrorMessage(
        'Camera access blocked or not detected. Use "Upload QR Image" below to verify a screenshot or PDF snippet.'
      );
    }
  }, [stopCamera]);

  useEffect(() => {
    if (cameraStatus !== 'active') return undefined;

    const tick = (now) => {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (
        video &&
        canvas &&
        video.readyState === video.HAVE_ENOUGH_DATA &&
        now - lastDecodeMsRef.current >= 150
      ) {
        lastDecodeMsRef.current = now;
        const width = video.videoWidth;
        const height = video.videoHeight;
        if (width > 0 && height > 0) {
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, width, height);
            const imageData = ctx.getImageData(0, 0, width, height);
            const decoded = jsQR(imageData.data, width, height, {
              inversionAttempts: 'dontInvert',
            });
            if (decoded?.data && handleDecodedPayload(decoded.data)) {
              return;
            }
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [cameraStatus, handleDecodedPayload]);

  const handleUploadQrImage = (e) => {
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
            handleDecodedPayload(decoded.data);
          } else {
            setErrorMessage('No readable QR code found in the selected image.');
          }
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="transcript-qr-scanner-title"
      onClick={() => {
        stopCamera();
        onClose?.();
      }}
      className="fixed inset-0 z-50 bg-surface-950/70 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-3xl border border-surface-200 shadow-2xl overflow-hidden animate-scale-pop"
      >
        <canvas ref={canvasRef} className="hidden" />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleUploadQrImage}
        />

        {/* Header */}
        <div className="px-5 py-4 border-b border-surface-100 bg-surface-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="transcript-qr-scanner-title"
                className="text-sm font-extrabold text-surface-900"
              >
                Scan Transcript QR Code
              </h2>
              <p className="text-[11px] text-surface-500">
                Decode QR from printed PDF or student portfolio
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close QR scanner"
            onClick={() => {
              stopCamera();
              onClose?.();
            }}
            className="p-1.5 rounded-xl border border-surface-200 bg-white text-surface-500 hover:text-surface-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Viewport */}
        <div className="p-5 space-y-4">
          <div className="relative aspect-square w-full rounded-2xl bg-slate-950 text-white overflow-hidden flex flex-col items-center justify-center border border-surface-200">
            {cameraStatus === 'active' ? (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-48 h-48 border-2 border-brand-400 rounded-2xl shadow-[0_0_0_9999px_rgba(2,6,23,0.45)]" />
                </div>
              </>
            ) : cameraStatus === 'requesting' ? (
              <div className="text-center space-y-2 p-6">
                <Loader2 className="w-8 h-8 text-brand-400 animate-spin mx-auto" />
                <p className="text-xs font-bold">Requesting Camera Access...</p>
              </div>
            ) : (
              <div className="text-center space-y-3 p-6 max-w-xs">
                <div className="w-12 h-12 rounded-2xl bg-brand-600/20 border border-brand-500/40 text-brand-300 flex items-center justify-center mx-auto">
                  <Camera className="w-6 h-6" />
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Allow webcam/mobile camera access to scan a VolunTech verification QR code, or upload a QR image directly.
                </p>
                <Button type="button" size="sm" leftIcon={Camera} onClick={startCamera}>
                  Start Camera Scan
                </Button>
              </div>
            )}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={ImagePlus}
              onClick={() => fileInputRef.current?.click()}
            >
              Upload QR Image
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                stopCamera();
                onClose?.();
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TranscriptQrScannerModal;
