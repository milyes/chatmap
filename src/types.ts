export type CategoryType =
  | 'restaurant'
  | 'cafe'
  | 'sight'
  | 'hotel'
  | 'park'
  | 'museum'
  | 'transit'
  | 'shopping'
  | 'other';

export interface PlaceItem {
  id: string;
  name: string;
  lat: number;
  lng: number;
  address: string;
  category: CategoryType;
  rating?: number;
  reviewCount?: number;
  priceLevel?: string;
  openNow?: boolean;
  hours?: string;
  description?: string;
  highlight?: string;
  mapsUrl?: string;
  website?: string;
}

export interface RouteWaypoint {
  name: string;
  lat: number;
  lng: number;
  stepDescription?: string;
}

export interface RouteInfo {
  title: string;
  distance?: string;
  duration?: string;
  mode?: 'WALK' | 'DRIVE' | 'TRANSIT' | 'BICYCLE';
  waypoints: RouteWaypoint[];
  instructions?: string[];
}

export interface GroundingSource {
  title: string;
  url: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  modelUsed?: string;
  places?: PlaceItem[];
  route?: RouteInfo;
  sources?: GroundingSource[];
  isError?: boolean;
}

export type ModelId = 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite';

export interface AssistantRole {
  id: string;
  name: string;
  iconName: string;
  description: string;
  defaultModel: ModelId;
  promptPlaceholder: string;
  suggestedQueries: string[];
  systemPrompt: string;
}

export interface MapViewport {
  center: { lat: number; lng: number };
  zoom: number;
  selectedPlaceId?: string | null;
}
