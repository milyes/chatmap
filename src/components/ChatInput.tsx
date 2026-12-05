import React, { useState, useRef, useEffect } from 'react';
import { Send, MapPin, Sparkles, X } from 'lucide-react';
import { AssistantRole } from '../types';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  currentRole: AssistantRole;
  mapCenter: { lat: number; lng: number };
  zoom: number;
  focusedLocationName?: string;
  onClearLocationContext?: () => void;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  isLoading,
  currentRole,
  mapCenter,
  zoom,
  focusedLocationName,
  onClearLocationContext,
}) => {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        140
      )}px`;
    }
  }, [text]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!text.trim() || isLoading) return;
    onSendMessage(text.trim());
    setText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="border-t border-slate-200 bg-white p-3 shrink-0">
      {/* Map Viewport Context Chip */}
      <div className="flex items-center justify-between gap-2 mb-2 px-1 text-[11px] text-slate-500">
        <div className="flex items-center gap-1.5 truncate">
          <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          <span className="truncate">
            Map Focus:{' '}
            <strong className="text-slate-700">
              {focusedLocationName || `${mapCenter.lat.toFixed(3)}, ${mapCenter.lng.toFixed(3)}`}
            </strong>{' '}
            (Zoom {zoom})
          </span>
          {focusedLocationName && onClearLocationContext && (
            <button
              onClick={onClearLocationContext}
              className="text-slate-400 hover:text-slate-600 p-0.5"
              title="Reset"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
        <span className="hidden sm:inline text-slate-400">
          Shift + Enter for new line
        </span>
      </div>

      <form onSubmit={handleSubmit} className="relative flex items-end gap-2">
        <div className="relative flex-1 bg-slate-50 border border-slate-200 focus-within:border-blue-500 focus-within:bg-white rounded-xl transition-all">
          <textarea
            ref={textareaRef}
            rows={1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={currentRole.promptPlaceholder}
            disabled={isLoading}
            className="w-full bg-transparent px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 resize-none focus:outline-none max-h-36 min-h-[42px]"
          />
        </div>

        <button
          type="submit"
          disabled={!text.trim() || isLoading}
          className="h-[42px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:cursor-not-allowed text-white font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm transition shrink-0"
        >
          {isLoading ? (
            <Sparkles className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <span>Send</span>
              <Send className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </form>
    </div>
  );
};
