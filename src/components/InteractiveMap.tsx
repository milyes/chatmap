import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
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
  Layers,
  ChevronDown,
  ChevronUp,
  Check,
  UtensilsCrossed,
  Coffee,
  Landmark,
  Building2,
  Trees,
  BedDouble,
  Train,
  ShoppingBag,
  Info,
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

const CATEGORY_COLORS: Record<
  CategoryType,
  {
    bg: string;
    border: string;
    text: string;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  restaurant: {
    bg: 'bg-amber-500',
    border: 'border-amber-600',
    text: 'text-amber-500',
    label: 'Restaurant',
    description: 'Dining & eateries',
    icon: UtensilsCrossed,
  },
  cafe: {
    bg: 'bg-emerald-500',
    border: 'border-emerald-600',
    text: 'text-emerald-500',
    label: 'Cafe',
    description: 'Coffee & bakeries',
    icon: Coffee,
  },
  sight: {
    bg: 'bg-blue-600',
    border: 'border-blue-700',
    text: 'text-blue-600',
    label: 'Landmark',
    description: 'Sights & monuments',
    icon: Landmark,
  },
  museum: {
    bg: 'bg-purple-600',
    border: 'border-purple-700',
    text: 'text-purple-600',
    label: 'Museum',
    description: 'Art & history',
    icon: Building2,
  },
  park: {
    bg: 'bg-green-600',
    border: 'border-green-700',
    text: 'text-green-600',
    label: 'Park',
    description: 'Gardens & nature',
    icon: Trees,
  },
  hotel: {
    bg: 'bg-rose-500',
    border: 'border-rose-600',
    text: 'text-rose-500',
    label: 'Hotel',
    description: 'Lodging & stays',
    icon: BedDouble,
  },
  transit: {
    bg: 'bg-indigo-600',
    border: 'border-indigo-700',
    text: 'text-indigo-600',
    label: 'Transit',
    description: 'Stations & hubs',
    icon: Train,
  },
  shopping: {
    bg: 'bg-fuchsia-600',
    border: 'border-fuchsia-700',
    text: 'text-fuchsia-600',
    label: 'Shopping',
    description: 'Markets & stores',
    icon: ShoppingBag,
  },
  other: {
    bg: 'bg-slate-700',
    border: 'border-slate-800',
    text: 'text-slate-700',
    label: 'Place',
    description: 'General locations',
    icon: MapPin,
  },
};

const LEGEND_CATEGORIES: CategoryType[] = [
  'sight',
  'restaurant',
  'cafe',
  'museum',
  'park',
  'hotel',
  'transit',
  'shopping',
  'other',
];

type MapStyleId = 'standard' | 'dark' | 'satellite' | 'hybrid' | 'terrain' | 'retro';

interface MapStyleOption {
  id: MapStyleId;
  label: string;
  description: string;
  swatchClass: string;
  mapId?: string;
  mapTypeId: 'roadmap' | 'satellite' | 'hybrid' | 'terrain';
  colorScheme?: 'LIGHT' | 'DARK';
  styles?: google.maps.MapTypeStyle[];
}

const RETRO_MAP_STYLES: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#ebe3cd' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#523735' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#f5f1e6' }] },
  {
    featureType: 'administrative',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#c9b2a6' }],
  },
  {
    featureType: 'administrative.land_parcel',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#dcd2be' }],
  },
  {
    featureType: 'administrative.land_parcel',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#ae9e90' }],
  },
  {
    featureType: 'landscape.natural',
    elementType: 'geometry',
    stylers: [{ color: '#dfd2ae' }],
  },
  {
    featureType: 'poi',
    elementType: 'geometry',
    stylers: [{ color: '#dfd2ae' }],
  },
  {
    featureType: 'poi',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#93817c' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'geometry.fill',
    stylers: [{ color: '#a5b076' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#447530' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#f5f1e6' }],
  },
  {
    featureType: 'road.arterial',
    elementType: 'geometry',
    stylers: [{ color: '#fdfcf8' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{ color: '#f8c967' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#e9bc62' }],
  },
  {
    featureType: 'road.highway.controlled_access',
    elementType: 'geometry',
    stylers: [{ color: '#e98d58' }],
  },
  {
    featureType: 'road.highway.controlled_access',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#db8555' }],
  },
  {
    featureType: 'road.local',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#806b63' }],
  },
  {
    featureType: 'transit.line',
    elementType: 'geometry',
    stylers: [{ color: '#dfd2ae' }],
  },
  {
    featureType: 'transit.line',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#8f7d77' }],
  },
  {
    featureType: 'transit.line',
    elementType: 'labels.text.stroke',
    stylers: [{ color: '#ebe3cd' }],
  },
  {
    featureType: 'transit.station',
    elementType: 'geometry',
    stylers: [{ color: '#dfd2ae' }],
  },
  {
    featureType: 'water',
    elementType: 'geometry.fill',
    stylers: [{ color: '#b9d3c2' }],
  },
  {
    featureType: 'water',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#92998d' }],
  },
];

const MAP_STYLE_OPTIONS: MapStyleOption[] = [
  {
    id: 'standard',
    label: 'Standard',
    description: 'Default vector street map',
    swatchClass: 'bg-slate-100 border-slate-300',
    mapId: 'DEMO_MAP_ID',
    mapTypeId: 'roadmap',
    colorScheme: 'LIGHT',
  },
  {
    id: 'dark',
    label: 'Dark',
    description: 'Low-glare dark vector theme',
    swatchClass: 'bg-slate-800 border-slate-600',
    mapId: 'DEMO_MAP_ID',
    mapTypeId: 'roadmap',
    colorScheme: 'DARK',
  },
  {
    id: 'satellite',
    label: 'Satellite',
    description: 'Aerial satellite imagery',
    swatchClass: 'bg-emerald-900 border-emerald-700',
    mapId: 'DEMO_MAP_ID',
    mapTypeId: 'satellite',
    colorScheme: 'DARK',
  },
  {
    id: 'hybrid',
    label: 'Hybrid',
    description: 'Satellite with street labels',
    swatchClass: 'bg-teal-900 border-teal-600',
    mapId: 'DEMO_MAP_ID',
    mapTypeId: 'hybrid',
    colorScheme: 'DARK',
  },
  {
    id: 'terrain',
    label: 'Terrain',
    description: 'Topographic elevation relief',
    swatchClass: 'bg-lime-100 border-lime-400',
    mapId: 'DEMO_MAP_ID',
    mapTypeId: 'terrain',
    colorScheme: 'LIGHT',
  },
  {
    id: 'retro',
    label: 'Retro',
    description: 'Vintage warm parchment style',
    swatchClass: 'bg-[#ebe3cd] border-[#c9b79c]',
    mapTypeId: 'roadmap',
    styles: RETRO_MAP_STYLES,
  },
];

// Custom OverlayView marker used for raster styled maps (e.g. Retro) where mapId is omitted
const RetroOverlayMarker: React.FC<{
  position: { lat: number; lng: number };
  onClick?: () => void;
  title?: string;
  children: React.ReactNode;
}> = ({ position, onClick, title, children }) => {
  const map = useMap();
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const onClickRef = useRef(onClick);
  onClickRef.current = onClick;
  const posRef = useRef(position);
  posRef.current = position;
  const overlayRef = useRef<google.maps.OverlayView | null>(null);

  useEffect(() => {
    if (!map) return;

    const div = document.createElement('div');
    div.style.position = 'absolute';
    div.style.transform = 'translate(-50%, -50%)';
    div.style.cursor = onClickRef.current ? 'pointer' : 'default';
    if (title) div.title = title;

    const handleClick = (e: MouseEvent) => {
      e.stopPropagation();
      onClickRef.current?.();
    };
    div.addEventListener('click', handleClick);

    class ReactMarkerOverlay extends google.maps.OverlayView {
      onAdd() {
        const panes = this.getPanes();
        google.maps.OverlayView.preventMapHitsAndGesturesFrom(div);
        panes?.overlayMouseTarget.appendChild(div);
      }
      draw() {
        const projection = this.getProjection();
        if (!projection) return;
        const point = projection.fromLatLngToDivPixel(
          new google.maps.LatLng(posRef.current.lat, posRef.current.lng)
        );
        if (point) {
          div.style.left = `${point.x}px`;
          div.style.top = `${point.y}px`;
        }
      }
      onRemove() {
        div.remove();
      }
    }

    const overlay = new ReactMarkerOverlay();
    overlay.setMap(map);
    overlayRef.current = overlay;
    setContainer(div);

    return () => {
      div.removeEventListener('click', handleClick);
      overlay.setMap(null);
      overlayRef.current = null;
      setContainer(null);
    };
  }, [map, title]);

  useEffect(() => {
    overlayRef.current?.draw();
  }, [position.lat, position.lng]);

  return container ? createPortal(children, container) : null;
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
    lastIdleCenterRef.current = null;
    lastPlacesKeyRef.current = '';
  }, [map]);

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
  const [mapStyleId, setMapStyleId] = useState<MapStyleId>('standard');
  const [isStyleMenuOpen, setIsStyleMenuOpen] = useState(false);
  const [isLegendOpen, setIsLegendOpen] = useState(true);
  const styleMenuRef = useRef<HTMLDivElement>(null);

  const activeStyle =
    MAP_STYLE_OPTIONS.find((opt) => opt.id === mapStyleId) || MAP_STYLE_OPTIONS[0];

  useEffect(() => {
    if (!isStyleMenuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (styleMenuRef.current && !styleMenuRef.current.contains(event.target as Node)) {
        setIsStyleMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isStyleMenuOpen]);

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

          {/* Visual Style Switcher Dropdown */}
          <div className="relative" ref={styleMenuRef}>
            <button
              type="button"
              onClick={() => setIsStyleMenuOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={isStyleMenuOpen}
              aria-label="Map visual style"
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/95 backdrop-blur-sm border border-slate-200 text-slate-700 rounded-lg shadow-sm hover:bg-slate-50 transition text-xs font-medium cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className={`w-2.5 h-2.5 rounded-full border shrink-0 ${activeStyle.swatchClass}`} />
              <span>{activeStyle.label}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                  isStyleMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isStyleMenuOpen && (
              <div
                role="listbox"
                aria-label="Select map style"
                className="absolute left-0 mt-1.5 w-56 bg-white/98 backdrop-blur-md border border-slate-200 rounded-xl shadow-xl p-1.5 z-30"
              >
                <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Map Visual Style
                </div>
                {MAP_STYLE_OPTIONS.map((opt) => {
                  const isActive = opt.id === activeStyle.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => {
                        setMapStyleId(opt.id);
                        setIsStyleMenuOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                        isActive
                          ? 'bg-blue-50 text-blue-900 font-medium'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-3.5 h-3.5 rounded-full border shrink-0 ${opt.swatchClass}`}
                        />
                        <div className="min-w-0">
                          <div className="font-medium leading-tight">{opt.label}</div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {opt.description}
                          </div>
                        </div>
                      </div>
                      {isActive && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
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

      {/* Map Category Icons Legend Overlay */}
      <div className="absolute top-14 right-3 z-10 pointer-events-auto flex flex-col items-end">
        {isLegendOpen ? (
          <div className="w-60 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl shadow-lg overflow-hidden">
            <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
              <div className="flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="text-xs font-semibold text-slate-800">
                  Map Icons Legend
                </span>
              </div>
              <div className="flex items-center gap-1">
                {activeCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setActiveCategory('all')}
                    className="text-[10px] font-medium text-blue-600 hover:text-blue-700 px-1.5 py-0.5 rounded hover:bg-blue-50 transition cursor-pointer"
                  >
                    Show all
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsLegendOpen(false)}
                  aria-label="Collapse map legend"
                  title="Collapse legend"
                  className="p-0.5 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition cursor-pointer"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-2 grid grid-cols-1 gap-0.5 max-h-72 overflow-y-auto">
              {LEGEND_CATEGORIES.map((cat) => {
                const config = CATEGORY_COLORS[cat];
                const IconComp = config.icon;
                const count = places.filter((p) => p.category === cat).length;
                const isActive = activeCategory === cat;

                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(isActive ? 'all' : cat)}
                    title={`Filter map by ${config.label}`}
                    className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left transition cursor-pointer ${
                      isActive
                        ? 'bg-blue-50 ring-1 ring-blue-200'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-white border border-white shadow-xs shrink-0 ${config.bg}`}
                      >
                        <IconComp className="w-3 h-3" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-slate-800 leading-tight">
                          {config.label}
                        </div>
                        <div className="text-[10px] text-slate-500 leading-tight truncate">
                          {config.description}
                        </div>
                      </div>
                    </div>
                    {count > 0 && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="px-3 py-1.5 border-t border-slate-100 bg-slate-50/50 text-[10px] text-slate-500 flex items-center justify-between gap-2">
              <span>Click a category to filter</span>
              <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                <span className="w-3 h-0.5 bg-blue-600 rounded-full inline-block" />
                Route
              </span>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setIsLegendOpen(true)}
            aria-label="Show map icons legend"
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/95 backdrop-blur-sm border border-slate-200 text-slate-700 rounded-lg shadow-sm hover:bg-slate-50 transition text-xs font-medium cursor-pointer"
          >
            <Info className="w-3.5 h-3.5 text-blue-600" />
            <span>Legend</span>
          </button>
        )}
      </div>

      {/* Primary Map View Container */}
      <div className="w-full h-full flex-1">
        {apiKey ? (
          <APIProvider apiKey={apiKey} language="en">
            <Map
              key={activeStyle.mapId ? `vec-${activeStyle.colorScheme || 'LIGHT'}` : 'raster-retro'}
              mapId={activeStyle.mapId}
              mapTypeId={activeStyle.mapTypeId}
              colorScheme={activeStyle.colorScheme}
              styles={activeStyle.styles}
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

              {/* Place Markers (AdvancedMarker for vector/satellite, RetroOverlayMarker for raster Retro) */}
              {filteredPlaces.map((place, idx) => {
                const catConfig = CATEGORY_COLORS[place.category] || CATEGORY_COLORS.other;
                const MarkerIcon = catConfig.icon;
                const isSelected = selectedPlace?.id === place.id;
                const markerContent = (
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
                      <MarkerIcon className="w-3.5 h-3.5" />
                    </div>
                    <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-medium pointer-events-none shadow-xs">
                      {place.name}
                    </span>
                  </div>
                );

                if (!activeStyle.mapId) {
                  return (
                    <RetroOverlayMarker
                      key={place.id || `${place.lat}-${place.lng}-${idx}`}
                      position={{ lat: place.lat, lng: place.lng }}
                      onClick={() => onSelectPlace(place)}
                      title={place.name}
                    >
                      {markerContent}
                    </RetroOverlayMarker>
                  );
                }

                return (
                  <AdvancedMarker
                    key={place.id || `${place.lat}-${place.lng}-${idx}`}
                    position={{ lat: place.lat, lng: place.lng }}
                    onClick={() => onSelectPlace(place)}
                    title={place.name}
                  >
                    {markerContent}
                  </AdvancedMarker>
                );
              })}

              {/* Clicked beacon marker */}
              {clickedTarget &&
                (activeStyle.mapId ? (
                  <AdvancedMarker position={clickedTarget} title="Selected Coordinate">
                    <div className="w-6 h-6 rounded-full bg-blue-600/30 border-2 border-blue-600 animate-ping flex items-center justify-center" />
                  </AdvancedMarker>
                ) : (
                  <RetroOverlayMarker position={clickedTarget} title="Selected Coordinate">
                    <div className="w-6 h-6 rounded-full bg-blue-600/30 border-2 border-blue-600 animate-ping flex items-center justify-center" />
                  </RetroOverlayMarker>
                ))}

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
            mapStyleId={mapStyleId}
            onSelectPlace={onSelectPlace}
            onAskAboutPlace={onAskAboutPlace}
            onOpenKeySettings={onOpenKeySettings}
          />
        )}
      </div>
    </div>
  );
};

const FALLBACK_CANVAS_STYLES: Record<
  MapStyleId,
  { bg: string; roadPrimary: string; roadSecondary: string; dot: string }
> = {
  standard: {
    bg: 'bg-[#e5e3df]',
    roadPrimary: '#ffffff',
    roadSecondary: '#f8fafc',
    dot: '#94a3b8',
  },
  dark: {
    bg: 'bg-[#1e293b]',
    roadPrimary: '#334155',
    roadSecondary: '#475569',
    dot: '#64748b',
  },
  satellite: {
    bg: 'bg-[#14332b]',
    roadPrimary: '#1f4d40',
    roadSecondary: '#2c6655',
    dot: '#3f7d69',
  },
  hybrid: {
    bg: 'bg-[#163832]',
    roadPrimary: '#38bdf8',
    roadSecondary: '#2dd4bf',
    dot: '#5eead4',
  },
  terrain: {
    bg: 'bg-[#dce7d5]',
    roadPrimary: '#f7f9f4',
    roadSecondary: '#eef3ea',
    dot: '#84a98c',
  },
  retro: {
    bg: 'bg-[#ebe3cd]',
    roadPrimary: '#f5f1e6',
    roadSecondary: '#dfd2ae',
    dot: '#c9b2a6',
  },
};

const FallbackInteractiveMap: React.FC<{
  center: { lat: number; lng: number };
  zoom: number;
  places: PlaceItem[];
  selectedPlace: PlaceItem | null;
  route: RouteInfo | null;
  mapStyleId: MapStyleId;
  onSelectPlace: (place: PlaceItem | null) => void;
  onAskAboutPlace: (place: PlaceItem) => void;
  onOpenKeySettings: () => void;
}> = ({
  center,
  zoom,
  places,
  selectedPlace,
  route,
  mapStyleId,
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
  const canvasStyle = FALLBACK_CANVAS_STYLES[mapStyleId] || FALLBACK_CANVAS_STYLES.standard;

  return (
    <div className={`relative w-full h-full ${canvasStyle.bg} overflow-hidden select-none transition-colors duration-300`}>
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `radial-gradient(${canvasStyle.dot} 1px, transparent 1px)`,
          backgroundSize: '24px 24px',
        }}
      />

      <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-40">
        <defs>
          <pattern id="roadGrid" width="120" height="120" patternUnits="userSpaceOnUse">
            <path d="M 120 0 L 0 0 0 120" fill="none" stroke={canvasStyle.roadPrimary} strokeWidth="6" />
            <path d="M 60 0 L 60 120 M 0 60 L 120 60" fill="none" stroke={canvasStyle.roadSecondary} strokeWidth="3" />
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
        const MarkerIcon = catConfig.icon;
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
              <MarkerIcon className="w-3.5 h-3.5" />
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
