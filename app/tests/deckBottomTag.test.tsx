// @vitest-environment jsdom
// Owner feedback 2026-11-30: after an ability put a card on the bottom of the deck (Murakumo, Dark
// Irregulars), a tilted picture of it stuck out below the deck with a BOTTOM label. The pile now
// keeps a BOTTOM tag inside its outline and no picture; the known top card is unchanged.
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { GameState } from '../../src/engine';
import { Pile } from '../renderer/board/Panels';

afterEach(cleanup);

const view = { cards: {} } as unknown as GameState;
const deck = ['a', 'b', 'c'];

describe('deck pile with a known bottom card', () => {
  it('shows a BOTTOM tag inside the pile and no card picture for it', () => {
    const { getByTestId } = render(
      <Pile
        view={view}
        player={0}
        title="Deck"
        ids={deck}
        style={{}}
        face={false}
        known={{ top: null, bottom: 'BT01-001' }}
      />,
    );
    const bottom = getByTestId('deck-known-bottom');
    expect(bottom.textContent).toBe('BOTTOM');
    expect(bottom.querySelector('.card, img')).toBeNull();
    expect(bottom.querySelector('.deck-known-tag')!.getAttribute('title')).toMatch(
      /^Bottom of the deck: /,
    );
  });

  it('keeps the count and the known top picture', () => {
    const { container, getByTestId } = render(
      <Pile
        view={view}
        player={0}
        title="Deck"
        ids={deck}
        style={{}}
        face={false}
        known={{ top: 'BT01-001', bottom: 'BT01-002' }}
      />,
    );
    expect(container.querySelector('.panel-count')!.textContent).toBe('3');
    expect(container.querySelector('.deck-known.top .card')).not.toBeNull();
    expect(getByTestId('deck-known-bottom').querySelector('.card')).toBeNull();
  });

  it('names an unknown definition safely instead of throwing', () => {
    const { getByTestId } = render(
      <Pile
        view={view}
        player={0}
        title="Deck"
        ids={deck}
        style={{}}
        face={false}
        known={{ top: null, bottom: 'NOPE-999' }}
      />,
    );
    expect(
      getByTestId('deck-known-bottom').querySelector('.deck-known-tag')!.getAttribute('title'),
    ).toBe('Bottom of the deck: a card');
  });
});
