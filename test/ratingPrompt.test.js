const {
  applyAnswer,
  INITIAL_RATING_PROMPT_STATE,
  MAX_PROMPTS,
  recordUse,
  reviewUrl,
  shouldPrompt,
} = require('../client/out/ratingPrompt.js');

const START = new Date(2026, 0, 1, 10, 0, 0);
const LATER_SESSION = { isFirstSession: false, promptedThisSession: false };

const daysAfter = (days, hours = 0) => {
  const date = new Date(START);
  date.setDate(date.getDate() + days);
  date.setHours(date.getHours() + hours);
  return date;
};
const stateWithUseDays = (days) => days.reduce((state, day) => recordUse(state, daysAfter(day)), INITIAL_RATING_PROMPT_STATE);
const ELIGIBLE = stateWithUseDays([0, 1, 2, 3, 4]);

test('recordUse counts each calendar day once and keeps the first use time', () => {
  const sameDay = recordUse(recordUse(INITIAL_RATING_PROMPT_STATE, START), daysAfter(0, 5));
  expect(sameDay.useDays).toBe(1);
  expect(sameDay.firstUseAt).toBe(START.getTime());
  expect(recordUse(sameDay, daysAfter(0, 6))).toBe(sameDay);
  expect(recordUse(sameDay, daysAfter(1)).useDays).toBe(2);
  expect(stateWithUseDays([0, 3]).firstUseAt).toBe(START.getTime());
});

test('prompts only after 5 use days and 14 days since the first use', () => {
  expect(shouldPrompt(ELIGIBLE, LATER_SESSION, daysAfter(14))).toBe(true);
  expect(shouldPrompt(ELIGIBLE, LATER_SESSION, daysAfter(13))).toBe(false);
  expect(shouldPrompt(stateWithUseDays([0, 1, 2, 3]), LATER_SESSION, daysAfter(30))).toBe(false);
  expect(shouldPrompt(INITIAL_RATING_PROMPT_STATE, LATER_SESSION, daysAfter(30))).toBe(false);
});

test('never prompts in the first session or twice in one session', () => {
  expect(shouldPrompt(ELIGIBLE, { isFirstSession: true, promptedThisSession: false }, daysAfter(14))).toBe(false);
  expect(shouldPrompt(ELIGIBLE, { isFirstSession: false, promptedThisSession: true }, daysAfter(14))).toBe(false);
});

test('postpones for 30 days after "Later" or a dismissed notification', () => {
  for (const answer of ['later', undefined]) {
    const snoozed = applyAnswer(ELIGIBLE, answer, daysAfter(14));
    expect(shouldPrompt(snoozed, LATER_SESSION, daysAfter(43))).toBe(false);
    expect(shouldPrompt(snoozed, LATER_SESSION, daysAfter(44))).toBe(true);
  }
});

test.each(['rate', 'star', 'never'])('stops permanently after "%s"', (answer) => {
  expect(shouldPrompt(applyAnswer(ELIGIBLE, answer, daysAfter(14)), LATER_SESSION, daysAfter(400))).toBe(false);
});

test(`shows the prompt at most ${MAX_PROMPTS} times`, () => {
  const twice = applyAnswer(applyAnswer(ELIGIBLE, 'later', daysAfter(14)), 'later', daysAfter(44));
  expect(twice.promptCount).toBe(2);
  expect(shouldPrompt(twice, LATER_SESSION, daysAfter(400))).toBe(false);
});

test('reviews on the VS Code Marketplace in VS Code and on Open VSX in other editors', () => {
  const marketplace = 'https://marketplace.visualstudio.com/items?itemName=gmm.gmm-varnish-vscode&ssr=false#review-details';
  expect(reviewUrl('Visual Studio Code', 'gmm', 'gmm-varnish-vscode')).toBe(marketplace);
  expect(reviewUrl('Visual Studio Code - Insiders', 'gmm', 'gmm-varnish-vscode')).toBe(marketplace);
  for (const appName of ['VSCodium', 'Cursor', 'Windsurf']) {
    expect(reviewUrl(appName, 'gmm', 'gmm-varnish-vscode')).toBe('https://open-vsx.org/extension/gmm/gmm-varnish-vscode/reviews');
  }
});
