const DAY_MS = 24 * 60 * 60 * 1000;

/** Distinct days with a successful validation required before asking. */
export const MIN_USE_DAYS = 5;

/** Days since the first successful validation required before asking. */
export const MIN_DAYS_SINCE_FIRST_USE = 14;

/** Days a "Later" answer postpones the next prompt. */
export const SNOOZE_DAYS = 30;

/** Maximum number of times the prompt is ever shown. */
export const MAX_PROMPTS = 2;

export const REPOSITORY_URL = 'https://github.com/JuanTorchia/gmm-varnish-vscode';

export interface RatingPromptState {
  readonly firstUseAt?: number;
  readonly lastUseDay?: string;
  readonly useDays: number;
  readonly promptCount: number;
  readonly snoozedUntil?: number;
  readonly done: boolean;
}

export interface RatingPromptSession {
  readonly isFirstSession: boolean;
  readonly promptedThisSession: boolean;
}

/** The user's answer to the prompt; `undefined` means the notification was dismissed. */
export type RatingPromptAnswer = 'rate' | 'star' | 'later' | 'never' | undefined;

export const INITIAL_RATING_PROMPT_STATE: RatingPromptState = { useDays: 0, promptCount: 0, done: false };

/** Records a successful use, counting each local calendar day once. */
export function recordUse(state: RatingPromptState, now: Date): RatingPromptState {
  const day = localDayKey(now);
  if (state.lastUseDay === day) return state;
  return { ...state, firstUseAt: state.firstUseAt ?? now.getTime(), lastUseDay: day, useDays: state.useDays + 1 };
}

export function shouldPrompt(state: RatingPromptState, session: RatingPromptSession, now: Date): boolean {
  if (session.isFirstSession || session.promptedThisSession) return false;
  if (state.done || state.promptCount >= MAX_PROMPTS) return false;
  if (state.firstUseAt === undefined || state.useDays < MIN_USE_DAYS) return false;
  if (now.getTime() - state.firstUseAt < MIN_DAYS_SINCE_FIRST_USE * DAY_MS) return false;
  return state.snoozedUntil === undefined || now.getTime() >= state.snoozedUntil;
}

export function applyAnswer(state: RatingPromptState, answer: RatingPromptAnswer, now: Date): RatingPromptState {
  const shown = { ...state, promptCount: state.promptCount + 1 };
  if (answer === 'rate' || answer === 'star' || answer === 'never') return { ...shown, done: true };
  return { ...shown, snoozedUntil: now.getTime() + SNOOZE_DAYS * DAY_MS };
}

/**
 * Review page for the host's extension gallery: the VS Code Marketplace in Microsoft VS Code,
 * Open VSX elsewhere (VSCodium, Cursor, Windsurf...).
 */
export function reviewUrl(appName: string, publisher: string, name: string): string {
  if (appName.includes('Visual Studio Code')) {
    return `https://marketplace.visualstudio.com/items?itemName=${encodeURIComponent(`${publisher}.${name}`)}&ssr=false#review-details`;
  }
  return `https://open-vsx.org/extension/${encodeURIComponent(publisher)}/${encodeURIComponent(name)}/reviews`;
}

function localDayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}
