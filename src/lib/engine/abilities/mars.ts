import { selectionDecisions, type Option } from '../actions';
import { discardableCards } from '../cards';
import { clockwiseSeats, currentContest } from '../contest';
import { payCost, discardPlan } from '../costs';
import { selectionOptions, type SelectionFrame } from '../frames';
import { localInfluence } from '../influence';
import { readyPriests, deployToken, sacrifice } from '../pieces';
import { lose } from '../resources';
import type { GameState } from '../types';
import { prefix, resolveAbility } from './common';
import { nestedCards } from './nested';

function incarnation(
  state: GameState,
  paid: GameState,
  frame: SelectionFrame,
): Option[] {
  const { actor, picked, id } = frame;
  const ids = readyPriests(paid, actor).filter(
    (p) => paid.pieces[p].value !== 'patriarch',
  );
  const minimum = Math.min(ids.length, 3);
  function finish(tokens: string[]) {
    let next = paid;
    for (const p of tokens) next = sacrifice(next, actor, p)!;
    return deployToken(next, actor, 5, currentContest(state).at);
  }
  // Au maximum trois jetons à rendre. Écarter les ensembles sans 5 mobilisable.
  function possible(tokens: string[]): boolean {
    if (tokens.length === minimum) return !!finish(tokens);
    return ids.some(
      (p) =>
        (!tokens.length || p > tokens[tokens.length - 1]) &&
        possible([...tokens, p]),
    );
  }
  const tokens = picked.slice(1).map((c) => String(c.value));
  return selectionDecisions(
    { field: 'piece', minimum, ordered: false, ids },
    picked.slice(1),
  ).flatMap((d) => {
    if (d.kind !== 'pick') return [];
    const all = [...tokens, String(d.choice.value)];
    if (!possible(all)) return [];
    if (all.length < minimum) return [prefix(state, frame, d.choice)];
    return [
      { decision: d, apply: () => resolveAbility(finish(all)!, actor, id) },
    ];
  });
}
export function marsOptions(state: GameState, frame: SelectionFrame): Option[] {
  const { actor, id, picked } = frame;
  if (id === 'MARS3') {
    const present = clockwiseSeats(state).filter(
      (a) => localInfluence(state, a, currentContest(state).at).present,
    );
    if (!present.length) return [];
    return selectionOptions(frame, discardPlan(state, actor, 3), (s, c) => {
      const paid = payCost(
        s,
        actor,
        { discard: 3 },
        { cards: c.map((x) => String(x.value)) },
      )!;
      return resolveAbility(
        present.reduce((n, a) => lose(n, a, 'crowds', 1), paid),
        actor,
        id,
      );
    });
  }
  const discard = id === 'MARS1';
  const ids = discard
    ? discardableCards(state, actor)
    : readyPriests(state, actor);
  return ids.flatMap((value) => {
    if (picked.length && picked[0].value !== value) return [];
    const paid = discard
      ? payCost(state, actor, { coins: 3, discard: 1 }, { cards: [value] })
      : payCost(
          state,
          actor,
          {
            piece: {
              kind: 'ritual',
              threshold: id === 'MARS2' ? 3 : 5,
              mode: id === 'MARS2' ? 'minimum' : 'exact',
            },
          },
          { piece: value },
        );
    if (!paid) return [];
    const choice = {
      field: discard ? ('card' as const) : ('piece' as const),
      value,
    };
    const projected = picked.length ? frame : { ...frame, picked: [choice] };
    if (
      id === 'MARS2' &&
      !readyPriests(paid, actor).some(
        (p) => paid.pieces[p].value !== 'patriarch',
      )
    ) {
      const next = deployToken(paid, actor, 5, currentContest(state).at);
      return next
        ? [
            {
              decision: { kind: 'pick' as const, choice },
              apply: () => resolveAbility(next, actor, id),
            },
          ]
        : [];
    }
    const options =
      id === 'MARS2'
        ? incarnation(state, paid, projected)
        : nestedCards(state, paid, projected, picked.slice(1));
    return picked.length
      ? options
      : options.length
        ? [prefix(state, frame, choice)]
        : [];
  });
}
