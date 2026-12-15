/**
 * The initials for the name a person is shown by: the first letters of its first and last words, in capitals.
 * A one-word name, such as an email when no display name is set, gives one letter.
 */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const ends = words.length === 1 ? [words[0]] : [words[0], words.at(-1)!];
  return ends.map((word) => Array.from(word)[0].toLocaleUpperCase()).join('');
}
