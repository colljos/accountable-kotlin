import { vi } from 'vitest';

/** Stands in for the device's light or dark setting, which jsdom lacks. `prefer` changes it, as the device would. */
export function fakeDeviceTheme(initial: 'light' | 'dark') {
  let prefersDark = initial === 'dark';
  const listeners = new Set<() => void>();
  const query = {
    get matches() {
      return prefersDark;
    },
    addEventListener: (_type: 'change', listener: () => void) =>
      listeners.add(listener),
    removeEventListener: (_type: 'change', listener: () => void) =>
      listeners.delete(listener),
  };
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => query),
  );
  return {
    prefer(mode: 'light' | 'dark') {
      prefersDark = mode === 'dark';
      listeners.forEach((listener) => listener());
    },
    listeners: () => listeners.size,
  };
}
