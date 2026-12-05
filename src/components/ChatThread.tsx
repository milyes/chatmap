import React, { useEffect, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import {
  Bot,
  User,
  Sparkles,
  Search,
  ExternalLink,
  MapPin,
  AlertCircle,
  Compass,
  CalendarCheck,
  Navigation,
  UtensilsCrossed,
  RotateCcw,
  Download,
  Check,
} from 'lucide-react';
import { ChatMessage, PlaceItem, AssistantRole } from '../types';
import { PlaceCard } from './PlaceCard';
import { RouteCard } from './RouteCard';
import { buildGpxFromPlaces, downloadGpxFile } from '../utils/gpx';

export interface ChatThreadProps {
  messages: ChatMessage[];
  isLoading: boolean;
  currentRole: AssistantRole;
  selectedPlace: PlaceItem | null;
  onFocusPlace: (place: PlaceItem) => void;
  onSelectPrompt: (promptText: string) => void;
  onAskFollowUp: (place: PlaceItem) => void;
}

const roleIconMap: Record<string, React.ReactNode> = {
  Compass: <Compass className="w-5 h-5 text-emerald-600" />,
  CalendarCheck: <CalendarCheck className="w-5 h-5 text-sky-600" />,
  Navigation: <Navigation className="w-5 h-5 text-indigo-600" />,
  UtensilsCrossed: <UtensilsCrossed className="w-5 h-5 text-amber-600" />,
};

export const ChatThread: React.FC<ChatThreadProps> = ({
  messages,
  isLoading,
  currentRole,
  selectedPlace,
  onFocusPlace,
  onSelectPrompt,
  onAskFollowUp,
}) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [exportedPlacesMsgId, setExportedPlacesMsgId] = useState<string | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleExportPlaces = (msgId: string, places: PlaceItem[]) => {
    if (!places.length) return;
    const gpx = buildGpxFromPlaces(places, `Lieux MapChat (${places.length})`);
    downloadGpxFile(gpx, `mapchat-lieux-${places.length}`);
    setExportedPlacesMsgId(msgId);
    setTimeout(() => {
      setExportedPlacesMsgId((prev) => (prev === msgId ? null : prev));
    }, 1800);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-5 bg-slate-50/50">
      {/* Welcome Screen if no messages */}
      {messages.length === 0 && (
        <div className="max-w-lg mx-auto py-8 text-center space-y-5 animate-in fade-in duration-300">
          <div className="w-14 h-14 rounded-2xl bg-white shadow-sm border border-slate-200 flex items-center justify-center mx-auto">
            {roleIconMap[currentRole.iconName] || <Bot className="w-7 h-7 text-blue-600" />}
          </div>

          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
              {currentRole.name}
            </h2>
            <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
              {currentRole.description}
            </p>
          </div>

          {/* Prompt Suggestions */}
          <div className="pt-2 space-y-2">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider text-center">
              Suggested Prompts
            </div>
            <div className="grid gap-2">
              {currentRole.suggestedQueries.map((query, idx) => (
                <button
                  key={idx}
                  onClick={() => onSelectPrompt(query)}
                  className="w-full text-left p-2.5 rounded-xl bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-xs text-slate-700 hover:text-blue-900 transition flex items-center gap-2 group shadow-2xs cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-500 shrink-0 group-hover:scale-110 transition" />
                  <span className="line-clamp-1">{query}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200/80 flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-500">
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-blue-600" />
              Live Maps Data
            </span>
            <span className="flex items-center gap-1">
              <Search className="w-3.5 h-3.5 text-emerald-600" />
              Search Grounded
            </span>
          </div>
        </div>
      )}

      {/* Messages Thread */}
      {messages.map((msg) => {
        const isUser = msg.role === 'user';

        return (
          <div
            key={msg.id}
            className={`flex gap-3 text-sm animate-in fade-in duration-200 ${
              isUser ? 'justify-end' : 'justify-start'
            }`}
          >
            {/* Assistant Avatar */}
            {!isUser && (
              <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 shadow-2xs flex items-center justify-center shrink-0 mt-0.5">
                {roleIconMap[currentRole.iconName] || <Bot className="w-4 h-4 text-blue-600" />}
              </div>
            )}

            {/* Message Bubble Container */}
            <div className={`max-w-[85%] space-y-2.5 ${isUser ? 'items-end' : 'items-start'}`}>
              <div
                className={`rounded-2xl px-4 py-3 leading-relaxed shadow-2xs ${
                  isUser
                    ? 'bg-blue-600 text-white rounded-br-xs'
                    : 'bg-white border border-slate-200/90 text-slate-800 rounded-bl-xs'
                }`}
              >
                {/* Error Banner */}
                {msg.isError && (
                  <div className="flex items-center gap-2 text-rose-600 text-xs mb-2 font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Request Error</span>
                  </div>
                )}

                {/* Markdown text */}
                <div
                  className={`prose prose-sm max-w-none break-words ${
                    isUser
                      ? 'text-white prose-headings:text-white prose-p:text-white prose-a:text-blue-100 prose-strong:text-white'
                      : 'text-slate-800 prose-headings:text-slate-900 prose-a:text-blue-600 prose-strong:text-slate-900'
                  }`}
                >
                  <Markdown>{msg.text}</Markdown>
                </div>

                {/* Assistant Metadata Footer */}
                {!isUser && (
                  <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[10px] text-slate-400">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {msg.isError && msg.retryPrompt ? (
                        <button
                          type="button"
                          onClick={() => onSelectPrompt(msg.retryPrompt!)}
                          disabled={isLoading}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-medium transition disabled:opacity-50"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                          <span>Retry request</span>
                        </button>
                      ) : (
                        <>
                          {msg.modelUsed && (
                            <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">
                              {msg.modelUsed}
                            </span>
                          )}
                          {msg.searchGrounded !== false && (
                            <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                              <Sparkles className="w-2.5 h-2.5 text-emerald-600" />
                              Search Grounded
                            </span>
                          )}
                        </>
                      )}
                    </div>
                    <span>
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                )}
              </div>

              {/* Embedded Route Card if any */}
              {msg.route && <RouteCard route={msg.route} />}

              {/* Embedded Places Grid / Cards if any */}
              {msg.places && msg.places.length > 0 && (
                <div className="space-y-2 mt-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 font-medium px-1">
                    <span className="flex items-center gap-1.5 min-w-0 truncate">
                      <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span className="truncate">
                        Referenced Locations ({msg.places.length})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleExportPlaces(msg.id, msg.places!)}
                      title="Exporter cette liste de lieux au format GPX"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-medium transition whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {exportedPlacesMsgId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>GPX exporté</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-3 h-3" />
                          <span>Exporter en GPX</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-1">
                    {msg.places.map((place) => (
                      <PlaceCard
                        key={place.id}
                        place={place}
                        isSelected={selectedPlace?.id === place.id}
                        onFocusOnMap={onFocusPlace}
                        onAskFollowUp={onAskFollowUp}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Grounding Sources Preview */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="bg-white/80 border border-slate-200/80 rounded-xl p-2.5 text-xs text-slate-600 space-y-1.5">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <Search className="w-3 h-3 text-emerald-600" />
                    <span>Grounding Sources</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {msg.sources.map((src, idx) => (
                      <a
                        key={idx}
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] transition line-clamp-1 max-w-xs"
                      >
                        <span className="truncate">{src.title}</span>
                        <ExternalLink className="w-2.5 h-2.5 shrink-0 text-slate-400" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Avatar */}
            {isUser && (
              <div className="w-8 h-8 rounded-xl bg-blue-600 text-white shadow-2xs flex items-center justify-center shrink-0 mt-0.5">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        );
      })}

      {/* Loading Thinking Indicator */}
      {isLoading && (
        <div className="flex gap-3 text-sm animate-in fade-in duration-200">
          <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 shadow-2xs flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4 text-blue-600 animate-pulse" />
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-xs px-4 py-3 shadow-2xs space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <Sparkles className="w-4 h-4 text-blue-600 animate-spin" />
              <span>Searching Google Maps & live web sources...</span>
            </div>
            <div className="flex gap-1.5 pt-1">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:0.2s]" />
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:0.4s]" />
            </div>
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
};
