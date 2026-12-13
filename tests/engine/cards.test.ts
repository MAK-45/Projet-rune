import { expect, it } from 'vitest';
import {
  cardActions,
  createDecisionEngine,
  placeRules,
  IllegalAction,
  type CardEffect,
  type Decision,
} from '../../src/lib/engine';
import {
  playableCard,
  preparePlay,
  revealIntrigue,
} from '../../src/lib/engine/cards';
import { getCatalog } from '../../src/lib/engine/catalog';
import { replaceTop } from '../../src/lib/engine/frames';
import { deal, round } from './card-fixtures';
import { checked, frozen, game, grant } from './fixtures';
import { scenario } from './place-fixtures';

const direct: CardEffect = () => (state) => ({ state, events: [] });
it('D04 · seuls les exemplaires a/b sont libres, les 72 cartes sont accessibles en Ténèbres', () => {
  const s = game();
  const { miracles, intrigues } = getCatalog(s.config.catalog);
  const cards = [...miracles, ...intrigues];
  expect(cards).toHaveLength(72);
  deal(s, 0, ...cards.map((c) => c.id));
  for (const card of cards) {
    expect(Boolean(playableCard(s, 0, card.id))).toBe(/[ab]$/.test(card.id));
    expect(playableCard(s, 1, card.id)).toBeNull();
  }
  s.players[0].invocations = 1;
  for (const card of cards) expect(playableCard(s, 0, card.id)).toEqual(card);
  expect(playableCard(s, 0, 'SUP')).toBeNull();
  expect(playableCard(s, 0, 'P5')).toBeNull();
  checked(s);
});

it('Ronde · vérification des cibles avant engagement et une seule action', () => {
  const s = round();
  deal(s, 0, 'I3a', 'M4c', 'I1b');
  const r = scenario(
    s,
    cardActions((state, actor, card) => {
      expect(state.players[actor].hand).toHaveLength(3);
      if (card.id !== 'I3a') return null;
      return (current) => {
        expect(current.players[actor].hand).toEqual(['M4c', 'I1b']);
        expect(current.piles.intrigue).not.toContain('I3a');
        return { state: checked(current), events: [] };
      };
    }),
  );
  for (const card of ['M4c', 'I1b', 'P6'])
    expect(() => r.play({ kind: 'play', card })).toThrow(IllegalAction);
  r.play({ kind: 'play', card: 'I3a' });
  expect(r.actor()).toBe(1);
  expect(r.state.piles.intrigue.at(-1)).toBe('I3a');
  expect(r.state.revision).toBe(1);
});

it('Sauvegarde pendant une réponse · une seule remise sous la pile et un seul passif', () => {
  const s = round();
  grant(s, 0, 'P5');
  deal(s, 0, 'I3a');
  s.pieces['1:2:a'].zone = { kind: 'altar', at: 7 };
  const actions = cardActions(() => (state) => ({
    state: {
      ...state,
      stack: [...state.stack, { kind: 'loseAltar', actor: 1 }],
    },
    events: [],
  }));
  // Réponse synthétique, la destruction réelle par I3 sera traitée en 3.14.
  const engine = createDecisionEngine(
    placeRules(actions, {
      options: () => [
        {
          decision: { kind: 'loseAltar', piece: '1:2:a' },
          apply: (state) => ({ state: replaceTop(state), events: [] }),
        },
      ],
      advance() {
        throw new Error('Cadre inattendu');
      },
    }),
  );
  const before = engine.applyAction(frozen(s), {
    actor: 0,
    revision: 0,
    decision: { kind: 'play', card: 'I3a' },
  });
  expect(before.players[0]).toMatchObject({ followers: 2, hand: [] });
  expect(before.piles.intrigue).not.toContain('I3a');
  expect(before.stack.at(-2)).toMatchObject({ kind: 'resolve', held: ['I3a'] });
  const result = engine.resume(
    JSON.parse(JSON.stringify(before)),
    engine.getLegalActions(before),
  );
  expect(result.state.players[0].followers).toBe(3);
  expect(result.state.piles.intrigue).toEqual([...s.piles.intrigue, 'I3a']);
  expect(result.events.map((e) => e.code)).toEqual(['passive']);
  expect(result.state.stack.at(-1)).toEqual({ kind: 'round', queue: [1] });
});

it('P5 · révélation seule, carte impossible ou scellée en Lumière, aucune prime', () => {
  const s = game();
  grant(s, 0, 'P5');
  const pile = s.piles.intrigue;
  pile.unshift(...pile.splice(pile.indexOf('I1a'), 1));
  for (const effect of [undefined, () => null]) {
    const result = revealIntrigue(frozen(s), 0, effect)!;
    expect(checked(result.state).players[0].followers).toBe(2);
    expect(result.state.piles.intrigue).toEqual([...pile.slice(1), 'I1a']);
    expect(result.events[0].code).toBe('reveal');
  }
  const other = structuredClone(s);
  const cards = other.piles.intrigue;
  cards.unshift(...cards.splice(cards.indexOf('I1d'), 1));
  expect(revealIntrigue(other, 0, direct)?.events[0].code).toBe('reveal');
  other.players[1].hand = cards.splice(0);
  expect(revealIntrigue(other, 0, direct)).toBeNull();
});

it('Jeu imbriqué depuis la main ou le sommet · résolution avant la suite', () => {
  for (const revealed of [true, false]) {
    const s = round();
    grant(s, 0, 'P5');
    if (!revealed) deal(s, 0, 'I1a');
    const pile = s.piles.intrigue;
    if (revealed) pile.unshift(...pile.splice(pile.indexOf('I1a'), 1));
    const decision: Decision = { kind: 'ability', id: 'nested' };
    const engine = createDecisionEngine(
      placeRules(
        () => [
          {
            decision,
            apply: (state) => {
              const parent: typeof state = {
                ...state,
                stack: [
                  ...state.stack,
                  {
                    kind: 'resolve',
                    id: 'parent',
                    actor: 0,
                    held: [],
                    picked: [],
                    step: 1,
                    remaining: 0,
                  },
                ],
              };
              return revealed
                ? revealIntrigue(parent, 0, direct)!
                : preparePlay(parent, 0, 'I1a', direct)!(parent);
            },
          },
        ],
        {
          options: () => [],
          advance(state, frame) {
            expect(frame).toMatchObject({ id: 'parent' });
            expect(state.players[0].followers).toBe(3);
            expect(state.piles.intrigue.at(-1)).toBe('I1a');
            return { state: replaceTop(state), events: [] };
          },
        },
      ),
    );
    const after = engine.applyAction(frozen(s), {
      actor: 0,
      revision: 0,
      decision,
    });
    expect(after.stack.at(-1)).toEqual({ kind: 'round', queue: [1] });
  }
});

it('P5 · vente des 44 Intrigues au prix du catalogue, même scellées, sans passif', () => {
  for (const card of getCatalog('prototype-1').intrigues) {
    const s = game();
    grant(s, 0, 'P5');
    deal(s, 0, card.id);
    const r = scenario(s);
    const events = r.play({ kind: 'pray' }, { kind: 'sell', card: card.id });
    expect(r.state.players[0]).toMatchObject({
      followers: 2,
      coins: 5 + card.sale,
      hand: [],
    });
    expect(r.state.piles.intrigue.at(-1)).toBe(card.id);
    expect(events.map((e) => e.code)).toEqual(['pray', 'sell']);
  }
});
