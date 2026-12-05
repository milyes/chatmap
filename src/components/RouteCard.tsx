import React, { useState } from 'react';
import {
  Route as RouteIcon,
  Footprints,
  Car,
  Train,
  Navigation,
  Download,
  Check,
} from 'lucide-react';
import { RouteInfo } from '../types';
import { buildGpxFromRoute, downloadGpxFile } from '../utils/gpx';

interface RouteCardProps {
  route: RouteInfo;
  onFocusRoute?: () => void;
}

const modeIcons: Record<string, React.ReactNode> = {
  WALK: <Footprints className="w-3.5 h-3.5 text-emerald-600" />,
  DRIVE: <Car className="w-3.5 h-3.5 text-blue-600" />,
  TRANSIT: <Train className="w-3.5 h-3.5 text-purple-600" />,
  BICYCLE: <Navigation className="w-3.5 h-3.5 text-amber-600" />,
};

export const RouteCard: React.FC<RouteCardProps> = ({ route, onFocusRoute }) => {
  const [exported, setExported] = useState(false);
  const canExport = Boolean(route.waypoints && route.waypoints.length > 0);

  const handleExportGpx = () => {
    if (!canExport) return;
    const gpx = buildGpxFromRoute(route);
    downloadGpxFile(gpx, route.title || 'itineraire-mapchat');
    setExported(true);
    setTimeout(() => setExported(false), 1800);
  };

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-3.5 my-2">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 bg-blue-600 text-white rounded-lg shrink-0">
            <RouteIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="font-semibold text-sm text-slate-900 leading-tight">
              {route.title}
            </h4>
            <div className="flex items-center gap-2 text-xs text-slate-600 mt-0.5 flex-wrap">
              {route.mode && (
                <span className="flex items-center gap-1 font-medium text-slate-700">
                  {modeIcons[route.mode] || null}
                  {route.mode.toLowerCase()}
                </span>
              )}
              {route.distance && <span>· {route.distance}</span>}
              {route.duration && <span>· {route.duration}</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {canExport && (
            <button
              type="button"
              onClick={handleExportGpx}
              title="Exporter l'itinéraire au format GPX"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-medium transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              {exported ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>GPX exporté</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Exporter en GPX</span>
                </>
              )}
            </button>
          )}

          {onFocusRoute && (
            <button
              type="button"
              onClick={onFocusRoute}
              className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              Show Route
            </button>
          )}
        </div>
      </div>

      {route.waypoints && route.waypoints.length > 0 && (
        <div className="mt-3 space-y-1.5 border-t border-blue-200/60 pt-2.5">
          <div className="text-xs font-semibold text-slate-500">
            Itinerary Waypoints ({route.waypoints.length} stops)
          </div>
          <div className="relative space-y-2 mt-1.5 pl-4 border-l-2 border-blue-300 ml-1">
            {route.waypoints.map((wp, idx) => (
              <div key={idx} className="relative text-xs">
                <span className="absolute -left-[21px] top-0.5 w-2.5 h-2.5 rounded-full bg-blue-600 ring-2 ring-white" />
                <div className="font-semibold text-slate-800">{wp.name}</div>
                {wp.stepDescription && (
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    {wp.stepDescription}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
