import { describe, expect, it } from 'vitest';
import { initials } from './initials';

describe('initials', () => {
  it.each([
    ['Sam Lee', 'SL'],
    ['Sam', 'S'],
    ['sam lee', 'SL'],
    ['Ana de la Cruz', 'AC'],
    ['  Sam   Lee  ', 'SL'],
    ['sam@example.com', 'S'],
    ['Élodie Ørsted', 'ÉØ'],
  ])('gives %j the initials %s', (name, expected) => {
    expect(initials(name)).toBe(expected);
  });
});
