/**
 * A card-name search for long choice lists (owner feedback 2026-11-30: Oracle Think Tank's "declare
 * a card name" made the player scroll through every name). It only filters the options the engine
 * offered: what may be chosen never changes, and the prompt (with its names) is shown to the
 * chooser alone, so nothing hidden reaches the opponent.
 */
import { useState } from 'react';

/** Lower case, accents and punctuation gone ("Cardfight!! Vanguard, Lir" → "cardfight vanguard lir"). */
export const normalizeName = (s: string): string =>
  s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** Every word of the query appears in the name, in any order, as a whole or part of a word. */
export function matchesQuery(name: string, query: string): boolean {
  const words = normalizeName(query).split(' ').filter(Boolean);
  if (words.length === 0) return true;
  const n = normalizeName(name);
  return words.every((w) => n.includes(w));
}

/** Lists this long get a search box. */
export const SEARCH_FROM = 8;

const coarsePointer = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

export function SearchField({
  value,
  onChange,
  shown,
  total,
}: {
  value: string;
  onChange: (v: string) => void;
  shown: number;
  total: number;
}) {
  return (
    <div className="card-search">
      <input
        type="search"
        className="card-search-input"
        placeholder="Search by card name…"
        aria-label="Search by card name"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        // the phone's keyboard would cover the list: type only after tapping the box
        autoFocus={!coarsePointer()}
        data-testid="card-search"
      />
      {value && (
        <button
          className="btn card-search-clear"
          onClick={() => onChange('')}
          aria-label="Clear the search"
        >
          ✕
        </button>
      )}
      <span className="card-search-count" data-testid="card-search-count">
        {shown === total ? `${total}` : `${shown} of ${total}`}
      </span>
    </div>
  );
}

/** The options whose name matches the search, with the search box to show above them. */
export function useCardSearch<T>(items: readonly T[], nameOf: (item: T) => string) {
  const [query, setQuery] = useState('');
  const searchable = items.length >= SEARCH_FROM;
  const shown = searchable ? items.filter((x) => matchesQuery(nameOf(x), query)) : items;
  const field = searchable ? (
    <SearchField value={query} onChange={setQuery} shown={shown.length} total={items.length} />
  ) : null;
  return { shown, field, query };
}

/** "Declare a card name" (kind `name`): the legal names, with a search box for long lists. */
export function NameDeclarePrompt({
  prompt,
  options,
  onSubmit,
}: {
  prompt: string;
  options: readonly string[];
  onSubmit: (selection: readonly string[]) => void;
}) {
  const { shown, field } = useCardSearch(options, (o) => o);
  return (
    <div className="prompt" data-testid="choice">
      <h3>{prompt}</h3>
      {field}
      <div className="name-list">
        <div className="buttons">
          {shown.map((o) => (
            <button key={o} className="btn primary" onClick={() => onSubmit([o])}>
              {o}
            </button>
          ))}
        </div>
        {shown.length === 0 && (
          <div className="hint" data-testid="card-search-none">
            No card name matches
          </div>
        )}
      </div>
    </div>
  );
}
