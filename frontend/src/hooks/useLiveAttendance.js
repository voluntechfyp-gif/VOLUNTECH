import { useState, useEffect, useRef, useMemo } from 'react';
import {
  getSocket,
  connectSocket,
  joinEventRooms,
  leaveEventRooms,
} from '../api/socket';
import {
  SOCKET_CONNECTION_STATES,
  normalizeEventRoomIds,
  measureSocketUpdateLatencyMs,
} from '../utils/liveAttendanceSocket';

/**
 * Reusable React hook subscribing to live `attendance:update` and `viewer:count`
 * Socket.io events across one or more event rooms without page reloads.
 */
export function useLiveAttendance({
  eventIds = [],
  enabled = true,
  onAttendanceUpdate,
} = {}) {
  const normalizedIds = useMemo(() => normalizeEventRoomIds(eventIds), [eventIds]);
  const idsKey = normalizedIds.join(',');

  const [connectionState, setConnectionState] = useState(() =>
    getSocket()?.connected
      ? SOCKET_CONNECTION_STATES.CONNECTED
      : SOCKET_CONNECTION_STATES.DISCONNECTED
  );
  const [viewerCount, setViewerCount] = useState(0);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);
  const [lastLatencyMs, setLastLatencyMs] = useState(null);
  const [pulseActive, setPulseActive] = useState(false);

  const callbackRef = useRef(onAttendanceUpdate);
  useEffect(() => {
    callbackRef.current = onAttendanceUpdate;
  }, [onAttendanceUpdate]);

  useEffect(() => {
    if (!enabled) return;

    const s = connectSocket();
    let pulseTimer = null;

    const handleConnect = () => {
      setConnectionState(SOCKET_CONNECTION_STATES.CONNECTED);
      if (normalizedIds.length > 0) {
        joinEventRooms(normalizedIds);
      }
    };

    const handleDisconnect = () => {
      setConnectionState(SOCKET_CONNECTION_STATES.DISCONNECTED);
    };

    const handleConnectError = () => {
      setConnectionState(SOCKET_CONNECTION_STATES.ERROR);
    };

    const handleViewerCount = (data) => {
      if (typeof data?.viewers === 'number') {
        setViewerCount(data.viewers);
      }
    };

    const handleAttendanceUpdate = (payload) => {
      const now = Date.now();
      const { latencyMs } = measureSocketUpdateLatencyMs(payload?.emittedAt || now, now);

      setLastUpdatedAt(now);
      setLastLatencyMs(latencyMs);
      setPulseActive(true);

      if (pulseTimer) clearTimeout(pulseTimer);
      pulseTimer = setTimeout(() => setPulseActive(false), 1400);

      callbackRef.current?.(payload, { receivedAt: now, latencyMs });
    };

    if (normalizedIds.length > 0) {
      joinEventRooms(normalizedIds);
    }

    s.on('connect', handleConnect);
    s.on('disconnect', handleDisconnect);
    s.on('connect_error', handleConnectError);
    s.on('viewer:count', handleViewerCount);
    s.on('attendance:update', handleAttendanceUpdate);

    return () => {
      if (pulseTimer) clearTimeout(pulseTimer);
      s.off('connect', handleConnect);
      s.off('disconnect', handleDisconnect);
      s.off('connect_error', handleConnectError);
      s.off('viewer:count', handleViewerCount);
      s.off('attendance:update', handleAttendanceUpdate);

      if (normalizedIds.length > 0) {
        leaveEventRooms(normalizedIds);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, idsKey]);

  return {
    connectionState,
    isConnected: connectionState === SOCKET_CONNECTION_STATES.CONNECTED,
    viewerCount,
    lastUpdatedAt,
    lastLatencyMs,
    pulseActive,
  };
}

export default useLiveAttendance;
