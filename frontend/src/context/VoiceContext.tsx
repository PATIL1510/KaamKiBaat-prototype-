import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleGenAI, Modality, type LiveServerMessage, type Session } from '@google/genai';
import { api, ApiError } from '../api/client';
import { useBusiness } from './BusinessContext';
import { useToast } from './ToastContext';
import { arrayBufferToBase64, PcmPlaybackQueue } from '../lib/audioUtils';
import {
  ALL_TOOL_DECLARATIONS,
  classifyConfirmationUtterance,
  executeConfirmedWriteAction,
  executeReadTool,
  prepareWriteAction,
  READ_TOOL_NAMES,
  WRITE_TOOL_NAMES,
  type PendingConfirmationAction,
} from '../lib/voiceTools';
import {
  canExecutePendingAction,
  createPendingAction,
  isNewConfirmationUtterance,
} from '../lib/confirmationState';

export type VoiceStatus = 'idle' | 'connecting' | 'listening' | 'thinking' | 'speaking' | 'error';

export interface TranscriptEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  finished: boolean;
  timestamp: string;
}

interface VoiceContextValue {
  status: VoiceStatus;
  errorMessage: string | null;
  isPanelOpen: boolean;
  transcriptEntries: TranscriptEntry[];
  interimUserText: string;
  pendingAction: PendingConfirmationAction | null;
  pendingSecondsLeft: number;
  setPanelOpen: (open: boolean) => void;
  startVoice: () => Promise<void>;
  stopVoice: () => void;
  clearTranscript: () => void;
  confirmPendingAction: () => Promise<void>;
  cancelPendingAction: () => void;
}

const PENDING_TTL_MS = 60_000;

const VoiceContext = createContext<VoiceContextValue | undefined>(undefined);

export const VoiceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { showToast } = useToast();
  const { refreshAll } = useBusiness();
  const navigate = useNavigate();

  const [status, setStatus] = useState<VoiceStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPanelOpen, setPanelOpen] = useState(false);
  const [transcriptEntries, setTranscriptEntries] = useState<TranscriptEntry[]>([]);
  const [interimUserText, setInterimUserText] = useState('');
  const [pendingAction, setPendingAction] = useState<PendingConfirmationAction | null>(null);
  const [pendingSecondsLeft, setPendingSecondsLeft] = useState(0);

  const sessionRef = useRef<Session | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const captureCtxRef = useRef<AudioContext | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const playbackQueueRef = useRef<PcmPlaybackQueue | null>(null);
  const resumptionHandleRef = useRef<string | null>(null);
  const cancelledToolIdsRef = useRef<Set<string>>(new Set());
  const executedCallIdsRef = useRef<Set<string>>(new Set());
  const recentSignaturesRef = useRef<Map<string, { at: number; message: string }>>(new Map());
  const inFlightWritesRef = useRef<Map<string, Promise<void>>>(new Map());
  const pendingActionRef = useRef<PendingConfirmationAction | null>(null);
  const utteranceSeqRef = useRef(0);
  const activeUtteranceBufferRef = useRef('');
  const activeUtteranceStartedAtRef = useRef<number | null>(null);
  const manualStopRef = useRef(false);
  const isReconnectingRef = useRef(false);
  const statusRef = useRef<VoiceStatus>('idle');
  statusRef.current = status;

  const setPendingActionSynced = useCallback((next: PendingConfirmationAction | null) => {
    pendingActionRef.current = next;
    setPendingAction(next);
    if (next) {
      setPendingSecondsLeft(Math.max(0, Math.ceil((next.expiresAt - Date.now()) / 1000)));
    } else {
      setPendingSecondsLeft(0);
    }
  }, []);

  const upsertTranscript = useCallback(
    (role: 'user' | 'assistant', chunk: string, finished: boolean) => {
      if (!chunk && !finished) return;
      setTranscriptEntries((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.role === role && !last.finished) {
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...last,
            text: chunk ? `${last.text}${chunk}` : last.text,
            finished,
          };
          return updated;
        }
        if (!chunk) return prev;
        return [
          ...prev.slice(-39),
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            role,
            text: chunk.trimStart(),
            finished,
            timestamp: new Date().toISOString(),
          },
        ];
      });
    },
    []
  );

  const finalizeOpenTranscripts = useCallback(() => {
    setTranscriptEntries((prev) =>
      prev.map((entry) => (entry.finished ? entry : { ...entry, finished: true }))
    );
  }, []);

  const cancelPendingAction = useCallback(
    (reason = 'Action cancelled.') => {
      const current = pendingActionRef.current;
      if (!current || current.status !== 'pending') return;
      setPendingActionSynced(null);
      showToast(reason, 'info');
      if (sessionRef.current && !manualStopRef.current) {
        try {
          sessionRef.current.sendRealtimeInput({
            text: `[System: User cancelled the pending ${current.title} action. Do not execute it.]`,
          });
        } catch {
          // Ignore send errors
        }
      }
    },
    [setPendingActionSynced, showToast]
  );

  const confirmPendingAction = useCallback(async () => {
    const current = pendingActionRef.current;
    const gate = canExecutePendingAction(current, executedCallIdsRef.current);
    if (!current) return;
    if (!gate.ok) {
      if (gate.reason === 'expired') {
        setPendingActionSynced(null);
        showToast('Pending action expired after 60 seconds.', 'info');
      } else if (gate.reason === 'duplicate') {
        setPendingActionSynced(null);
      }
      return;
    }

    // Lock synchronously to prevent double execution
    executedCallIdsRef.current.add(current.callId);
    setPendingActionSynced({ ...current, status: 'executing' });

    const execPromise = (async () => {
      try {
        const res = await executeConfirmedWriteAction(current);
        recentSignaturesRef.current.set(current.signature, {
          at: Date.now(),
          message: res.message,
        });
        await refreshAll();
        showToast(res.message, 'success');
        setPendingActionSynced(null);

        if (cancelledToolIdsRef.current.has(current.callId)) {
          showToast(
            `Note: tool call was cancelled, but backend already completed: ${res.message}`,
            'info'
          );
          return;
        }

        if (sessionRef.current && !manualStopRef.current) {
          try {
            sessionRef.current.sendRealtimeInput({
              text: `[System: Action confirmed by user and succeeded: ${res.message}]`,
            });
          } catch {
            // Ignore send errors
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Action execution failed.';
        showToast(msg, 'error');
        setPendingActionSynced(null);

        if (sessionRef.current && !manualStopRef.current) {
          try {
            sessionRef.current.sendRealtimeInput({
              text: `[System: Action failed with error: ${msg}. Explain this failure to the user.]`,
            });
          } catch {
            // Ignore send errors
          }
        }
      } finally {
        inFlightWritesRef.current.delete(current.callId);
      }
    })();

    inFlightWritesRef.current.set(current.callId, execPromise);
    await execPromise;
  }, [refreshAll, setPendingActionSynced, showToast]);

  // 60-second expiry countdown for pending confirmation card
  useEffect(() => {
    if (!pendingAction || pendingAction.status !== 'pending') return;
    const timer = window.setInterval(() => {
      const current = pendingActionRef.current;
      if (!current || current.status !== 'pending') return;
      const secs = Math.max(0, Math.ceil((current.expiresAt - Date.now()) / 1000));
      setPendingSecondsLeft(secs);
      if (secs <= 0) {
        setPendingActionSynced(null);
        showToast('Pending confirmation expired after 60 seconds.', 'info');
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pendingAction, setPendingActionSynced, showToast]);

  const cleanupAudioCapture = useCallback(async () => {
    if (workletNodeRef.current) {
      workletNodeRef.current.port.onmessage = null;
      workletNodeRef.current.disconnect();
      workletNodeRef.current = null;
    }
    if (captureCtxRef.current && captureCtxRef.current.state !== 'closed') {
      await captureCtxRef.current.close().catch(() => undefined);
      captureCtxRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }
  }, []);

  const cleanupSession = useCallback(async () => {
    if (sessionRef.current) {
      const active = sessionRef.current;
      sessionRef.current = null;
      try {
        active.sendRealtimeInput({ audioStreamEnd: true });
      } catch {
        // Ignore if socket is already closing
      }
      try {
        active.close();
      } catch {
        // Ignore close errors
      }
    }
  }, []);

  const stopVoice = useCallback(() => {
    manualStopRef.current = true;
    isReconnectingRef.current = false;
    cancelledToolIdsRef.current.clear();
    setPendingActionSynced(null);
    activeUtteranceBufferRef.current = '';
    activeUtteranceStartedAtRef.current = null;
    void cleanupSession();
    void cleanupAudioCapture();
    playbackQueueRef.current?.clear();
    setInterimUserText('');
    finalizeOpenTranscripts();
    setStatus('idle');
  }, [cleanupAudioCapture, cleanupSession, finalizeOpenTranscripts, setPendingActionSynced]);

  const evaluateUtteranceForPendingConfirmation = useCallback(
    (utteranceText: string, startedAt: number | null) => {
      const pending = pendingActionRef.current;
      if (!pending || pending.status !== 'pending') return;
      if (Date.now() >= pending.expiresAt) return;

      // Enforce that the speech is a NEW utterance after the confirmation card appeared
      if (!isNewConfirmationUtterance(pending, utteranceSeqRef.current, startedAt)) return;

      const decision = classifyConfirmationUtterance(utteranceText);
      if (decision === 'yes') {
        void confirmPendingAction();
      } else if (decision === 'no') {
        cancelPendingAction('Cancelled by voice.');
      }
    },
    [cancelPendingAction, confirmPendingAction]
  );

  const handleToolCalls = useCallback(
    async (message: LiveServerMessage) => {
      const calls = message.toolCall?.functionCalls;
      if (!calls || calls.length === 0) return;

      setStatus('thinking');
      const functionResponses = [];

      for (const call of calls) {
        const callName = call.name || '';
        const callId = call.id || `${callName}-${Date.now()}`;
        const args = (call.args as Record<string, unknown>) || {};

        if (cancelledToolIdsRef.current.has(callId)) {
          cancelledToolIdsRef.current.delete(callId);
          continue;
        }

        let responsePayload: Record<string, unknown>;

        if (READ_TOOL_NAMES.has(callName)) {
          try {
            responsePayload = await executeReadTool(callName, args, navigate);
          } catch (err) {
            responsePayload = {
              error: err instanceof Error ? err.message : 'Tool execution failed.',
            };
          }
        } else if (WRITE_TOOL_NAMES.has(callName)) {
          if (executedCallIdsRef.current.has(callId)) {
            responsePayload = {
              alreadyExecuted: true,
              message: 'This tool call was already executed.',
            };
          } else {
            try {
              const prepared = await prepareWriteAction(callId, callName, args);
              if (prepared.kind === 'error') {
                responsePayload = prepared.payload;
              } else {
                const recent = recentSignaturesRef.current.get(prepared.action.signature);
                if (recent && Date.now() - recent.at < 8000) {
                  responsePayload = {
                    alreadyExecuted: true,
                    message: recent.message,
                  };
                } else if (
                  pendingActionRef.current &&
                  pendingActionRef.current.status === 'pending' &&
                  pendingActionRef.current.signature === prepared.action.signature &&
                  Date.now() < pendingActionRef.current.expiresAt
                ) {
                  responsePayload = {
                    status: 'confirmation_required',
                    confirmationId: pendingActionRef.current.callId,
                    summary: pendingActionRef.current.summary,
                    message:
                      'Confirmation card is already displayed. Ask the user to tap Confirm or say yes/haan (or no/nahi to cancel).',
                  };
                } else {
                  const action = createPendingAction(
                    prepared.action,
                    utteranceSeqRef.current,
                    Date.now(),
                    PENDING_TTL_MS
                  );
                  setPendingActionSynced(action);
                  setPanelOpen(true);
                  responsePayload = {
                    status: 'confirmation_required',
                    confirmationId: action.callId,
                    summary: action.summary,
                    message:
                      'Confirmation card shown to user. Repeat the exact details and ask the user to confirm by tapping Confirm or saying yes/haan, or say no/nahi to cancel.',
                  };
                }
              }
            } catch (err) {
              responsePayload = {
                error: err instanceof Error ? err.message : 'Validation failed.',
              };
            }
          }
        } else {
          responsePayload = { error: `Unknown or disallowed tool: ${callName}` };
        }

        if (cancelledToolIdsRef.current.has(callId)) {
          cancelledToolIdsRef.current.delete(callId);
          continue;
        }

        functionResponses.push({
          id: call.id,
          name: callName,
          response: { result: responsePayload },
        });
      }

      if (functionResponses.length > 0 && sessionRef.current && !manualStopRef.current) {
        try {
          sessionRef.current.sendToolResponse({ functionResponses });
        } catch {
          // Socket send failures handled by onerror/onclose
        }
      }
    },
    [navigate, setPendingActionSynced]
  );

  const handleServerMessage = useCallback(
    (message: LiveServerMessage, onGoAway: () => void) => {
      if (message.sessionResumptionUpdate) {
        const update = message.sessionResumptionUpdate;
        if (update.resumable && update.newHandle) {
          resumptionHandleRef.current = update.newHandle;
        }
      }

      if (message.goAway) {
        onGoAway();
        return;
      }

      if (message.toolCallCancellation?.ids) {
        for (const id of message.toolCallCancellation.ids) {
          cancelledToolIdsRef.current.add(id);
          if (pendingActionRef.current?.callId === id && pendingActionRef.current.status === 'pending') {
            setPendingActionSynced(null);
            showToast('Pending action was cancelled.', 'info');
          }
          if (inFlightWritesRef.current.has(id)) {
            showToast(
              'Tool call cancelled while request was already sent to backend; checking result without retrying.',
              'info'
            );
          }
        }
      }

      if (message.toolCall?.functionCalls?.length) {
        void handleToolCalls(message);
      }

      const content = message.serverContent;
      if (!content) return;

      if (content.interrupted) {
        playbackQueueRef.current?.clear();
        setInterimUserText('');
        finalizeOpenTranscripts();
        if (!manualStopRef.current) {
          setStatus('listening');
        }
        return;
      }

      if (content.interimInputTranscription?.text) {
        if (activeUtteranceStartedAtRef.current === null) {
          activeUtteranceStartedAtRef.current = Date.now();
        }
        setInterimUserText(content.interimInputTranscription.text);
      }

      if (content.inputTranscription) {
        setInterimUserText('');
        const txt = content.inputTranscription.text || '';
        const done = Boolean(content.inputTranscription.finished);
        if (activeUtteranceStartedAtRef.current === null && txt) {
          activeUtteranceStartedAtRef.current = Date.now();
        }
        if (txt) {
          activeUtteranceBufferRef.current += txt;
        }
        upsertTranscript('user', txt, done);

        if (done) {
          utteranceSeqRef.current += 1;
          const completedText = activeUtteranceBufferRef.current.trim();
          const startedAt = activeUtteranceStartedAtRef.current;
          activeUtteranceBufferRef.current = '';
          activeUtteranceStartedAtRef.current = null;
          if (completedText) {
            evaluateUtteranceForPendingConfirmation(completedText, startedAt);
          }
          if (statusRef.current === 'listening') {
            setStatus('thinking');
          }
        }
      }

      if (content.outputTranscription) {
        // Flush any buffered user utterance when assistant starts responding
        if (activeUtteranceBufferRef.current.trim()) {
          utteranceSeqRef.current += 1;
          const completedText = activeUtteranceBufferRef.current.trim();
          const startedAt = activeUtteranceStartedAtRef.current;
          activeUtteranceBufferRef.current = '';
          activeUtteranceStartedAtRef.current = null;
          evaluateUtteranceForPendingConfirmation(completedText, startedAt);
        }
        const txt = content.outputTranscription.text || '';
        const done = Boolean(content.outputTranscription.finished);
        upsertTranscript('assistant', txt, done);
      }

      if (content.modelTurn?.parts) {
        for (const part of content.modelTurn.parts) {
          if (part.inlineData?.data && part.inlineData.mimeType?.startsWith('audio/')) {
            setStatus('speaking');
            playbackQueueRef.current?.enqueuePcm24k(part.inlineData.data);
          }
        }
      }

      if (content.turnComplete || content.generationComplete) {
        finalizeOpenTranscripts();
        if (statusRef.current === 'thinking') {
          setStatus('listening');
        }
      }
    },
    [
      evaluateUtteranceForPendingConfirmation,
      finalizeOpenTranscripts,
      handleToolCalls,
      setPendingActionSynced,
      showToast,
      upsertTranscript,
    ]
  );

  const connectLiveSession = useCallback(
    async (isReconnect = false) => {
      const { token } = await api.getVoiceToken();
      const ai = new GoogleGenAI({
        apiKey: token,
        httpOptions: { apiVersion: 'v1alpha' },
      });

      const session = await ai.live.connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          contextWindowCompression: {
            slidingWindow: {},
          },
          tools: [{ functionDeclarations: ALL_TOOL_DECLARATIONS }],
          sessionResumption: resumptionHandleRef.current
            ? { handle: resumptionHandleRef.current }
            : {},
        },
        callbacks: {
          onopen: () => {
            if (!manualStopRef.current) {
              setErrorMessage(null);
              setStatus('listening');
            }
          },
          onmessage: (msg) => {
            handleServerMessage(msg, () => {
              if (manualStopRef.current || isReconnectingRef.current) return;
              isReconnectingRef.current = true;
              void cleanupSession()
                .then(() => connectLiveSession(true))
                .catch((err) => {
                  const messageText =
                    err instanceof Error ? err.message : 'Session reconnection failed.';
                  setErrorMessage(messageText);
                  setStatus('error');
                  showToast(messageText, 'error');
                  void cleanupAudioCapture();
                })
                .finally(() => {
                  isReconnectingRef.current = false;
                });
            });
          },
          onerror: (errEvent) => {
            if (manualStopRef.current) return;
            const msg = errEvent?.message || 'Voice connection error.';
            setErrorMessage(msg);
            setStatus('error');
            showToast(msg, 'error');
          },
          onclose: (closeEvent) => {
            if (manualStopRef.current || isReconnectingRef.current) return;
            const reason = closeEvent?.reason || '';
            const wasAbnormal = closeEvent?.code && closeEvent.code !== 1000;
            if (wasAbnormal || /expired|token|unauthorized/i.test(reason)) {
              const msg = /expired|token/i.test(reason)
                ? 'Voice session token expired. Tap the mic to reconnect.'
                : reason || 'Voice connection closed unexpectedly.';
              setErrorMessage(msg);
              setStatus('error');
              showToast(msg, 'error');
            } else {
              setStatus('idle');
            }
            void cleanupAudioCapture();
            playbackQueueRef.current?.clear();
          },
        },
      });

      sessionRef.current = session;
      if (!isReconnect) {
        setStatus('listening');
      }
    },
    [cleanupAudioCapture, cleanupSession, handleServerMessage, showToast]
  );

  const startVoice = useCallback(async () => {
    if (
      statusRef.current === 'connecting' ||
      statusRef.current === 'listening' ||
      statusRef.current === 'speaking' ||
      statusRef.current === 'thinking'
    ) {
      setPanelOpen(true);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode === 'undefined') {
      const msg = 'This browser does not support AudioWorklet microphone streaming.';
      setErrorMessage(msg);
      setStatus('error');
      setPanelOpen(true);
      showToast(msg, 'error');
      return;
    }

    manualStopRef.current = false;
    cancelledToolIdsRef.current.clear();
    activeUtteranceBufferRef.current = '';
    activeUtteranceStartedAtRef.current = null;
    setErrorMessage(null);
    setPanelOpen(true);
    setStatus('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      micStreamRef.current = stream;

      if (!playbackQueueRef.current) {
        playbackQueueRef.current = new PcmPlaybackQueue((isPlaying) => {
          if (manualStopRef.current) return;
          if (isPlaying) {
            setStatus('speaking');
          } else if (statusRef.current === 'speaking') {
            setStatus('listening');
          }
        });
      }

      await connectLiveSession(false);

      const captureCtx = new AudioContext({ sampleRate: 16000 });
      captureCtxRef.current = captureCtx;
      if (captureCtx.state === 'suspended') {
        await captureCtx.resume();
      }
      await captureCtx.audioWorklet.addModule('/pcm-capture-worklet.js');

      const source = captureCtx.createMediaStreamSource(stream);
      const workletNode = new AudioWorkletNode(captureCtx, 'pcm-capture-processor');
      workletNodeRef.current = workletNode;

      workletNode.port.onmessage = (event: MessageEvent<ArrayBuffer>) => {
        if (manualStopRef.current || !sessionRef.current) return;
        const base64 = arrayBufferToBase64(event.data);
        try {
          sessionRef.current.sendRealtimeInput({
            audio: {
              mimeType: 'audio/pcm;rate=16000',
              data: base64,
            },
          });
        } catch {
          // Socket send failures handled by onerror/onclose
        }
      };

      const silentGain = captureCtx.createGain();
      silentGain.gain.value = 0;
      source.connect(workletNode);
      workletNode.connect(silentGain);
      silentGain.connect(captureCtx.destination);
    } catch (err) {
      await cleanupSession();
      await cleanupAudioCapture();

      let friendly = 'Could not start voice assistant.';
      if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
        friendly = 'Microphone permission denied. Please allow microphone access to talk.';
      } else if (err instanceof DOMException && err.name === 'NotFoundError') {
        friendly = 'No microphone detected on this device.';
      } else if (err instanceof ApiError) {
        friendly =
          err.status === 429
            ? err.message || 'Rate limit reached. Please wait a minute and try again.'
            : err.message;
      } else if (err instanceof TypeError && /fetch|network/i.test(err.message)) {
        friendly = 'Network connection lost. Check your internet and try again.';
      } else if (err instanceof Error) {
        friendly = err.message;
      }

      setErrorMessage(friendly);
      setStatus('error');
      showToast(friendly, 'error');
    }
  }, [cleanupAudioCapture, cleanupSession, connectLiveSession, showToast]);

  useEffect(() => {
    return () => {
      manualStopRef.current = true;
      void cleanupSession();
      void cleanupAudioCapture();
      void playbackQueueRef.current?.close();
    };
  }, [cleanupAudioCapture, cleanupSession]);

  return (
    <VoiceContext.Provider
      value={{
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
        clearTranscript: () => {
          setInterimUserText('');
          setTranscriptEntries([]);
        },
        confirmPendingAction,
        cancelPendingAction: () => cancelPendingAction('Action cancelled.'),
      }}
    >
      {children}
    </VoiceContext.Provider>
  );
};

export function useVoice() {
  const ctx = useContext(VoiceContext);
  if (!ctx) throw new Error('useVoice must be used within VoiceProvider');
  return ctx;
}
