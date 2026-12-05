import { AssistantRole } from '../types';

export const ASSISTANT_ROLES: AssistantRole[] = [
  {
    id: 'local_guide',
    name: 'Local City Guide',
    iconName: 'Compass',
    description: 'Expert on neighborhood secrets, top attractions, open hours, and local tips.',
    defaultModel: 'gemini-4-hydrogen',
    promptPlaceholder: 'Ask about popular sights, local markets, or neighborhood vibes...',
    suggestedQueries: [
      'Top 4 historic landmarks in Paris with current hours',
      'Quiet scenic parks near Central Park with good views',
      'What are the best art museums in Tokyo open today?',
      'Tell me the best viewpoints in San Francisco',
    ],
    systemPrompt: 'You are an expert Local City Guide with real-time knowledge of Google Maps data.',
  },
  {
    id: 'travel_planner',
    name: 'Travel & Itinerary Architect',
    iconName: 'CalendarCheck',
    description: 'Specializes in timed schedules, efficient walking tours, and multi-stop day trips.',
    defaultModel: 'gemini-4-hydrogen',
    promptPlaceholder: 'Ask for a 1-day walking tour, half-day itinerary, or weekend plan...',
    suggestedQueries: [
      'Plan a 3-hour morning walking tour of Rome from the Colosseum',
      'Curate a relaxed 1-day itinerary in Kyoto exploring Gion and Arashiyama',
      'Design a half-day culture and coffee walk in London Soho & Covent Garden',
      'Plan an afternoon waterfront tour in Barcelona',
    ],
    systemPrompt: 'You are an elite Travel & Itinerary Architect focused on logical, walkable schedules.',
  },
  {
    id: 'route_navigator',
    name: 'Transit & Route Navigator',
    iconName: 'Navigation',
    description: 'Focuses on distances, walking shortcuts, transit connections, and route guidance.',
    defaultModel: 'gemini-4-hydrogen',
    promptPlaceholder: 'Ask for distances, walking routes between landmarks, or transit advice...',
    suggestedQueries: [
      'What is the walking route and distance from the Louvre to Notre-Dame?',
      'How do I walk from Times Square to the High Line with scenic stops?',
      'Route from Shibuya Crossing to Meiji Shrine with stops on Cat Street',
      'Walking directions from Fisherman Wharf to Coit Tower',
    ],
    systemPrompt: 'You are a Spatial Routing & Transit Specialist providing precise waypoints and distances.',
  },
  {
    id: 'foodie_critic',
    name: 'Culinary & Cafe Explorer',
    iconName: 'UtensilsCrossed',
    description: 'Up-to-date insight into authentic eateries, specialty coffee, bakeries, and dinner spots.',
    defaultModel: 'gemini-4-hydrogen',
    promptPlaceholder: 'Ask for top-rated cafes, authentic ramen, romantic dinner spots...',
    suggestedQueries: [
      'Best third-wave specialty coffee shops in Tokyo with verified ratings',
      'Authentic trattorias in Florence near Santa Croce with high ratings',
      'Top sourdough bakeries and pastry shops in Paris open in the morning',
      'Casual late-night food spots near Manhattan Lower East Side',
    ],
    systemPrompt: 'You are a Michelin-grade Food & Culinary Connoisseur with real-time restaurant reviews.',
  },
];

export interface PresetLocation {
  name: string;
  country: string;
  lat: number;
  lng: number;
  zoom: number;
}

export const PRESET_LOCATIONS: PresetLocation[] = [
  { name: 'Paris', country: 'France', lat: 48.8566, lng: 2.3522, zoom: 13 },
  { name: 'Tokyo', country: 'Japan', lat: 35.6762, lng: 139.6503, zoom: 13 },
  { name: 'New York', country: 'United States', lat: 40.7128, lng: -74.006, zoom: 13 },
  { name: 'London', country: 'United Kingdom', lat: 51.5074, lng: -0.1278, zoom: 13 },
  { name: 'San Francisco', country: 'United States', lat: 37.7749, lng: -122.4194, zoom: 13 },
  { name: 'Rome', country: 'Italy', lat: 41.9028, lng: 12.4964, zoom: 13 },
  { name: 'Barcelona', country: 'Spain', lat: 41.3879, lng: 2.1699, zoom: 13 },
  { name: 'Kyoto', country: 'Japan', lat: 35.0116, lng: 135.7681, zoom: 13 },
];
