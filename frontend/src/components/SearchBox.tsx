import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import {
  SEARCH_MAX_LENGTH,
  useSearch,
  type SearchResults,
} from '../api/search';
import './SearchBox.css';

/** How long typing pauses before the search runs, so each key press doesn't send a request. */
const TYPING_PAUSE_MS = 150;

interface Result {
  key: string;
  name: string;
  organizationName: string | null;
  to: string;
}

interface ResultGroup {
  label: string;
  results: Result[];
}

function groupsOf(found: SearchResults): ResultGroup[] {
  const groups: ResultGroup[] = [
    {
      label: 'Organizations',
      results: found.organizations.map((organization) => ({
        key: `organization-${organization.id}`,
        name: organization.name,
        organizationName: null,
        to: `/organizations/${organization.id}`,
      })),
    },
    {
      label: 'Contacts',
      results: found.contacts.map((contact) => ({
        key: `contact-${contact.id}`,
        name: contact.name,
        organizationName: contact.organizationName,
        to: `/contacts/${contact.id}`,
      })),
    },
    {
      label: 'Deals',
      results: found.deals.map((deal) => ({
        key: `deal-${deal.id}`,
        name: deal.name,
        organizationName: deal.organizationName,
        to: `/deals/${deal.id}`,
      })),
    },
  ];
  return groups.filter((group) => group.results.length > 0);
}

function useAfterPause(value: string): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), TYPING_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [value]);
  return settled;
}

/** The results for the text in the box, or the message to show in their place. */
function useResults(wanted: string) {
  const searched = useAfterPause(wanted);
  const search = useSearch(searched);
  const current = searched === wanted;
  if (current && search.isError)
    return { message: "Search isn't available. Try again.", groups: [] };
  if (!current || !search.data) return { message: 'Searching…', groups: [] };
  const groups = groupsOf(search.data);
  if (groups.length === 0)
    return {
      message: `No organizations, contacts, or deals match “${wanted}”`,
      groups,
    };
  return { message: null, groups };
}

/** The search box in the top bar: finds organizations, contacts and deals by part of their name. */
export function SearchBox() {
  const navigate = useNavigate();
  const id = useId();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [highlightedKey, setHighlightedKey] = useState<string | null>(null);
  const wanted = text.trim();
  const { message, groups } = useResults(wanted);
  const results = groups.flatMap((group) => group.results);
  const highlighted =
    results.find((result) => result.key === highlightedKey) ?? results[0];
  const showPanel = open && wanted !== '';
  const showList = showPanel && results.length > 0;
  const listId = `${id}-results`;
  const resultId = (result: Result) => `${id}-${result.key}`;

  function choose(result: Result) {
    setText('');
    setOpen(false);
    setHighlightedKey(null);
    void navigate(result.to);
  }

  function moveHighlight(step: 1 | -1) {
    const index = highlighted ? results.indexOf(highlighted) : -1;
    const next = results[(index + step + results.length) % results.length];
    setHighlightedKey(next.key);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape' && showPanel) {
      // Closes the results and keeps the text, rather than the search field's own clearing.
      event.preventDefault();
      setOpen(false);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!showList) setOpen(true);
      else moveHighlight(event.key === 'ArrowDown' ? 1 : -1);
    } else if (event.key === 'Enter' && showList && highlighted) {
      event.preventDefault();
      choose(highlighted);
    }
  }

  return (
    <div className="search-box">
      <label htmlFor={`${id}-input`} className="sr-only">
        Search
      </label>
      <svg className="search-icon" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="7" cy="7" r="4.5" />
        <path d="M10.5 10.5 14 14" />
      </svg>
      <input
        id={`${id}-input`}
        type="search"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          showList && highlighted ? resultId(highlighted) : undefined
        }
        placeholder="Search"
        autoComplete="off"
        spellCheck={false}
        maxLength={SEARCH_MAX_LENGTH}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {showPanel && (
        <div className="search-results">
          {message && (
            <p className="search-message" role="status">
              {message}
            </p>
          )}
          <div role="listbox" id={listId} aria-label="Search results">
            {groups.map((group) => (
              <div
                key={group.label}
                role="group"
                aria-labelledby={`${id}-${group.label}`}
              >
                <div className="search-group" id={`${id}-${group.label}`}>
                  {group.label}
                </div>
                {group.results.map((result) => (
                  <div
                    key={result.key}
                    id={resultId(result)}
                    role="option"
                    tabIndex={-1}
                    aria-selected={result === highlighted}
                    className="search-result"
                    onMouseMove={() => setHighlightedKey(result.key)}
                    onMouseDown={(event) => {
                      // Before the box loses focus, which would close the results.
                      event.preventDefault();
                      choose(result);
                    }}
                  >
                    <span className="search-result-name">{result.name}</span>
                    {result.organizationName && (
                      <span className="search-result-organization">
                        {result.organizationName}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
