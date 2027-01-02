import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  MapPin,
  Search,
  Crosshair,
  Plus,
  Minus,
  Navigation,
  KeyRound,
  Check,
  Loader2,
  Compass,
} from 'lucide-react';
import {
  PRESET_CITIES,
  formatCoordinatesLabel,
  lngLatToWorldPx,
  worldPxToLngLat,
} from '../../utils/eventCreation';
import { useGeolocation } from '../../hooks/useGeolocation';
import Toast from '../ui/Toast';

/**
 * Interactive Mapbox GL JS Pin-Drop Map Component.
 * - Uses Mapbox GL JS vector map + draggable marker when VITE_MAPBOX_TOKEN (or custom token) is provided.
 * - Automatically falls back to a Web-Mercator interactive tile + draggable pin-drop canvas
 *   when no Mapbox token is configured so NGOs can always test and drop accurate GPS pins.
 */
export const MapboxPinDrop = ({
  coordinates = [73.0479, 33.6844],
  onCoordinatesChange,
  onAddressDetected,
  city = 'Islamabad',
}) => {
  const envToken = import.meta.env.VITE_MAPBOX_TOKEN || '';
  const [mapboxToken, setMapboxToken] = useState(() => {
    try {
      return envToken || localStorage.getItem('voluntech_mapbox_token') || '';
    } catch {
      return envToken;
    }
  });
  const [showTokenInput, setShowTokenInput] = useState(false);
  const [tokenDraft, setTokenDraft] = useState(mapboxToken);

  const [zoom, setZoom] = useState(13);
  const [viewCenter, setViewCenter] = useState(coordinates);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [mapboxReady, setMapboxReady] = useState(false);
  const [mapboxFailed, setMapboxFailed] = useState(false);
  const [tileErrorCount, setTileErrorCount] = useState(0);

  const {
    accuracy: gpsAccuracy,
    isLocating: locating,
    toastAlert: gpsToastAlert,
    requestSingleFix,
    clearToast: clearGpsToast,
  } = useGeolocation({
    autoStart: false,
    maxAccuracy: 250,
    strictLessThan: false,
    timeout: 8000,
  });

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const fallbackCanvasRef = useRef(null);
  const skipNextRecenterRef = useRef(false);

  const isMapboxMode = Boolean(mapboxToken && mapboxToken.startsWith('pk.') && !mapboxFailed);

  // Reverse geocoding helper (Mapbox Places when token active, else Nominatim OSM)
  const reverseLookupAddress = useCallback(
    async ([lng, lat]) => {
      try {
        if (isMapboxMode && mapboxToken) {
          const res = await fetch(
            `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${encodeURIComponent(
              mapboxToken
            )}&limit=1`
          );
          const data = await res.json();
          const feat = data?.features?.[0];
          if (feat?.place_name) {
            const cityContext = feat.context?.find((c) => c.id?.startsWith('place'))?.text;
            onAddressDetected?.({
              address: feat.place_name.slice(0, 280),
              city: cityContext || undefined,
            });
          }
          return;
        }

        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
          { headers: { Accept: 'application/json' } }
        );
        if (res.ok) {
          const data = await res.json();
          if (data?.display_name) {
            const resolvedCity =
              data.address?.city ||
              data.address?.town ||
              data.address?.state_district ||
              undefined;
            onAddressDetected?.({
              address: data.display_name.split(',').slice(0, 3).join(',').trim(),
              city: resolvedCity,
            });
          }
        }
      } catch {
        // Non-fatal if offline; NGO can type street address directly
      }
    },
    [isMapboxMode, mapboxToken, onAddressDetected]
  );

  // Keep latest callbacks in refs so Mapbox event handlers stay fresh without tearing down GL canvas
  const coordsChangeRef = useRef(onCoordinatesChange);
  const reverseLookupRef = useRef(reverseLookupAddress);
  useEffect(() => {
    coordsChangeRef.current = onCoordinatesChange;
    reverseLookupRef.current = reverseLookupAddress;
  }, [onCoordinatesChange, reverseLookupAddress]);

  // ── 1. Lazy-Load & Initialize Mapbox GL JS ONLY when public token is configured ──
  useEffect(() => {
    if (!isMapboxMode || !mapContainerRef.current) return;

    let cancelled = false;
    let map = null;
    let marker = null;

    const initMapbox = async () => {
      try {
        const [{ default: mapboxgl }] = await Promise.all([
          import('mapbox-gl'),
          import('mapbox-gl/dist/mapbox-gl.css'),
        ]);

        if (cancelled || !mapContainerRef.current) return;

        mapboxgl.accessToken = mapboxToken;
        map = new mapboxgl.Map({
          container: mapContainerRef.current,
          style: 'mapbox://styles/mapbox/streets-v12',
          center: coordinates,
          zoom,
        });

        map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'bottom-right');

        marker = new mapboxgl.Marker({
          color: '#2563EB',
          draggable: true,
        })
          .setLngLat(coordinates)
          .addTo(map);

        marker.on('dragend', () => {
          const lngLat = marker.getLngLat();
          const next = [Number(lngLat.lng.toFixed(6)), Number(lngLat.lat.toFixed(6))];
          skipNextRecenterRef.current = true;
          coordsChangeRef.current?.(next);
          reverseLookupRef.current?.(next);
        });

        map.on('click', (e) => {
          const next = [Number(e.lngLat.lng.toFixed(6)), Number(e.lngLat.lat.toFixed(6))];
          marker.setLngLat(next);
          skipNextRecenterRef.current = true;
          coordsChangeRef.current?.(next);
          reverseLookupRef.current?.(next);
        });

        map.on('load', () => {
          if (!cancelled) {
            setMapboxReady(true);
            setMapboxFailed(false);
          }
        });

        map.on('error', () => {
          if (!cancelled) {
            setMapboxFailed(true);
            setMapboxReady(false);
          }
        });

        mapInstanceRef.current = map;
        markerRef.current = marker;
      } catch {
        if (!cancelled) {
          setMapboxFailed(true);
        }
      }
    };

    initMapbox();

    return () => {
      cancelled = true;
      if (map) {
        map.remove();
      }
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapboxToken, isMapboxMode]);

  // Sync external coordinate jumps (city preset, search, GPS) while avoiding jarring recenter after canvas clicks
  useEffect(() => {
    if (skipNextRecenterRef.current) {
      skipNextRecenterRef.current = false;
      return;
    }

    if (isMapboxMode && mapInstanceRef.current && markerRef.current) {
      markerRef.current.setLngLat(coordinates);
      mapInstanceRef.current.flyTo({ center: coordinates, zoom, essential: true });
    }
    setViewCenter(coordinates);
  }, [coordinates, isMapboxMode, zoom]);

  const handleSearchLocation = async (e) => {
    e?.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    const presetMatch = PRESET_CITIES.find((c) =>
      c.name.toLowerCase().includes(q.toLowerCase())
    );

    setSearching(true);
    try {
      if (isMapboxMode && mapboxToken) {
        const res = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
            q
          )}.json?access_token=${encodeURIComponent(mapboxToken)}&limit=1`
        );
        const data = await res.json();
        const feat = data?.features?.[0];
        if (feat?.center?.length === 2) {
          const [lng, lat] = feat.center;
          const next = [Number(lng.toFixed(6)), Number(lat.toFixed(6))];
          onCoordinatesChange?.(next);
          setViewCenter(next);
          onAddressDetected?.({
            address: feat.place_name?.slice(0, 280),
            city: feat.text,
          });
          return;
        }
      }

      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&limit=1`,
        { headers: { Accept: 'application/json' } }
      );
      if (res.ok) {
        const results = await res.json();
        if (Array.isArray(results) && results[0]) {
          const next = [
            Number(parseFloat(results[0].lon).toFixed(6)),
            Number(parseFloat(results[0].lat).toFixed(6)),
          ];
          onCoordinatesChange?.(next);
          setViewCenter(next);
          onAddressDetected?.({
            address: results[0].display_name?.split(',').slice(0, 3).join(',').trim(),
          });
          return;
        }
      }

      if (presetMatch) {
        const next = [presetMatch.lng, presetMatch.lat];
        onCoordinatesChange?.(next);
        setViewCenter(next);
        onAddressDetected?.({
          city: presetMatch.name,
          address: presetMatch.defaultAddress,
        });
      }
    } catch {
      if (presetMatch) {
        const next = [presetMatch.lng, presetMatch.lat];
        onCoordinatesChange?.(next);
        setViewCenter(next);
        onAddressDetected?.({
          city: presetMatch.name,
          address: presetMatch.defaultAddress,
        });
      }
    } finally {
      setSearching(false);
    }
  };

  const handleUseCurrentLocation = async () => {
    try {
      const pos = await requestSingleFix();
      const next = [
        Number(pos.longitude.toFixed(6)),
        Number(pos.latitude.toFixed(6)),
      ];
      onCoordinatesChange?.(next);
      setViewCenter(next);
      reverseLookupAddress(next);
    } catch {
      // User-facing feedback is surfaced via gpsToastAlert
    }
  };

  const handleSaveToken = () => {
    const clean = tokenDraft.trim();
    setMapboxFailed(false);
    setMapboxToken(clean);
    setShowTokenInput(false);
    try {
      if (clean) localStorage.setItem('voluntech_mapbox_token', clean);
      else localStorage.removeItem('voluntech_mapbox_token');
    } catch {
      // ignore storage errors
    }
  };

  // Click handler for interactive Web-Mercator fallback map
  const handleFallbackCanvasClick = (e) => {
    if (!fallbackCanvasRef.current) return;
    const rect = fallbackCanvasRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const centerPx = lngLatToWorldPx(viewCenter[0], viewCenter[1], zoom);
    const targetWorldX = centerPx.x + (clickX - rect.width / 2);
    const targetWorldY = centerPx.y + (clickY - rect.height / 2);

    const nextCoords = worldPxToLngLat(targetWorldX, targetWorldY, zoom);
    skipNextRecenterRef.current = true;
    onCoordinatesChange?.(nextCoords);
    reverseLookupAddress(nextCoords);
  };

  const fallbackTiles = useMemo(() => {
    if (isMapboxMode) return { tiles: [], pinOffset: { x: 0, y: 0 } };

    const centerPx = lngLatToWorldPx(viewCenter[0], viewCenter[1], zoom);
    const pinPx = lngLatToWorldPx(coordinates[0], coordinates[1], zoom);

    const pinOffset = {
      x: pinPx.x - centerPx.x,
      y: pinPx.y - centerPx.y,
    };

    if (tileErrorCount > 8) {
      return { tiles: [], pinOffset };
    }

    const centerTileX = Math.floor(centerPx.x / 256);
    const centerTileY = Math.floor(centerPx.y / 256);
    const maxTileIndex = Math.pow(2, zoom) - 1;

    const tiles = [];
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const tx = ((centerTileX + dx) % (maxTileIndex + 1) + (maxTileIndex + 1)) % (maxTileIndex + 1);
        const ty = centerTileY + dy;
        if (ty < 0 || ty > maxTileIndex) continue;

        const leftOffset = (centerTileX + dx) * 256 - centerPx.x;
        const topOffset = (centerTileY + dy) * 256 - centerPx.y;
        tiles.push({
          key: `${zoom}-${tx}-${ty}-${dx}-${dy}`,
          url: `https://tile.openstreetmap.org/${zoom}/${tx}/${ty}.png`,
          leftOffset,
          topOffset,
        });
      }
    }

    return { tiles, pinOffset };
  }, [isMapboxMode, viewCenter, coordinates, zoom, tileErrorCount]);

  return (
    <div className="space-y-3">
      {/* Search Bar & GPS Controls */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-surface-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearchLocation();
              }
            }}
            placeholder="Search street, university, park, or landmark..."
            className="w-full text-sm bg-white border border-surface-200 rounded-xl pl-10 pr-20 py-2.5 text-surface-800 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-sm"
          />
          <button
            type="button"
            onClick={handleSearchLocation}
            disabled={searching}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold transition-colors"
          >
            {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Locate'}
          </button>
        </div>

        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locating}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-surface-200 hover:bg-surface-50 text-surface-700 text-xs font-semibold shadow-sm transition-colors shrink-0"
          title="Center pin at your current GPS position"
        >
          {locating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-600" />
          ) : (
            <Crosshair className="w-3.5 h-3.5 text-brand-600" />
          )}
          <span>{gpsAccuracy !== null ? `GPS (±${gpsAccuracy}m)` : 'Use My GPS'}</span>
        </button>
      </div>

      {gpsToastAlert && (
        <Toast
          toast={gpsToastAlert}
          onClose={clearGpsToast}
          autoHideMs={5000}
        />
      )}

      {/* Interactive Map Canvas */}
      <div className="relative w-full h-[340px] sm:h-[390px] rounded-2xl border border-surface-200 overflow-hidden bg-slate-100 shadow-inner select-none">
        {isMapboxMode ? (
          <div ref={mapContainerRef} className="w-full h-full" />
        ) : (
          <div
            ref={fallbackCanvasRef}
            onClick={handleFallbackCanvasClick}
            role="application"
            aria-label="Interactive Event Pin-Drop Map"
            className="relative w-full h-full cursor-crosshair overflow-hidden bg-[#eef3f8]"
          >
            {/* Architectural Vector Grid Background */}
            <div
              className="absolute inset-0 opacity-45 pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)',
                backgroundSize: '36px 36px',
              }}
            />

            {/* Web-Mercator Street Tiles centered on viewport */}
            <div className="absolute left-1/2 top-1/2 pointer-events-none">
              {fallbackTiles.tiles.map((tile) => (
                <img
                  key={tile.key}
                  src={tile.url}
                  alt=""
                  draggable={false}
                  onError={() => setTileErrorCount((c) => c + 1)}
                  style={{
                    position: 'absolute',
                    width: '256px',
                    height: '256px',
                    maxWidth: 'none',
                    left: `${tile.leftOffset}px`,
                    top: `${tile.topOffset}px`,
                  }}
                />
              ))}
            </div>

            {/* Pinned Marker + 200m Geofence Halo */}
            <div
              className="absolute left-1/2 top-1/2 pointer-events-none transition-transform duration-150 ease-out z-10"
              style={{
                transform: `translate(${fallbackTiles.pinOffset.x}px, ${fallbackTiles.pinOffset.y}px)`,
              }}
            >
              <div className="w-24 h-24 -ml-12 -mt-12 rounded-full bg-brand-500/15 border-2 border-dashed border-brand-500/70 flex items-center justify-center">
                <div className="w-4 h-4 rounded-full bg-brand-600/35 animate-ping" />
              </div>

              <div className="absolute -left-4 -top-9 flex flex-col items-center drop-shadow-md">
                <div className="w-8 h-8 rounded-full bg-brand-600 border-2 border-white flex items-center justify-center text-white shadow-lg">
                  <MapPin className="w-4 h-4 fill-current" />
                </div>
                <div className="w-1.5 h-1.5 rounded-full bg-surface-900/60 mt-0.5" />
              </div>
            </div>

            {/* OpenStreetMap Attribution */}
            <div
              className="absolute bottom-2 left-2 z-20 px-2 py-0.5 rounded-md bg-white/85 backdrop-blur-xs text-[10px] font-medium text-surface-600 pointer-events-auto"
              onClick={(e) => e.stopPropagation()}
            >
              ©{' '}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-brand-600"
              >
                OpenStreetMap
              </a>{' '}
              contributors
            </div>

            {/* Fallback Zoom + Center Controls */}
            <div
              className="absolute bottom-3 right-3 z-20 flex flex-col bg-white border border-surface-200 rounded-xl shadow-md overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setViewCenter(coordinates)}
                className="p-2 hover:bg-surface-50 text-brand-600 border-b border-surface-100"
                title="Re-center on pin"
              >
                <Crosshair className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(17, z + 1))}
                className="p-2 hover:bg-surface-50 text-surface-700 border-b border-surface-100"
                title="Zoom In"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(8, z - 1))}
                className="p-2 hover:bg-surface-50 text-surface-700"
                title="Zoom Out"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Top-Left Instruction Chip */}
        <div className="absolute top-3 left-3 z-20 px-3 py-1.5 rounded-xl bg-white/95 backdrop-blur-sm border border-surface-200/80 shadow-sm flex items-center gap-2 text-xs font-semibold text-surface-700 pointer-events-none">
          <Navigation className="w-3.5 h-3.5 text-brand-600" />
          <span>
            {isMapboxMode
              ? mapboxReady
                ? 'Mapbox GL Active • Click or drag pin'
                : 'Loading Mapbox Streets...'
              : 'Click anywhere on map to drop venue pin'}
          </span>
        </div>

        {/* Top-Right Mapbox Token Config Button */}
        <div className="absolute top-3 right-3 z-20">
          <button
            type="button"
            onClick={() => setShowTokenInput(!showTokenInput)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/95 backdrop-blur-sm border border-surface-200/80 shadow-sm text-[11px] font-bold text-surface-600 hover:text-brand-600 transition-colors"
            title="Configure Mapbox GL Access Token"
          >
            <KeyRound className="w-3 h-3" />
            <span>{isMapboxMode ? 'Mapbox GL' : 'Mapbox Token'}</span>
          </button>

          {showTokenInput && (
            <div className="mt-1.5 w-72 bg-white border border-surface-200 rounded-xl shadow-dropdown p-3 space-y-2 text-xs">
              <p className="font-bold text-surface-800">Mapbox Public Token (pk.*)</p>
              <p className="text-[11px] text-surface-500">
                Optional: Enter a Mapbox GL public token for live vector tiles, or use the built-in pin-drop map.
              </p>
              <input
                type="text"
                value={tokenDraft}
                onChange={(e) => setTokenDraft(e.target.value)}
                placeholder="pk.eyJ1Ijoi..."
                className="w-full px-2.5 py-1.5 border border-surface-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowTokenInput(false)}
                  className="px-2.5 py-1 rounded-lg border border-surface-200 text-surface-600 hover:bg-surface-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveToken}
                  className="px-2.5 py-1 rounded-lg bg-brand-600 text-white font-semibold hover:bg-brand-700 inline-flex items-center gap-1"
                >
                  <Check className="w-3 h-3" />
                  Apply
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* GeoJSON Coordinate Readout & Manual Fine-Tuning */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-surface-50 border border-surface-200/80 text-xs">
        <div className="flex items-center gap-2 sm:col-span-1">
          <Compass className="w-4 h-4 text-brand-600 shrink-0" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-surface-400">
              GeoJSON Point ({city || 'Pin'})
            </p>
            <p className="font-bold text-surface-800">
              {formatCoordinatesLabel(coordinates)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-[11px] font-bold text-surface-500 shrink-0">Lat:</label>
          <input
            type="number"
            step="0.0001"
            min="-90"
            max="90"
            value={coordinates[1]}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              if (Number.isFinite(val)) {
                onCoordinatesChange?.([coordinates[0], Number(val.toFixed(6))]);
              }
            }}
            className="w-full px-2.5 py-1.5 bg-white border border-surface-200 rounded-lg text-xs font-mono text-surface-800 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <label className="text-[11px] font-bold text-surface-500 shrink-0">Lng:</label>
          <input
            type="number"
            step="0.0001"
            min="-180"
            max="180"
            value={coordinates[0]}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              if (Number.isFinite(val)) {
                onCoordinatesChange?.([Number(val.toFixed(6)), coordinates[1]]);
              }
            }}
            className="w-full px-2.5 py-1.5 bg-white border border-surface-200 rounded-lg text-xs font-mono text-surface-800 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>
      </div>
    </div>
  );
};
