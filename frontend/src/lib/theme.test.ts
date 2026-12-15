import { beforeEach, describe, expect, it } from 'vitest';
import { fakeDeviceTheme } from '../test/fakeDevice';
import { chooseTheme, readThemeChoice, showTheme } from './theme';

const mode = () => document.documentElement.dataset.theme;

describe('theme', () => {
  beforeEach(() => {
    window.localStorage.clear();
    showTheme('light');
  });

  it('is Light when nothing is saved, or the saved value is not a choice', () => {
    expect(readThemeChoice()).toBe('light');

    window.localStorage.setItem('accountable-theme', 'purple');

    expect(readThemeChoice()).toBe('light');
  });

  it('saves Dark and System and reads them back', () => {
    fakeDeviceTheme('light');

    chooseTheme('dark');
    expect(readThemeChoice()).toBe('dark');
    expect(mode()).toBe('dark');

    chooseTheme('system');
    expect(readThemeChoice()).toBe('system');
  });

  it('carries over the choice the old Dark mode button saved', () => {
    window.localStorage.setItem('accountable-theme', 'dark');

    expect(readThemeChoice()).toBe('dark');
  });

  it('follows the device with System, and changes when the device does', () => {
    const device = fakeDeviceTheme('dark');

    chooseTheme('system');
    expect(mode()).toBe('dark');

    device.prefer('light');
    expect(mode()).toBe('light');

    device.prefer('dark');
    expect(mode()).toBe('dark');
  });

  it('stops following the device once another choice is shown', () => {
    const device = fakeDeviceTheme('dark');
    chooseTheme('system');

    chooseTheme('light');
    device.prefer('dark');

    expect(mode()).toBe('light');
    expect(device.listeners()).toBe(0);
  });
});
