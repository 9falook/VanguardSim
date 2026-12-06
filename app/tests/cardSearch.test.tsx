// @vitest-environment jsdom
// Owner feedback 2026-11-30: Oracle Think Tank's "declare a card name" needs a search box instead
// of scrolling the whole list. The search only filters the options the engine offered.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getLegalActions, viewFor, type GameState } from '../../src/engine';
import { answer, apply, ctx, scene, vanilla } from '../../tests/fixtures/bt01';
import { unitAt } from '../../tests/fixtures/scenario';
import type { Choose } from '../renderer/game/interaction';
import { matchesQuery, normalizeName } from '../renderer/prompts/CardSearch';
import { ChoicePrompt } from '../renderer/prompts/Prompts';

afterEach(cleanup);

describe('name matching', () => {
  it('ignores case, punctuation and accents; any part of a word; words in any order', () => {
    expect(normalizeName('Battle Sister, Mocha')).toBe('battle sister mocha');
    expect(matchesQuery('Battle Sister, Mocha', 'mocha')).toBe(true);
    expect(matchesQuery('Battle Sister, Mocha', 'SIS moc')).toBe(true);
    expect(matchesQuery('Battle Sister, Mocha', 'mocha battle')).toBe(true);
    expect(matchesQuery('Battle Sister, Mocha', 'battle,')).toBe(true);
    expect(matchesQuery('Battle Sister, Mocha', 'ginger')).toBe(false);
    expect(matchesQuery('Pokémon', 'pokemon')).toBe(true);
    expect(matchesQuery('anything', '   ')).toBe(true);
  });
});

/** Stellar Magus (EB07-004) attacks: pay Counter Blast 1, then "Declare a card name". */
function declaration(): { s: GameState; choose: Choose } {
  const s0 = scene({
    attacker: { circles: { vanguard: 'EB07-004' }, damage: vanilla(2) },
    defender: { circles: { vanguard: 'BT01-038' }, hand: ['BT01-042'] },
  });
  let r = apply(s0, {
    type: 'ATTACK',
    player: 0,
    attacker: unitAt(s0, 0, 'vanguard'),
    target: unitAt(s0, 1, 'vanguard'),
    booster: null,
  });
  for (let i = 0; i < 8 && r.state.pendingChoice && r.state.pendingChoice.kind !== 'name'; i++) {
    const c = r.state.pendingChoice;
    r =
      c.kind === 'yes_no' ? answer(r, 'yes') : answer(r, ...c.options.slice(0, Math.max(1, c.min)));
  }
  const pc = r.state.pendingChoice!;
  expect(pc.kind).toBe('name');
  const legal = getLegalActions(r.state, 0, ctx).find((a) => a.type === 'CHOOSE')!;
  return { s: viewFor(r.state, 0), choose: legal as Choose };
}

describe('Oracle Think Tank declaration (Stellar Magus)', () => {
  it('filters the declarable names as you type and declares the one you pick', () => {
    const { s, choose } = declaration();
    expect(choose.options.length).toBeGreaterThan(20);
    const onSubmit = vi.fn();
    render(
      <ChoicePrompt view={s} choose={choose} picked={[]} onToggle={() => {}} onSubmit={onSubmit} />,
    );
    const input = screen.getByTestId('card-search') as HTMLInputElement;
    const names = () =>
      [...document.querySelectorAll('.name-list .btn')].map((b) => b.textContent!);
    expect(names()).toHaveLength(choose.options.length);

    fireEvent.change(input, { target: { value: 'sister' } });
    const sisters = names();
    expect(sisters.length).toBeGreaterThan(0);
    expect(sisters.length).toBeLessThan(choose.options.length);
    expect(sisters.every((n) => /sister/i.test(n))).toBe(true);
    // only the engine's options are ever listed
    expect(sisters.every((n) => choose.options.includes(n))).toBe(true);
    expect(screen.getByTestId('card-search-count').textContent).toBe(
      `${sisters.length} of ${choose.options.length}`,
    );

    fireEvent.click(screen.getAllByText(sisters[0]!)[0]!);
    expect(onSubmit).toHaveBeenCalledWith([sisters[0]]);

    fireEvent.change(input, { target: { value: 'zzzz no such card' } });
    expect(names()).toHaveLength(0);
    expect(screen.getByTestId('card-search-none')).not.toBeNull();
  });
});

describe('the same search in other long card lists (a deck search)', () => {
  it('a grid of 8 or more cards gets the box; a picked card stays picked while hidden', () => {
    const s = scene({
      at: 'main',
      attacker: { circles: { vanguard: 'BT01-021' } },
      defender: { circles: { vanguard: 'BT01-021' } },
    });
    const view = viewFor(s, 0);
    const deck = s.players[0].deck.slice(0, 12);
    const choose: Choose = {
      type: 'CHOOSE',
      choiceId: 1,
      kind: 'search',
      options: deck,
      min: 0,
      max: 1,
      prompt: 'Search your deck',
    };
    // the options of a pending choice are visible to the chooser
    const shown: GameState = {
      ...view,
      cards: Object.fromEntries(
        Object.entries(view.cards).map(([id, c]) => [id, deck.includes(id) ? s.cards[id]! : c]),
      ),
    };
    const first = deck[0]!;
    const name = ctx.registry.get(s.cards[first]!.definitionId).name;
    render(
      <ChoicePrompt
        view={shown}
        choose={choose}
        picked={[first]}
        onToggle={() => {}}
        onSubmit={() => {}}
      />,
    );
    const input = screen.getByTestId('card-search');
    fireEvent.change(input, { target: { value: name } });
    const caps = [...document.querySelectorAll('.pick-grid .pick .cap')].map((c) => c.textContent);
    expect(caps.length).toBeGreaterThan(0);
    expect(caps.every((c) => c === name)).toBe(true);
    fireEvent.change(input, { target: { value: 'zzzz' } });
    expect(document.querySelectorAll('.pick-grid .pick')).toHaveLength(0);
    // still selected: the Confirm button counts it
    expect(screen.getByText('Confirm')).not.toBeNull();
  });

  it('short lists have no search box', () => {
    const s = scene({
      at: 'main',
      attacker: { circles: { vanguard: 'BT01-021' } },
      defender: { circles: { vanguard: 'BT01-021' } },
    });
    const deck = s.players[0].deck.slice(0, 3);
    const choose: Choose = {
      type: 'CHOOSE',
      choiceId: 1,
      kind: 'search',
      options: deck,
      min: 0,
      max: 1,
      prompt: 'Search your deck',
    };
    render(
      <ChoicePrompt view={s} choose={choose} picked={[]} onToggle={() => {}} onSubmit={() => {}} />,
    );
    expect(screen.queryByTestId('card-search')).toBeNull();
  });
});
