export type ThemeChoice = 'light' | 'dark' | 'system';

export const THEME_CHOICES: readonly ThemeChoice[] = [
  'light',
  'dark',
  'system',
];

// The old Dark mode button saved 'light' or 'dark' under this key, so its choice carries over.
const STORAGE_KEY = 'accountable-theme';
const DEVICE_PREFERS_DARK = '(prefers-color-scheme: dark)';

const isThemeChoice = (value: unknown): value is ThemeChoice =>
  THEME_CHOICES.includes(value as ThemeChoice);

/** The saved choice, or Light when there is none. */
export function readThemeChoice(): ThemeChoice {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  return isThemeChoice(saved) ? saved : 'light';
}

const setMode = (mode: 'light' | 'dark') => {
  document.documentElement.dataset.theme = mode;
};

// The page has one theme, so one listener follows the device; showing another choice replaces it.
let stopFollowingDevice = () => {};

/** Shows the choice on the page now and, for System, again whenever the device's setting changes. */
export function showTheme(choice: ThemeChoice): void {
  stopFollowingDevice();
  stopFollowingDevice = () => {};
  if (choice !== 'system') {
    setMode(choice);
    return;
  }
  const device = window.matchMedia(DEVICE_PREFERS_DARK);
  const follow = () => setMode(device.matches ? 'dark' : 'light');
  follow();
  device.addEventListener('change', follow);
  stopFollowingDevice = () => device.removeEventListener('change', follow);
}

/** Saves the choice in browser storage and shows it. */
export function chooseTheme(choice: ThemeChoice): void {
  window.localStorage.setItem(STORAGE_KEY, choice);
  showTheme(choice);
}
