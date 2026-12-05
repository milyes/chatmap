import React from 'react';
import {
  MapPin,
  Sparkles,
  Bot,
  Settings,
  Compass,
  CalendarCheck,
  Navigation,
  UtensilsCrossed,
  RotateCcw,
  Zap,
  ShieldCheck,
} from 'lucide-react';
import { ASSISTANT_ROLES } from '../data/roles';
import { AssistantRole, ModelId } from '../types';

interface HeaderProps {
  currentRole: AssistantRole;
  onSelectRole: (role: AssistantRole) => void;
  selectedModel: ModelId;
  onSelectModel: (model: ModelId) => void;
  onResetChat: () => void;
  onOpenSettings: () => void;
  onOpenMetadata: () => void;
  hasMapsKey: boolean;
}

const roleIcons: Record<string, React.ReactNode> = {
  Compass: <Compass className="w-4 h-4 text-emerald-600" />,
  CalendarCheck: <CalendarCheck className="w-4 h-4 text-sky-600" />,
  Navigation: <Navigation className="w-4 h-4 text-indigo-600" />,
  UtensilsCrossed: <UtensilsCrossed className="w-4 h-4 text-amber-600" />,
};

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  onSelectRole,
  selectedModel,
  onSelectModel,
  onResetChat,
  onOpenSettings,
  onOpenMetadata,
  hasMapsKey,
}) => {
  return (
    <header className="h-16 border-b border-slate-200 bg-white/95 backdrop-blur-sm px-4 flex items-center justify-between shrink-0 z-20">
      {/* Brand & Status */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
          <MapPin className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-semibold text-slate-900 tracking-tight">
              Interactive Map Chatbot
            </h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Sparkles className="w-3 h-3 text-emerald-500" />
              Search Grounding
            </span>
          </div>
          <p className="text-xs text-slate-500 hidden sm:block">
            Real-time Google Maps geospatial intelligence & multi-turn assistant
          </p>
        </div>
      </div>

      {/* Center / Right controls */}
      <div className="flex items-center gap-2">
        {/* Role Selector */}
        <div className="relative group">
          <button
            type="button"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50/70 hover:bg-slate-100 text-xs font-medium text-slate-700 transition"
          >
            {roleIcons[currentRole.iconName] || <Bot className="w-4 h-4" />}
            <span className="hidden md:inline">{currentRole.name}</span>
            <span className="md:hidden">Role</span>
          </button>

          <div className="absolute right-0 mt-1 w-64 p-2 bg-white rounded-xl shadow-lg border border-slate-200 hidden group-hover:block z-30">
            <div className="px-2 py-1 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Chatbot Role
            </div>
            {ASSISTANT_ROLES.map((role) => (
              <button
                key={role.id}
                onClick={() => onSelectRole(role)}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-start gap-2.5 transition ${
                  currentRole.id === role.id
                    ? 'bg-blue-50 text-blue-900 font-medium'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="mt-0.5">{roleIcons[role.iconName]}</div>
                <div>
                  <div className="font-medium text-slate-900">{role.name}</div>
                  <div className="text-slate-500 text-[11px] leading-tight line-clamp-2">
                    {role.description}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Model Selector */}
        <div className="relative group">
          <button
            type="button"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition"
          >
            {selectedModel === 'gemini-3.1-flash-lite' ? (
              <Zap className="w-3.5 h-3.5 text-amber-500" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            )}
            <span className="hidden lg:inline">{selectedModel}</span>
            <span className="lg:hidden text-slate-600 font-mono text-[11px]">
              {selectedModel.replace('gemini-', '')}
            </span>
          </button>

          <div className="absolute right-0 mt-1 w-64 p-2 bg-white rounded-xl shadow-lg border border-slate-200 hidden group-hover:block z-30">
            <div className="px-2 py-1 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Gemini Engine
            </div>
            <button
              onClick={() => onSelectModel('gemini-4-hydrogen')}
              className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-start gap-2 transition ${
                selectedModel === 'gemini-4-hydrogen'
                  ? 'bg-blue-50 text-blue-900 font-medium'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Sparkles className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
              <div>
                <div className="font-medium text-slate-900">gemini-4-hydrogen</div>
                <div className="text-slate-500 text-[11px]">
                  Balanced Gemini 4 intelligence with live Google Search Grounding
                </div>
              </div>
            </button>

            <button
              onClick={() => onSelectModel('gemini-3.1-flash-lite')}
              className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-start gap-2 transition ${
                selectedModel === 'gemini-3.1-flash-lite'
                  ? 'bg-blue-50 text-blue-900 font-medium'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Zap className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
              <div>
                <div className="font-medium text-slate-900">gemini-3.1-flash-lite</div>
                <div className="text-slate-500 text-[11px]">
                  Ultra-low latency for rapid location Q&A and quick checks
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* New Conversation Button */}
        <button
          type="button"
          onClick={onResetChat}
          title="Clear Conversation"
          className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Module Metadata / Seal */}
        <button
          type="button"
          onClick={onOpenMetadata}
          title="Module Metadata & Seal Verification"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition whitespace-nowrap shrink-0"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span className="hidden md:inline">Metadata</span>
        </button>

        {/* Map Key / Settings */}
        <button
          type="button"
          onClick={onOpenSettings}
          title="Map & API Configuration"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition whitespace-nowrap shrink-0 ${
            hasMapsKey
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Settings className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">
            {hasMapsKey ? 'Maps Key Active' : 'Maps Config'}
          </span>
        </button>
      </div>
    </header>
  );
};
