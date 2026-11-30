import React, { useEffect, useRef } from 'react';
import {
  Mic,
  Square,
  X,
  AlertCircle,
  Loader2,
  Volume2,
  Trash2,
  Check,
  ShieldAlert,
} from 'lucide-react';
import { useVoice, type VoiceStatus } from '../../context/VoiceContext';

const STATUS_META: Record<VoiceStatus, { label: string; badgeClass: string }> = {
  idle: {
    label: 'Mic Off',
    badgeClass: 'bg-surface-muted text-text-secondary',
  },
  connecting: {
    label: 'Connecting...',
    badgeClass: 'bg-brand-50 text-brand-700',
  },
  listening: {
    label: 'Listening',
    badgeClass: 'bg-emerald-50 text-accent-green',
  },
  thinking: {
    label: 'Thinking...',
    badgeClass: 'bg-amber-50 text-accent-amber',
  },
  speaking: {
    label: 'Speaking',
    badgeClass: 'bg-brand-100 text-brand-700',
  },
  error: {
    label: 'Error',
    badgeClass: 'bg-red-50 text-accent-red',
  },
};

export const VoiceAssistantWidget: React.FC = () => {
  const {
    status,
    errorMessage,
    isPanelOpen,
    transcriptEntries,
    interimUserText,
    pendingAction,
    pendingSecondsLeft,
    setPanelOpen,
    startVoice,
    stopVoice,
    clearTranscript,
    confirmPendingAction,
    cancelPendingAction,
  } = useVoice();

  const endRef = useRef<HTMLDivElement | null>(null);
  const isActive =
    status === 'connecting' ||
    status === 'listening' ||
    status === 'thinking' ||
    status === 'speaking';
  const meta = STATUS_META[status];

  useEffect(() => {
    if (isPanelOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isPanelOpen, transcriptEntries, interimUserText, pendingAction, status]);

  return (
    <>
      {/* Live Transcript & Confirmation Panel */}
      {isPanelOpen && (
        <div className="fixed bottom-36 right-4 md:bottom-24 md:right-6 z-50 w-[calc(100vw-2rem)] max-w-sm bg-surface rounded-2xl border border-surface-border shadow-card-hover flex flex-col max-h-[68vh]">
          <div className="px-4 py-3 border-b border-surface-border flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-bold text-text-primary truncate">KaamKiBaat Live</span>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${meta.badgeClass}`}>
                {meta.label}
              </span>
            </div>
            <div className="flex items-center gap-1">
              {transcriptEntries.length > 0 && (
                <button
                  type="button"
                  onClick={clearTranscript}
                  className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-soft"
                  title="Clear transcript"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-soft"
                aria-label="Minimize transcript panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-[160px]">
            {errorMessage && status === 'error' && (
              <div className="flex items-start gap-2 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-accent-red">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {transcriptEntries.length === 0 && !interimUserText && !pendingAction ? (
              <p className="text-xs text-text-secondary text-center py-6">
                {isActive
                  ? 'Listening... speak in Hindi, Hinglish, Marathi, or English.'
                  : 'Tap the microphone button to start talking.'}
              </p>
            ) : (
              <>
                {transcriptEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                        entry.role === 'user'
                          ? 'bg-brand-600 text-white'
                          : 'bg-surface-soft border border-surface-border text-text-primary'
                      }`}
                    >
                      <p>{entry.text}</p>
                    </div>
                  </div>
                ))}
                {interimUserText && (
                  <div className="flex justify-end">
                    <div className="max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed bg-brand-400/80 text-white italic">
                      <p>{interimUserText}</p>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Write Tool Confirmation Card */}
            {pendingAction && (
              <div className="rounded-xl border-2 border-amber-300 bg-amber-50 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                    <ShieldAlert className="w-4 h-4 text-accent-amber shrink-0" />
                    <span>Confirm: {pendingAction.title}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-amber-800">
                    {pendingSecondsLeft}s
                  </span>
                </div>

                <div className="bg-white rounded-lg border border-amber-200 p-2.5 space-y-1">
                  {pendingAction.details.map((d) => (
                    <div key={d.label} className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-text-secondary">{d.label}</span>
                      <span className="font-semibold text-text-primary text-right">{d.value}</span>
                    </div>
                  ))}
                </div>

                <p className="text-[11px] text-amber-900">
                  Tap Confirm or say <strong>"Yes / Haan"</strong> (or <strong>"No / Nahi"</strong> to cancel).
                </p>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={pendingAction.status === 'executing'}
                    onClick={() => void confirmPendingAction()}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-accent-green hover:opacity-95 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {pendingAction.status === 'executing' ? 'Saving...' : 'Confirm'}
                  </button>
                  <button
                    type="button"
                    disabled={pendingAction.status === 'executing'}
                    onClick={cancelPendingAction}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-surface-border hover:bg-surface-muted text-text-primary text-xs font-semibold disabled:opacity-50"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          <div className="px-4 py-3 border-t border-surface-border flex items-center justify-between gap-2 bg-surface-soft rounded-b-2xl">
            {isActive ? (
              <button
                type="button"
                onClick={stopVoice}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-accent-red hover:opacity-90 text-white text-xs font-semibold"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                Stop Voice Session
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void startVoice()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
              >
                <Mic className="w-3.5 h-3.5" />
                Start Talking
              </button>
            )}
          </div>
        </div>
      )}

      {/* Floating Mic Button on All Pages */}
      <div className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 flex items-center gap-2">
        {isActive && (
          <button
            type="button"
            onClick={stopVoice}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-accent-red text-white text-xs font-semibold shadow-card-hover hover:opacity-95"
            aria-label="Stop voice assistant"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>Stop</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            if (isActive) {
              setPanelOpen(!isPanelOpen);
            } else {
              void startVoice();
            }
          }}
          aria-label={isActive ? 'Toggle live transcript' : 'Start voice assistant'}
          className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-voice transition-all ${
            status === 'error'
              ? 'bg-accent-red hover:opacity-95'
              : status === 'listening'
              ? 'bg-accent-green animate-pulse'
              : status === 'speaking'
              ? 'bg-brand-700 ring-4 ring-brand-200'
              : status === 'connecting' || status === 'thinking'
              ? 'bg-accent-amber'
              : 'bg-brand-600 hover:bg-brand-700'
          }`}
        >
          {status === 'connecting' || status === 'thinking' ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : status === 'speaking' ? (
            <Volume2 className="w-6 h-6" />
          ) : status === 'error' ? (
            <AlertCircle className="w-6 h-6" />
          ) : (
            <Mic className="w-6 h-6" />
          )}
        </button>
      </div>
    </>
  );
};
