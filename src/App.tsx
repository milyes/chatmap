import { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { InteractiveMap } from './components/InteractiveMap';
import { ChatThread } from './components/ChatThread';
import { ChatInput } from './components/ChatInput';
import { ApiKeyModal } from './components/ApiKeyModal';
import { ModuleMetadataModal } from './components/ModuleMetadataModal';
import { ASSISTANT_ROLES, PRESET_LOCATIONS } from './data/roles';
import { ChatMessage, PlaceItem, RouteInfo, AssistantRole, ModelId } from './types';
import { Map as MapIcon, MessageSquare } from 'lucide-react';

export default function App() {
  const [currentRole, setCurrentRole] = useState<AssistantRole>(ASSISTANT_ROLES[0]);
  const [selectedModel, setSelectedModel] = useState<ModelId>('gemini-4-hydrogen');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Map state
  const [places, setPlaces] = useState<PlaceItem[]>([]);
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<PlaceItem | null>(null);
  const [center, setCenter] = useState<{ lat: number; lng: number }>({
    lat: 48.8566,
    lng: 2.3522,
  });
  const [zoom, setZoom] = useState<number>(13);
  const [focusedLocationName, setFocusedLocationName] = useState<string>('Paris');

  // Google Maps API Key & Quota State
  const [mapsApiKey, setMapsApiKey] = useState<string>('');
  const [isKeyModalOpen, setIsKeyModalOpen] = useState<boolean>(false);
  const [isMetadataModalOpen, setIsMetadataModalOpen] = useState<boolean>(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState<boolean>(false);

  // Mobile View Tab ('chat' | 'map')
  const [mobileTab, setMobileTab] = useState<'chat' | 'map'>('chat');

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  // Load server config on startup
  useEffect(() => {
    async function loadConfig() {
      try {
        const storedKey = localStorage.getItem('gmp_api_key');
        if (storedKey) {
          setMapsApiKey(storedKey);
          return;
        }
        const envKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) || '';
        if (envKey) {
          setMapsApiKey(envKey);
          return;
        }
        const res = await fetch('/api/config');
        if (res.ok) {
          const data = await res.json();
          if (data.mapsKey) {
            setMapsApiKey(data.mapsKey);
          }
        }
      } catch (err) {
        console.warn('Failed to load map key configuration:', err);
      }
    }
    loadConfig();
  }, []);

  const handleSaveApiKey = (newKey: string) => {
    setMapsApiKey(newKey);
    if (newKey) {
      localStorage.setItem('gmp_api_key', newKey);
    } else {
      localStorage.removeItem('gmp_api_key');
    }
  };

  const handleSelectRole = (role: AssistantRole) => {
    setCurrentRole(role);
  };

  const handleResetChat = () => {
    setMessages([]);
    setPlaces([]);
    setRoute(null);
    setSelectedPlace(null);
  };

  const handleViewportChange = useCallback(
    (viewport: { lat: number; lng: number; zoom: number }) => {
      setCenter({ lat: viewport.lat, lng: viewport.lng });
      setZoom(viewport.zoom);

      const matchedCity = PRESET_LOCATIONS.find((city) => {
        const dLat = Math.abs(city.lat - viewport.lat);
        const dLng = Math.abs(city.lng - viewport.lng);
        return dLat < 0.1 && dLng < 0.1;
      });
      if (matchedCity) {
        setFocusedLocationName(matchedCity.name);
      } else {
        setFocusedLocationName('');
      }
    },
    []
  );

  const handleSendMessage = async (text: string) => {
    const userMsgId = `user-${Date.now()}`;
    const userMessage: ChatMessage = {
      id: userMsgId,
      role: 'user',
      text,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const historyPayload = messages.map((m) => ({
        role: m.role,
        text: m.text,
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: historyPayload,
          modelChoice: selectedModel,
          role: currentRole.id,
          mapContext: {
            lat: center.lat,
            lng: center.lng,
            zoom,
            cityName: focusedLocationName,
          },
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({ error: 'Request failed' }));
        const friendlyMsg =
          errData.error ||
          (res.status === 429
            ? 'Gemini API quota or rate limit exceeded (429). Please wait a moment or check your billing/quota in Settings > Secrets.'
            : `Server responded with status ${res.status}`);

        const errorMsg: ChatMessage = {
          id: `error-${Date.now()}`,
          role: 'model',
          text: friendlyMsg,
          timestamp: Date.now(),
          isError: true,
          retryPrompt: text,
        };
        setMessages((prev) => [...prev, errorMsg]);
        return;
      }

      const data = await res.json();

      const newPlaces: PlaceItem[] = (data.places || []).map(
        (p: Partial<PlaceItem>, idx: number) => ({
          id: p.id || `place-${Date.now()}-${idx}`,
          name: p.name || 'Location',
          lat: Number(p.lat),
          lng: Number(p.lng),
          address: p.address || '',
          category: p.category || 'sight',
          rating: p.rating ? Number(p.rating) : undefined,
          reviewCount: p.reviewCount ? Number(p.reviewCount) : undefined,
          priceLevel: p.priceLevel,
          hours: p.hours,
          highlight: p.highlight,
          mapsUrl: p.mapsUrl,
          website: p.website,
        })
      );

      if (newPlaces.length > 0) {
        setPlaces((prev) => {
          const map = new Map<string, PlaceItem>();
          prev.forEach((p) => map.set(`${p.name}-${p.lat.toFixed(3)}`, p));
          newPlaces.forEach((p) => map.set(`${p.name}-${p.lat.toFixed(3)}`, p));
          return Array.from(map.values());
        });

        setCenter({ lat: newPlaces[0].lat, lng: newPlaces[0].lng });
        setSelectedPlace(newPlaces[0]);
      }

      if (data.route) {
        setRoute(data.route);
      }

      const assistantMsg: ChatMessage = {
        id: `model-${Date.now()}`,
        role: 'model',
        text: data.text || '',
        timestamp: Date.now(),
        modelUsed: data.modelUsed || selectedModel,
        places: newPlaces,
        route: data.route || undefined,
        sources: data.sources || [],
        searchGrounded: data.searchGrounded,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Failed to retrieve response';
      const errorMsg: ChatMessage = {
        id: `error-${Date.now()}`,
        role: 'model',
        text: `Unable to reach the assistant service: ${errMsg}. Please try again.`,
        timestamp: Date.now(),
        isError: true,
        retryPrompt: text,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFocusPlace = (place: PlaceItem) => {
    setSelectedPlace(place);
    setCenter({ lat: place.lat, lng: place.lng });
    setZoom(16);
    setMobileTab('map');
  };

  const handleAskAboutPlace = (place: PlaceItem) => {
    setMobileTab('chat');
    handleSendMessage(
      `Tell me more about ${place.name} in ${place.address}. What is special about it, when is the best time to visit, and what are practical tips?`
    );
  };

  const handleMapClickLocation = (coords: { lat: number; lng: number }) => {
    setMobileTab('chat');
    handleSendMessage(
      `What are the best points of interest, dining options, or notable landmarks near coordinates ${coords.lat.toFixed(
        4
      )}, ${coords.lng.toFixed(4)}?`
    );
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-white text-slate-900 antialiased">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Top Application Header */}
      <Header
        currentRole={currentRole}
        onSelectRole={handleSelectRole}
        selectedModel={selectedModel}
        onSelectModel={setSelectedModel}
        onResetChat={handleResetChat}
        onOpenSettings={() => setIsKeyModalOpen(true)}
        onOpenMetadata={() => setIsMetadataModalOpen(true)}
        hasMapsKey={Boolean(mapsApiKey)}
      />

      {/* Mobile View Toggle Bar */}
      <div className="md:hidden flex border-b border-slate-200 bg-slate-50 shrink-0">
        <button
          onClick={() => setMobileTab('chat')}
          className={`flex-1 py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
            mobileTab === 'chat'
              ? 'bg-white text-blue-600 border-b-2 border-blue-600'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Chatbot ({messages.length})</span>
        </button>
        <button
          onClick={() => setMobileTab('map')}
          className={`flex-1 py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
            mobileTab === 'map'
              ? 'bg-white text-blue-600 border-b-2 border-blue-600'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <MapIcon className="w-4 h-4" />
          <span>Interactive Map ({places.length})</span>
        </button>
      </div>

      {/* Main Split Layout */}
      <main className="flex-1 flex overflow-hidden">
        {/* Left: Chatbot Thread & Input Column */}
        <section
          className={`w-full md:w-[420px] lg:w-[480px] xl:w-[520px] shrink-0 flex flex-col border-r border-slate-200 bg-white h-full ${
            mobileTab === 'chat' ? 'flex' : 'hidden md:flex'
          }`}
        >
          <ChatThread
            messages={messages}
            isLoading={isLoading}
            currentRole={currentRole}
            selectedPlace={selectedPlace}
            onFocusPlace={handleFocusPlace}
            onSelectPrompt={handleSendMessage}
            onAskFollowUp={handleAskAboutPlace}
          />
          <ChatInput
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
            currentRole={currentRole}
            mapCenter={center}
            zoom={zoom}
            focusedLocationName={focusedLocationName}
            onClearLocationContext={() => setFocusedLocationName('')}
          />
        </section>

        {/* Right: Interactive Map Canvas Column */}
        <section
          className={`flex-1 h-full relative ${
            mobileTab === 'map' ? 'flex' : 'hidden md:flex'
          }`}
        >
          <InteractiveMap
            apiKey={mapsApiKey}
            places={places}
            route={route}
            selectedPlace={selectedPlace}
            onSelectPlace={setSelectedPlace}
            onMapClickLocation={handleMapClickLocation}
            onAskAboutPlace={handleAskAboutPlace}
            center={center}
            zoom={zoom}
            onViewportChange={handleViewportChange}
            onOpenKeySettings={() => setIsKeyModalOpen(true)}
          />
        </section>
      </main>

      {/* API Key Modal */}
      <ApiKeyModal
        isOpen={isKeyModalOpen}
        onClose={() => setIsKeyModalOpen(false)}
        currentKey={mapsApiKey}
        onSaveKey={handleSaveApiKey}
      />

      {/* Module Metadata & Seal Modal */}
      <ModuleMetadataModal
        isOpen={isMetadataModalOpen}
        onClose={() => setIsMetadataModalOpen(false)}
      />
    </div>
  );
}
