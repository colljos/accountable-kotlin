import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { useAuth } from '../auth/AuthProvider';
import { initials } from '../lib/initials';
import {
  chooseTheme,
  readThemeChoice,
  THEME_CHOICES,
  type ThemeChoice,
} from '../lib/theme';
import './UserMenu.css';

const THEME_LABELS: Record<ThemeChoice, string> = {
  light: 'Light',
  dark: 'Dark',
  system: 'System',
};

/** Closes the menu on Escape, which puts the focus back on its button, or when a click or the focus goes elsewhere. */
function useClosing(
  open: boolean,
  menu: RefObject<HTMLDivElement | null>,
  close: (refocus: boolean) => void,
) {
  useEffect(() => {
    if (!open) return;
    const closeIfOutside = (event: Event) => {
      if (!menu.current?.contains(event.target as Node)) close(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close(true);
    };
    document.addEventListener('pointerdown', closeIfOutside);
    document.addEventListener('focusin', closeIfOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeIfOutside);
      document.removeEventListener('focusin', closeIfOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open, menu, close]);
}

/** The round button with the signed-in person's initials, and the menu it opens: who they are, the theme and Sign out. */
export function UserMenu() {
  const { person, signOut } = useAuth();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState(readThemeChoice);
  const menu = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus) button.current?.focus();
  }, []);
  useClosing(open, menu, close);

  if (!person) return null;
  const panelId = `${id}-menu`;

  function pick(choice: ThemeChoice) {
    chooseTheme(choice);
    setTheme(choice);
  }

  return (
    <div className="user-menu" ref={menu}>
      <button
        ref={button}
        type="button"
        className="user-menu-button"
        aria-label={`Account menu for ${person.name}`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        {initials(person.name)}
      </button>
      {open && (
        <div className="user-menu-panel" id={panelId}>
          <div className="user-menu-person">
            <strong>{person.name}</strong>
            {person.email !== person.name && <span>{person.email}</span>}
          </div>
          <fieldset className="user-menu-theme">
            <legend>Theme</legend>
            <div className="theme-choice">
              {THEME_CHOICES.map((choice) => (
                <label key={choice}>
                  <input
                    type="radio"
                    className="sr-only"
                    name={`${id}-theme`}
                    value={choice}
                    checked={theme === choice}
                    onChange={() => pick(choice)}
                  />
                  {THEME_LABELS[choice]}
                </label>
              ))}
            </div>
          </fieldset>
          <button
            type="button"
            className="button secondary user-menu-sign-out"
            onClick={() => void signOut()}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
