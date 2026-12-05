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
  searchGrounded?: boolean;
  isError?: boolean;
  retryPrompt?: string;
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

export interface ModuleMetadata {
  module: {
    name: string;
    version: string;
    release_tag: string;
    namespace: string;
    status: string;
    release_date: string;
  };
  author: {
    full_name: string;
    organization: string;
    email: string;
    orcid: string;
  };
  security: {
    seal_verified: boolean;
    rectification_applied: boolean;
    sovereignty_level: string;
    network_policy: string;
    sandbox: string;
  };
  traceability: {
    sha256_pack_zip: string;
    protocol: string;
    event_schema: string;
    data_standard: string;
  };
}

export interface PortalMetadata {
  document_type?: string | { fr?: string; en?: string };
  recipient_name?: string;
  status?: string | { code?: string; fr?: string; en?: string };
  event_program?: string;
  issuing_organization?: string;
  verification_url?: string;
  licenses_and_core?: string[];
  portal_description?: string | { fr?: string; en?: string };
}
