import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  STRICT_ACCURACY_LIMIT_METERS,
  VENUE_GEOFENCE_RADIUS_METERS,
  GEOLOCATION_STATES,
  validateGpsCapture,
  mapGeolocationError,
} from '../utils/geolocation';

/**
 * Reusable HTML5 Geolocation API React Hook (VT-FE-15)
 * Handles watchPosition & single-fix requests, enforces strict <20m GPS accuracy
 * validation, checks 50m venue geofence, and emits toast alerts ("Move closer to venue").
 */
export function useGeolocation(options = {}) {
  const {
    targetCoordinates = null,
    maxDistance = VENUE_GEOFENCE_RADIUS_METERS,
    maxAccuracy = STRICT_ACCURACY_LIMIT_METERS,
    strictLessThan = true,
    enableHighAccuracy = true,
    timeout = 12000,
    maximumAge = 4000,
    autoStart = false,
  } = options;

  const isSupported = typeof navigator !== 'undefined' && Boolean(navigator?.geolocation);

  const [position, setPosition] = useState(null);
  const [error, setError] = useState(() =>
    !isSupported && autoStart ? 'Geolocation is unsupported in this browser.' : null
  );
  const [errorToast, setErrorToast] = useState(null);
  const [isLocating, setIsLocating] = useState(() => Boolean(autoStart && isSupported));
  const [dismissedToastKey, setDismissedToastKey] = useState(null);

  const watchIdRef = useRef(null);

  const stopWatching = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator?.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsLocating(false);
  }, []);

  const handleSuccess = useCallback((geoPos) => {
    setPosition({
      latitude: geoPos.coords.latitude,
      longitude: geoPos.coords.longitude,
      accuracy: geoPos.coords.accuracy,
      altitude: geoPos.coords.altitude ?? null,
      heading: geoPos.coords.heading ?? null,
      speed: geoPos.coords.speed ?? null,
      timestamp: geoPos.timestamp || Date.now(),
    });
    setError(null);
    setErrorToast(null);
    setIsLocating(false);
  }, []);

  const handleError = useCallback((geoErr) => {
    const mapped = mapGeolocationError(geoErr);
    setError(mapped.message);
    setErrorToast(mapped.toast);
    setIsLocating(false);
  }, []);

  const startWatching = useCallback(() => {
    if (!isSupported) {
      const msg = 'Geolocation is unsupported in this browser.';
      setError(msg);
      setErrorToast({
        id: 'gps-unsupported',
        type: 'error',
        title: 'Geolocation Unsupported',
        message: msg,
      });
      setIsLocating(false);
      return;
    }

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    setError(null);
    setErrorToast(null);
    setDismissedToastKey(null);
    setIsLocating(true);

    watchIdRef.current = navigator.geolocation.watchPosition(handleSuccess, handleError, {
      enableHighAccuracy,
      maximumAge,
      timeout,
    });
  }, [isSupported, enableHighAccuracy, maximumAge, timeout, handleSuccess, handleError]);

  const requestSingleFix = useCallback(() => {
    return new Promise((resolve, reject) => {
      if (!isSupported) {
        const msg = 'Geolocation is unsupported in this browser.';
        setError(msg);
        setErrorToast({
          id: 'gps-unsupported',
          type: 'error',
          title: 'Geolocation Unsupported',
          message: msg,
        });
        reject(new Error(msg));
        return;
      }

      setError(null);
      setErrorToast(null);
      setDismissedToastKey(null);
      setIsLocating(true);

      navigator.geolocation.getCurrentPosition(
        (geoPos) => {
          const captured = {
            latitude: geoPos.coords.latitude,
            longitude: geoPos.coords.longitude,
            accuracy: geoPos.coords.accuracy,
            timestamp: geoPos.timestamp || Date.now(),
          };
          handleSuccess(geoPos);
          resolve(captured);
        },
        (geoErr) => {
          handleError(geoErr);
          reject(geoErr);
        },
        { enableHighAccuracy, maximumAge, timeout }
      );
    });
  }, [isSupported, enableHighAccuracy, maximumAge, timeout, handleSuccess, handleError]);

  const simulatePosition = useCallback((simulatedFix) => {
    setError(null);
    setErrorToast(null);
    setDismissedToastKey(null);
    setIsLocating(false);
    setPosition(
      simulatedFix
        ? {
            latitude: Number(simulatedFix.latitude),
            longitude: Number(simulatedFix.longitude),
            accuracy: Number(simulatedFix.accuracy ?? 8),
            timestamp: simulatedFix.timestamp || Date.now(),
          }
        : null
    );
  }, []);

  useEffect(() => {
    if (!autoStart || !isSupported) {
      return undefined;
    }

    const id = navigator.geolocation.watchPosition(handleSuccess, handleError, {
      enableHighAccuracy,
      maximumAge,
      timeout,
    });
    watchIdRef.current = id;

    return () => {
      navigator.geolocation.clearWatch(id);
      if (watchIdRef.current === id) {
        watchIdRef.current = null;
      }
    };
  }, [autoStart, isSupported, enableHighAccuracy, maximumAge, timeout, handleSuccess, handleError]);

  const validation = useMemo(
    () =>
      validateGpsCapture(position, targetCoordinates, {
        maxDistance,
        maxAccuracy,
        strictLessThan,
      }),
    [position, targetCoordinates, maxDistance, maxAccuracy, strictLessThan]
  );

  const activeToastCandidate = useMemo(() => {
    if (errorToast) return errorToast;
    if (validation.toast) return validation.toast;
    return null;
  }, [errorToast, validation.toast]);

  const activeToastKey = activeToastCandidate
    ? `${activeToastCandidate.id}:${activeToastCandidate.message}`
    : null;

  const toastAlert =
    activeToastCandidate && dismissedToastKey !== activeToastKey ? activeToastCandidate : null;

  const clearToast = useCallback(() => {
    if (activeToastKey) {
      setDismissedToastKey(activeToastKey);
    }
  }, [activeToastKey]);

  const status = error ? GEOLOCATION_STATES.ERROR : validation.state;

  return {
    isSupported,
    position,
    accuracy: validation.accuracy,
    rawAccuracy: validation.rawAccuracy,
    accuracyTier: validation.accuracyTier,
    accuracyLabel: validation.accuracyLabel,
    distanceMeters: validation.distanceMeters,
    status,
    isAccuracyValid: validation.state !== GEOLOCATION_STATES.LOW_ACCURACY && Boolean(position),
    isInGeofence: validation.valid,
    validation,
    error,
    toastAlert,
    isLocating,
    startWatching,
    stopWatching,
    requestSingleFix,
    simulatePosition,
    clearToast,
  };
}
