import { PlaceItem, RouteInfo } from '../types';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeFilename(baseName: string, fallback = 'mapchat-parcours'): string {
  const normalized = baseName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${normalized || fallback}.gpx`;
}

function isValidCoordinate(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

export function buildGpxFromRoute(route: RouteInfo): string {
  const nowIso = new Date().toISOString();
  const title = route.title || 'Itinéraire MapChat';
  const metaParts = [route.mode, route.distance, route.duration].filter(Boolean);
  const desc = metaParts.length > 0 ? metaParts.join(' · ') : 'Itinéraire exporté depuis MapChat';

  const validWaypoints = (route.waypoints || []).filter((wp) =>
    isValidCoordinate(wp.lat, wp.lng)
  );

  const wptXml = validWaypoints
    .map((wp, idx) => {
      const wpName = escapeXml(wp.name || `Étape ${idx + 1}`);
      const wpDesc = wp.stepDescription
        ? `\n    <desc>${escapeXml(wp.stepDescription)}</desc>`
        : '';
      return `  <wpt lat="${wp.lat.toFixed(6)}" lon="${wp.lng.toFixed(6)}">\n    <name>${wpName}</name>${wpDesc}\n  </wpt>`;
    })
    .join('\n');

  const rteptXml = validWaypoints
    .map((wp, idx) => {
      const wpName = escapeXml(wp.name || `Étape ${idx + 1}`);
      const wpDesc = wp.stepDescription
        ? `\n      <desc>${escapeXml(wp.stepDescription)}</desc>`
        : '';
      return `    <rtept lat="${wp.lat.toFixed(6)}" lon="${wp.lng.toFixed(6)}">\n      <name>${wpName}</name>${wpDesc}\n    </rtept>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Interactive Map Chatbot" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${escapeXml(title)}</name>
    <desc>${escapeXml(desc)}</desc>
    <time>${nowIso}</time>
  </metadata>
${wptXml ? `${wptXml}\n` : ''}  <rte>
    <name>${escapeXml(title)}</name>
    <desc>${escapeXml(desc)}</desc>
${rteptXml}
  </rte>
</gpx>
`;
}

export function buildGpxFromPlaces(
  places: PlaceItem[],
  listTitle = 'Lieux sélectionnés MapChat'
): string {
  const nowIso = new Date().toISOString();
  const validPlaces = places.filter((p) => isValidCoordinate(p.lat, p.lng));

  const wptXml = validPlaces
    .map((place) => {
      const descParts = [
        place.address,
        place.hours ? `Horaires: ${place.hours}` : undefined,
        place.highlight,
      ].filter(Boolean);
      const descLine =
        descParts.length > 0
          ? `\n    <desc>${escapeXml(descParts.join(' — '))}</desc>`
          : '';
      const typeLine = place.category
        ? `\n    <type>${escapeXml(place.category)}</type>`
        : '';
      const linkLine = place.mapsUrl
        ? `\n    <link href="${escapeXml(place.mapsUrl)}" />`
        : '';

      return `  <wpt lat="${place.lat.toFixed(6)}" lon="${place.lng.toFixed(6)}">\n    <name>${escapeXml(place.name)}</name>${descLine}${typeLine}${linkLine}\n  </wpt>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Interactive Map Chatbot" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${escapeXml(listTitle)}</name>
    <desc>${validPlaces.length} lieu(x) exporté(s) depuis Interactive Map Chatbot</desc>
    <time>${nowIso}</time>
  </metadata>
${wptXml}
</gpx>
`;
}

export function downloadGpxFile(gpxContent: string, baseFilename: string): void {
  const filename = sanitizeFilename(baseFilename);
  const blob = new Blob([gpxContent], {
    type: 'application/gpx+xml;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
