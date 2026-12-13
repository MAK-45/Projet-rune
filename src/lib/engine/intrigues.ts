import type { Option } from './actions';
import { playableCard, preparePlay, type CardEffect } from './cards';
import { clockwiseSeats } from './contest';
import { replaceTop, type SelectionFrame } from './frames';
import { localInfluence, patriarchStrength } from './influence';
import { weakenAt } from './pieces';
import { transferPrivilege } from './privileges';
import { gain, lose, pay } from './resources';
import { altarIds } from './responses';
import type { RoundActions } from './round';
import type { GameState, Seat, CardId, Transition } from './types';

function uniqueMaximum(values: number[]): Seat | null {
  const max = Math.max(...values);
  const index = values.indexOf(max);
  return index === values.lastIndexOf(max) ? (index as Seat) : null;
}

function strongest(state: GameState) {
  return uniqueMaximum(
    state.players.map((_, i) => patriarchStrength(state, i as Seat)),
  );
}

function result(state: GameState | null): Transition {
  if (!state) throw new Error('Intrigue sans réalisation');
  return { state, events: [] };
}

export const intrigueEffect: CardEffect = (state, actor, card) => {
  if (card.family !== 'intrigue' || !state.contest || state.contest.result)
    return null;
  const { at } = state.contest;
  switch (card.effect) {
    case 'I1': {
      const richest = uniqueMaximum(state.players.map((p) => p.coins));
      if (richest === null) return null;
      if (richest === actor) return result;
      const amount = Math.ceil(state.players[richest].coins / 2);
      return (current) => {
        const paid = pay(current, richest, 'coins', amount);
        return result(paid && gain(paid, actor, 'coins', amount));
      };
    }
    case 'I2': {
      const weakened = weakenAt(state, at, 2);
      if (!weakened) return null;
      return (current) => result({ ...current, pieces: weakened.pieces });
    }
    case 'I3': {
      // A6 : figer le maximum avant de sortir la carte de la main.
      const victim = uniqueMaximum(state.players.map((p) => p.hand.length));
      if (victim === null) return null;
      return (current) => {
        const after = lose(
          lose(current, victim, 'crowds', 1),
          victim,
          'followers',
          2,
        );
        if (!altarIds(after, victim).length) return result(after);
        return result({
          ...after,
          stack: [...after.stack, { kind: 'loseAltar', actor: victim }],
        });
      };
    }
    case 'I4':
    case 'I5': {
      const present = clockwiseSeats(state).filter(
        (seat) => localInfluence(state, seat, at).present,
      );
      if (!present.length) return null;
      return (current) =>
        result(
          present.reduce(
            (s, seat) =>
              card.effect === 'I4'
                ? lose(s, seat, 'followers', 2)
                : lose(s, seat, 'crowds', 1),
            current,
          ),
        );
    }
    case 'I6': {
      const queue = clockwiseSeats(state).filter(
        (seat) =>
          seat !== actor &&
          state.players[seat].hand.length > 0 &&
          localInfluence(state, seat, at).influence >= 1,
      );
      if (!queue.length) return null;
      return (current) =>
        result({
          ...current,
          stack: [
            ...current.stack,
            { kind: 'give', queue, to: actor, handOnly: true },
          ],
        });
    }
    case 'I7':
      return strongest(state) === actor ? result : null;
    default:
      return null;
  }
};

export function intrigueOptions(
  state: GameState,
  frame: SelectionFrame,
): Option[] {
  const { actor, source } = frame;
  if (source === 'revealed' || source.kind !== 'play' || frame.picked.length)
    return [];
  const card = playableCard(state, actor, source.card);
  if (card?.effect !== 'I7') return [];
  const from = strongest(state);
  if (from === null || from === actor) return [];
  return state.players[from].privileges.map((value) => ({
    decision: { kind: 'pick', choice: { field: 'card', value } },
    apply(current) {
      const rest = replaceTop(current);
      const apply = preparePlay(rest, actor, source.card, () => (pending) => {
        const next = transferPrivilege(pending, from, actor, value);
        if (!next) throw new Error('Privilège absent');
        return {
          state: next,
          events: [
            {
              code: 'transferPrivilege',
              values: [from, actor, value],
              audience: 'public',
            },
          ],
        };
      });
      if (!apply) throw new Error('Intimidation impossible');
      return apply(rest);
    },
  }));
}

function intimidation(
  state: GameState,
  actor: Seat,
  card: CardId,
): Option | null {
  const source = { kind: 'play', card } as const;
  const frame: SelectionFrame = {
    kind: 'select',
    id: 'intrigue',
    actor,
    source,
    picked: [],
  };
  if (!intrigueOptions(state, frame).length) return null;
  return {
    decision: source,
    apply: (current) => ({
      state: { ...current, stack: [...current.stack, frame] },
      events: [{ code: 'selection', values: [0], audience: [actor] }],
    }),
  };
}

export const intrigueActions: RoundActions = (state, actor) => {
  if (!state.contest || state.contest.result) return [];
  const options: Option[] = [];
  for (const id of state.players[actor].hand) {
    const card = playableCard(state, actor, id);
    if (card?.family !== 'intrigue') continue;
    const apply = preparePlay(state, actor, id, intrigueEffect);
    if (apply) options.push({ decision: { kind: 'play', card: id }, apply });
    else if (card.effect === 'I7') {
      const choice = intimidation(state, actor, id);
      if (choice) options.push(choice);
    }
  }
  return options;
};
