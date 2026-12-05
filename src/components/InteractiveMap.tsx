import React, { useState, useEffect, useRef } from 'react';
import {
  APIProvider,
  Map,
  AdvancedMarker,
  InfoWindow,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  MapPin,
  Star,
  ExternalLink,
  Sparkles,
  Key,
  LocateFixed,
  Route as RouteIcon,
  MessageSquare,
  X,
} from 'lucide-react';
import { PlaceItem, RouteInfo, CategoryType } from '../types';
import { PRESET_LOCATIONS, PresetLocation } from '../data/roles';

interface InteractiveMapProps {
  apiKey: string;
  places: PlaceItem[];
  route: RouteInfo | null;
  selectedPlace: PlaceItem | null;
  onSelectPlace: (place: PlaceItem | null) => void;
  onMapClickLocation: (coords: { lat: number; lng: number }) => void;
  onAskAboutPlace: (place: PlaceItem) => void;
  center: { lat: number; lng: number };
  zoom: number;
  onViewportChange: (viewport: { lat: number; lng: number; zoom: number }) => void;
  onOpenKeySettings: () => void;
}

const CATEGORY_COLORS: Record<CategoryType, { bg: string; border: string; text: string; label: string }> = {
  restaurant: { bg: 'bg-amber-500', border: 'border-amber-600', text: 'text-amber-500', label: 'Dining' },
  cafe: { bg: 'bg-emerald-500', border: 'border-emerald-600', text: 'text-emerald-500', label: 'Cafe' },
  sight: { bg: 'bg-blue-600', border: 'border-blue-700', text: 'text-blue-600', label: 'Landmark' },
  museum: { bg: 'bg-purple-600', border: 'border-purple-700', text: 'text-purple-600', label: 'Museum' },
  park: { bg: 'bg-green-600', border: 'border-green-700', text: 'text-green-600', label: 'Park' },
  hotel: { bg: 'bg-rose-500', border: 'border-rose-600', text: 'text-rose-500', label: 'Stay' },
  transit: { bg: 'bg-indigo-600', border: 'border-indigo-700', text: 'text-indigo-600', label: 'Transit' },
  shopping: { bg: 'bg-fuchsia-600', border: 'border-fuchsia-700', text: 'text-fuchsia-600', label: 'Shopping' },
  other: { bg: 'bg-slate-700', border: 'border-slate-800', text: 'text-slate-700', label: 'Place' },
};

// Helper inside APIProvider to control camera when places, selectedPlace, or preset center changes
const CameraController: React.FC<{
  center: { lat: number; lng: number };
  zoom: number;
  selectedPlace: PlaceItem | null;
  places: PlaceItem[];
  onViewportChange: (viewport: { lat: number; lng: number; zoom: number }) => void;
}> = ({ center, zoom, selectedPlace, places, onViewportChange }) => {
  const map = useMap();
  const onViewportChangeRef = useRef(onViewportChange);
  onViewportChangeRef.current = onViewportChange;
  const lastIdleCenterRef = useRef<{ lat: number; lng: number; zoom: number } | null>(null);
  const lastPlacesKeyRef = useRef<string>('');

  useEffect(() => {
    if (!map) return;
    if (selectedPlace) {
      map.panTo({ lat: selectedPlace.lat, lng: selectedPlace.lng });
      map.setZoom(16);
      return;
    }

    const placesKey = places.map((p) => `${p.id}:${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join('|');
    if (places.length > 1 && placesKey !== lastPlacesKeyRef.current) {
      lastPlacesKeyRef.current = placesKey;
      try {
        const bounds = new google.maps.LatLngBounds();
        places.forEach((p) => bounds.extend({ lat: p.lat, lng: p.lng }));
        map.fitBounds(bounds, 60);
        return;
      } catch {
        map.panTo(center);
      }
    } else if (places.length <= 1) {
      lastPlacesKeyRef.current = placesKey;
    }

    const idle = lastIdleCenterRef.current;
    const isFromIdle =
      idle &&
      Math.abs(idle.lat - center.lat) < 0.0001 &&
      Math.abs(idle.lng - center.lng) < 0.0001 &&
      idle.zoom === zoom;
    if (!isFromIdle) {
      map.panTo(center);
      map.setZoom(zoom);
    }
  }, [map, selectedPlace, places, center, zoom]);

  useEffect(() => {
    if (!map) return;
    const listener = map.addListener('idle', () => {
      const c = map.getCenter();
      const z = map.getZoom();
      if (c && typeof z === 'number') {
        const next = { lat: c.lat(), lng: c.lng(), zoom: z };
        lastIdleCenterRef.current = next;
        onViewportChangeRef.current(next);
      }
    });
    return () => {
      google.maps.event.removeListener(listener);
    };
  }, [map]);

  return null;
};

// Helper inside APIProvider to draw routes if available
const RoutePolyline: React.FC<{ route: RouteInfo | null }> = ({ route }) => {
  const map = useMap();
  const polylineRef = useRef<google.maps.Polyline | null>(null);

  useEffect(() => {
    if (!map) return;
    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }

    if (route && route.waypoints && route.waypoints.length >= 2) {
      const path = route.waypoints.map((w) => ({ lat: w.lat, lng: w.lng }));
      const polyline = new google.maps.Polyline({
        path,
        geodesic: true,
        strokeColor: '#2563eb',
        strokeOpacity: 0.85,
        strokeWeight: 5,
        map,
      });
      polylineRef.current = polyline;

      const bounds = new google.maps.LatLngBounds();
      path.forEach((pt) => bounds.extend(pt));
      map.fitBounds(bounds, 50);
    }

    return () => {
      if (polylineRef.current) {
        polylineRef.current.setMap(null);
      }
    };
  }, [map, route]);

  return null;
};

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  apiKey,
  places,
  route,
  selectedPlace,
  onSelectPlace,
  onMapClickLocation,
  onAskAboutPlace,
  center,
  zoom,
  onViewportChange,
  onOpenKeySettings,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [clickedTarget, setClickedTarget] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  const filteredPlaces = places.filter((p) => {
    if (activeCategory === 'all') return true;
    return p.category === activeCategory;
  });

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const userCoords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        onViewportChange({ ...userCoords, zoom: 14 });
      },
      (err) => {
        setIsLocating(false);
        console.warn('Geolocation failed:', err.message);
      },
      { timeout: 8000 }
    );
  };

  const handleCitySelect = (loc: PresetLocation) => {
    onViewportChange({
      lat: loc.lat,
      lng: loc.lng,
      zoom: loc.zoom,
    });
  };

  return (
    <div className="relative w-full h-full min-h-[350px] bg-slate-100 flex flex-col overflow-hidden">
      {/* Top Floating Controls Bar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Preset City Dropdown */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <select
            onChange={(e) => {
              const selected = PRESET_LOCATIONS.find((l) => l.name === e.target.value);
              if (selected) handleCitySelect(selected);
            }}
            aria-label="Jump to City"
            className="text-xs font-medium bg-white/95 backdrop-blur-sm border border-slate-200 text-slate-700 px-3 py-1.5 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
            defaultValue=""
          >
            <option value="" disabled>
              Jump to City...
            </option>
            {PRESET_LOCATIONS.map((loc) => (
              <option key={loc.name} value={loc.name}>
                {loc.name}, {loc.country}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleLocateMe}
            title="Go to my location"
            disabled={isLocating}
            className="p-1.5 bg-white/95 backdrop-blur-sm border border-slate-200 text-slate-700 rounded-lg shadow-sm hover:bg-slate-50 transition flex items-center justify-center"
          >
            <LocateFixed className={`w-4 h-4 ${isLocating ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        </div>

        {/* Category Filter Buttons */}
        <div className="hidden lg:flex items-center gap-1 pointer-events-auto bg-white/95 backdrop-blur-sm border border-slate-200 p-1 rounded-lg shadow-sm">
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
              activeCategory === 'all'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            All ({places.length})
          </button>
          {(['sight', 'restaurant', 'cafe', 'museum', 'park'] as CategoryType[]).map((cat) => {
            const count = places.filter((p) => p.category === cat).length;
            if (count === 0 && places.length > 0) return null;
            return (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition ${
                  activeCategory === cat
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {cat} {count > 0 ? `(${count})` : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Target Location Beacon Prompt */}
      {clickedTarget && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 bg-white border border-blue-200 text-slate-800 text-xs px-3 py-2 rounded-xl shadow-lg flex items-center gap-2 animate-in fade-in zoom-in-95">
          <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            Selected point: <strong>{clickedTarget.lat.toFixed(4)}, {clickedTarget.lng.toFixed(4)}</strong>
          </span>
          <button
            onClick={() => {
              onMapClickLocation(clickedTarget);
              setClickedTarget(null);
            }}
            className="ml-1 px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-[11px] font-medium transition flex items-center gap-1"
          >
            <Sparkles className="w-3 h-3" />
            Ask About Here
          </button>
          <button
            onClick={() => setClickedTarget(null)}
            className="p-1 text-slate-400 hover:text-slate-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Active Route Floating Card */}
      {route && (
        <div className="absolute bottom-4 left-4 z-10 max-w-sm bg-white/95 backdrop-blur-md border border-blue-200 rounded-xl p-3 shadow-lg pointer-events-auto">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-blue-700 font-semibold text-xs">
              <RouteIcon className="w-4 h-4" />
              <span>{route.title}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-600">
            {route.distance && (
              <span className="font-medium bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                {route.distance}
              </span>
            )}
            {route.duration && (
              <span className="font-medium bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                {route.duration}
              </span>
            )}
            {route.mode && (
              <span className="text-[11px] text-slate-500 font-medium">
                {route.mode.toLowerCase()}
              </span>
            )}
          </div>
          {route.waypoints && route.waypoints.length > 0 && (
            <div className="mt-2 text-[11px] text-slate-500">
              {route.waypoints.length} stops plotted along route
            </div>
          )}
        </div>
      )}

      {/* Primary Map View Container */}
      <div className="w-full h-full flex-1">
        {apiKey ? (
          <APIProvider apiKey={apiKey} language="en">
            <Map
              mapId="DEMO_MAP_ID"
              defaultCenter={center}
              defaultZoom={zoom}
              gestureHandling="greedy"
              disableDefaultUI={false}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              onClick={(e) => {
                if (e.detail?.latLng) {
                  setClickedTarget({
                    lat: e.detail.latLng.lat,
                    lng: e.detail.latLng.lng,
                  });
                }
              }}
              style={{ width: '100%', height: '100%' }}
            >
              <CameraController
                center={center}
                zoom={zoom}
                selectedPlace={selectedPlace}
                places={filteredPlaces}
                onViewportChange={onViewportChange}
              />
              <RoutePolyline route={route} />

              {/* Advanced Markers */}
              {filteredPlaces.map((place, idx) => {
                const catConfig = CATEGORY_COLORS[place.category] || CATEGORY_COLORS.other;
                const isSelected = selectedPlace?.id === place.id;
                return (
                  <AdvancedMarker
                    key={place.id || `${place.lat}-${place.lng}-${idx}`}
                    position={{ lat: place.lat, lng: place.lng }}
                    onClick={() => onSelectPlace(place)}
                    title={place.name}
                  >
                    <div
                      className={`relative flex items-center justify-center cursor-pointer transition-transform duration-200 ${
                        isSelected ? 'scale-125 z-30' : 'hover:scale-110 z-10'
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-full shadow-md flex items-center justify-center text-white border-2 border-white ${
                          catConfig.bg
                        } ${isSelected ? 'ring-3 ring-blue-500 ring-offset-1' : ''}`}
                      >
                        <MapPin className="w-3.5 h-3.5" />
                      </div>
                      <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-medium pointer-events-none shadow-xs">
                        {place.name}
                      </span>
                    </div>
                  </AdvancedMarker>
                );
              })}

              {/* Clicked beacon marker */}
              {clickedTarget && (
                <AdvancedMarker position={clickedTarget} title="Selected Coordinate">
                  <div className="w-6 h-6 rounded-full bg-blue-600/30 border-2 border-blue-600 animate-ping flex items-center justify-center" />
                </AdvancedMarker>
              )}

              {/* InfoWindow */}
              {selectedPlace && (
                <InfoWindow
                  position={{ lat: selectedPlace.lat, lng: selectedPlace.lng }}
                  onCloseClick={() => onSelectPlace(null)}
                  maxWidth={320}
                >
                  <div className="p-1 space-y-2 text-slate-800 font-sans">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider text-white ${
                            CATEGORY_COLORS[selectedPlace.category]?.bg || 'bg-slate-700'
                          }`}
                        >
                          {CATEGORY_COLORS[selectedPlace.category]?.label || selectedPlace.category}
                        </span>
                        <h3 className="font-semibold text-sm text-slate-900 mt-1 leading-tight">
                          {selectedPlace.name}
                        </h3>
                      </div>
                      {selectedPlace.rating && (
                        <div className="flex items-center gap-1 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded text-xs font-semibold text-amber-800">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                          <span>{selectedPlace.rating.toFixed(1)}</span>
                        </div>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 leading-snug">
                      {selectedPlace.address}
                    </p>

                    {selectedPlace.hours && (
                      <div className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-medium">
                        🕒 {selectedPlace.hours}
                      </div>
                    )}

                    {selectedPlace.highlight && (
                      <p className="text-xs text-slate-700 italic border-l-2 border-blue-500 pl-2">
                        "{selectedPlace.highlight}"
                      </p>
                    )}

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        onClick={() => onAskAboutPlace(selectedPlace)}
                        className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium transition"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Ask Chatbot
                      </button>
                      <a
                        href={
                          selectedPlace.mapsUrl ||
                          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                            `${selectedPlace.name} ${selectedPlace.address}`
                          )}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="px-2 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition flex items-center gap-1"
                        title="View on Google Maps"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </InfoWindow>
              )}
            </Map>
          </APIProvider>
        ) : (
          <FallbackInteractiveMap
            center={center}
            zoom={zoom}
            places={filteredPlaces}
            selectedPlace={selectedPlace}
            route={route}
            onSelectPlace={onSelectPlace}
            onAskAboutPlace={onAskAboutPlace}
            onOpenKeySettings={onOpenKeySettings}
          />
        )}
      </div>
    </div>
  );
};

const FallbackInteractiveMap: React.FC<{
  center: { lat: number; lng: number };
  zoom: number;
  places: PlaceItem[];
  selectedPlace: PlaceItem | null;
  route: RouteInfo | null;
  onSelectPlace: (place: PlaceItem | null) => void;
  onAskAboutPlace: (place: PlaceItem) => void;
  onOpenKeySettings: () => void;
}> = ({
  center,
  zoom,
  places,
  selectedPlace,
  route,
  onSelectPlace,
  onAskAboutPlace,
  onOpenKeySettings,
}) => {
  const scale = Math.pow(2, zoom - 11) * 20;
  const project = (lat: number, lng: number) => {
    const x = 50 + (lng - center.lng) * scale;
    const y = 50 - (lat - center.lat) * scale * 1.3;
    return { x, y };
  };

  return (
    <div className="relative w-full h-full bg-[#e5e3df] overflow-hidden select-none">
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(#94a3b8 1px, transparent 1px), radial-gradient(#cbd5e1 1px, #e5e3df 1px)',
          backgroundSize: '24px 24px',
          backgroundPosition: '0 0, 12px 12px',
        }}
      />

      <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-40">
        <defs>
          <pattern id="roadGrid" width="120" height="120" patternUnits="userSpaceOnUse">
            <path d="M 120 0 L 0 0 0 120" fill="none" stroke="#ffffff" strokeWidth="6" />
            <path d="M 60 0 L 60 120 M 0 60 L 120 60" fill="none" stroke="#f8fafc" strokeWidth="3" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#roadGrid)" />
      </svg>

      {route && route.waypoints.length >= 2 && (
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
          <polyline
            points={route.waypoints
              .map((w) => {
                const pt = project(w.lat, w.lng);
                return `${pt.x}%,${pt.y}%`;
              })
              .join(' ')}
            fill="none"
            stroke="#2563eb"
            strokeWidth="5"
            strokeDasharray="8 4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}

      {places.map((place) => {
        const pt = project(place.lat, place.lng);
        const isSelected = selectedPlace?.id === place.id;
        const catConfig = CATEGORY_COLORS[place.category] || CATEGORY_COLORS.other;
        if (pt.x < -10 || pt.x > 110 || pt.y < -10 || pt.y > 110) return null;

        return (
          <div
            key={place.id}
            onClick={(e) => {
              e.stopPropagation();
              onSelectPlace(place);
            }}
            style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer z-20 transition-transform ${
              isSelected ? 'scale-125 z-30' : 'hover:scale-110'
            }`}
          >
            <div
              className={`w-7 h-7 rounded-full shadow-md flex items-center justify-center text-white border-2 border-white ${
                catConfig.bg
              } ${isSelected ? 'ring-3 ring-blue-500 ring-offset-1' : ''}`}
            >
              <MapPin className="w-3.5 h-3.5" />
            </div>
            <span className="absolute top-8 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 rounded bg-slate-900/85 text-white text-[10px] font-medium shadow-sm">
              {place.name}
            </span>
          </div>
        );
      })}

      {selectedPlace && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 w-80 max-w-[90%] bg-white rounded-xl shadow-2xl border border-slate-200 p-4 animate-in fade-in slide-in-from-bottom-2"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span
                className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold uppercase text-white ${
                  CATEGORY_COLORS[selectedPlace.category]?.bg || 'bg-slate-700'
                }`}
              >
                {selectedPlace.category}
              </span>
              <h4 className="font-semibold text-slate-900 text-sm mt-1">
                {selectedPlace.name}
              </h4>
            </div>
            {selectedPlace.rating && (
              <div className="flex items-center gap-1 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded text-xs font-semibold text-amber-800">
                <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                <span>{selectedPlace.rating}</span>
              </div>
            )}
          </div>
          <p className="text-xs text-slate-600 mt-1">{selectedPlace.address}</p>
          {selectedPlace.hours && (
            <div className="text-[11px] text-emerald-700 mt-1 font-medium">
              🕒 {selectedPlace.hours}
            </div>
          )}
          {selectedPlace.highlight && (
            <p className="text-xs text-slate-600 italic mt-1.5 pl-2 border-l-2 border-blue-400">
              "{selectedPlace.highlight}"
            </p>
          )}
          <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
            <button
              onClick={() => onAskAboutPlace(selectedPlace)}
              className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium transition flex items-center justify-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Ask Chatbot
            </button>
            <button
              onClick={() => onSelectPlace(null)}
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs transition"
            >
              Close
            </button>
          </div>
        </div>
      )}

      <div className="absolute top-14 left-1/2 -translate-x-1/2 z-20 max-w-md bg-white/95 backdrop-blur-md border border-slate-200 text-slate-700 px-4 py-2.5 rounded-xl shadow-lg flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <Key className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            Using simulated map canvas. Connect a <strong>Google Maps Key</strong> or free <strong>Maps Demo Key</strong> for full satellite and vector street tiles.
          </span>
        </div>
        <button
          onClick={onOpenKeySettings}
          className="shrink-0 px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg transition"
        >
          Add Key
        </button>
      </div>

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-40">
        <div className="w-4 h-4 border-2 border-blue-500 rounded-full" />
      </div>
    </div>
  );
};
