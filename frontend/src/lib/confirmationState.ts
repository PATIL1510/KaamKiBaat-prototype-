import type { PendingConfirmationAction } from './voiceTools';

export const PENDING_CONFIRMATION_TTL_MS = 60_000;

export type BasePendingAction = Omit<
  PendingConfirmationAction,
  'createdAt' | 'expiresAt' | 'utteranceSeqAtCreation' | 'status'
>;

export function createPendingAction(
  base: BasePendingAction,
  utteranceSeqAtCreation: number,
  now = Date.now(),
  ttlMs = PENDING_CONFIRMATION_TTL_MS
): PendingConfirmationAction {
  return {
    ...base,
    createdAt: now,
    expiresAt: now + ttlMs,
    utteranceSeqAtCreation,
    status: 'pending',
  };
}

export function isPendingExpired(action: PendingConfirmationAction, now = Date.now()): boolean {
  return now >= action.expiresAt;
}

export function isNewConfirmationUtterance(
  action: PendingConfirmationAction,
  currentUtteranceSeq: number,
  utteranceStartedAt: number | null
): boolean {
  return (
    currentUtteranceSeq > action.utteranceSeqAtCreation ||
    (utteranceStartedAt !== null && utteranceStartedAt > action.createdAt)
  );
}

export function canExecutePendingAction(
  action: PendingConfirmationAction | null,
  executedCallIds: Set<string>,
  now = Date.now()
): { ok: true } | { ok: false; reason: 'none' | 'not_pending' | 'expired' | 'duplicate' } {
  if (!action) return { ok: false, reason: 'none' };
  if (action.status !== 'pending') return { ok: false, reason: 'not_pending' };
  if (isPendingExpired(action, now)) return { ok: false, reason: 'expired' };
  if (executedCallIds.has(action.callId)) return { ok: false, reason: 'duplicate' };
  return { ok: true };
}
