import { resumeAbility } from './abilities/nested';
import { abilityActions, abilityOptions } from './abilities';
import { intrigueActions, intrigueOptions } from './intrigues';
import { giftOptions, lossOptions } from './responses';
import { miracleActions, miracleOptions } from './miracles';
import type { Option } from './actions';
import { altarOptions } from './altars';
import { meetsInvocationThreshold } from './contest';
import { payCost } from './costs';
import { drawIntrigues, keepOptions } from './draw';
import { takePrivilege } from './privileges';
import { replaceTop, selectionOptions, type SelectionFrame } from './frames';
import { intentionRules } from './intention';
import { gainToken, upgrade } from './pieces';
import { available, drawCards, gain, pay } from './resources';
import { roundRules, type RoundActions, type PlaceEffect } from './round';
import { stakeOptions } from './stakes';
import { celebrationOptions, takeSupremacy } from './supremacy';
import type { Rules } from './transition';
import type { GameState, Seat, Transition } from './types';

function upgradeTargets(
  state: GameState,
  actor: Seat,
  at: 5 | 8,
  amount: number,
) {
  return Object.keys(state.pieces).filter((id) => {
    const { zone, seat } = state.pieces[id];
    return (
      seat === actor &&
      (zone.kind === 'ready' || (zone.kind === 'board' && zone.at === at)) &&
      upgrade(state, actor, id, amount) !== null
    );
  });
}

function benefit(state: GameState | null, actor: Seat, at: number): Transition {
  if (!state) throw new Error('Bénéfice indisponible');
  return {
    state,
    events: [{ code: 'placeEffect', values: [actor, at], audience: 'public' }],
  };
}

function temples(state: GameState, frame: SelectionFrame): Option[] {
  const { actor, picked } = frame;
  const canGain = !!gainToken(state, actor, 1);
  const targets = upgradeTargets(state, actor, 5, 1);
  if (
    picked.length === 1 &&
    picked[0].field === 'variant' &&
    picked[0].value === 'upgrade'
  ) {
    return selectionOptions(
      { ...frame, picked: [] },
      { field: 'piece', ids: targets, minimum: 1, ordered: false },
      (rest, [choice]) =>
        benefit(upgrade(rest, actor, String(choice.value), 1), actor, 5),
    );
  }
  if (picked.length) return [];
  const options: Option[] = [];
  if (canGain)
    options.push({
      decision: { kind: 'pick', choice: { field: 'variant', value: 'gain' } },
      apply: (state) =>
        benefit(gainToken(replaceTop(state), actor, 1), actor, 5),
    });
  if (targets.length) {
    const choice = { field: 'variant', value: 'upgrade' } as const;
    options.push({
      decision: { kind: 'pick', choice },
      apply: (state) => ({
        state: replaceTop(state, { ...frame, picked: [choice] }),
        events: [{ code: 'selection', values: [1], audience: [actor] }],
      }),
    });
  }
  return options;
}

const prices = [
  { cost: 5, amount: 2 },
  { cost: 11, amount: 4 },
] as const;

function port(state: GameState, frame: SelectionFrame): Option[] {
  const { actor, picked } = frame;
  if (picked.length || !available(state, actor, 'followers')) return [];
  return prices
    .filter(({ cost }) => state.players[actor].coins >= cost)
    .map(({ cost, amount }) => ({
      decision: { kind: 'pick', choice: { field: 'amount', value: cost } },
      apply(current) {
        const paid = pay(replaceTop(current), actor, 'coins', cost);
        return benefit(
          paid && gain(paid, actor, 'followers', amount),
          actor,
          9,
        );
      },
    }));
}

function academy(state: GameState, frame: SelectionFrame): Option[] {
  const { actor, picked } = frame;
  const options: Option[] = [];
  for (const { cost, amount } of prices) {
    if (state.players[actor].coins < cost) continue;
    if (
      picked.length &&
      (picked.length !== 1 ||
        picked[0].field !== 'amount' ||
        picked[0].value !== cost)
    )
      continue;
    const ids = upgradeTargets(state, actor, 8, amount);
    if (!ids.length) continue;
    if (picked.length) {
      return selectionOptions(
        { ...frame, picked: [] },
        { field: 'piece', ids, minimum: 1, ordered: false },
        (rest, [target]) => {
          const paid = pay(rest, actor, 'coins', cost);
          return benefit(
            paid && upgrade(paid, actor, String(target.value), amount),
            actor,
            8,
          );
        },
      );
    }
    const choice = { field: 'amount', value: cost } as const;
    options.push({
      decision: { kind: 'pick', choice },
      apply: (current) => ({
        state: replaceTop(current, { ...frame, picked: [choice] }),
        events: [{ code: 'selection', values: [1], audience: [actor] }],
      }),
    });
  }
  return options;
}

function palace(state: GameState, frame: SelectionFrame): Option[] {
  if (frame.picked.length) return [];
  const { actor } = frame;
  const options: Option[] = [];
  for (const slot of [0, 1, 2] as const) {
    const card = state.market[slot];
    if (card === null) continue;
    options.push({
      decision: { kind: 'pick', choice: { field: 'slot', value: slot } },
      apply: (current) => ({
        state: takePrivilege(replaceTop(current), actor, slot),
        events: [
          {
            code: 'placeEffect',
            values: [actor, 10, slot, card],
            audience: 'public',
          },
        ],
      }),
    });
  }
  return options;
}

function invoke(state: GameState, actor: Seat): GameState | null {
  const player = state.players[actor];
  if (player.invocations === 2 || !meetsInvocationThreshold(state, actor))
    return null;
  const players = state.players.slice();
  players[actor] = { ...player, invocations: player.invocations === 0 ? 1 : 2 };
  return { ...state, players };
}

function selectionFor(id: string) {
  switch (id) {
    case 'L2':
      return stakeOptions;
    case 'L5':
      return temples;
    case 'L7':
      return altarOptions;
    case 'L8':
      return academy;
    case 'L9':
      return port;
    case 'L10':
      return palace;
  }
}

export const placeEffect: PlaceEffect = (state, actor, at) => {
  if (at === 11)
    return state.piles.intrigue.length
      ? (current) => drawIntrigues(current, actor)
      : null;
  const id = 'L' + at;
  const selections = selectionFor(id);
  if (selections) {
    const frame: SelectionFrame = {
      kind: 'select',
      id,
      actor,
      source: { kind: state.contest ? 'takeEffect' : 'prayerEffect', at },
      picked: [],
    };
    // La même liste décide de la disponibilité et des choix après acceptation.
    if (!selections(state, frame).length) return null;
    return (current) => ({
      state: { ...current, stack: [...current.stack, frame] },
      events: [],
    });
  }
  // L'acceptation d'une Communauté modifie le décompte avant l'exécution.
  function resolve(current: GameState) {
    switch (at) {
      case 1:
        return drawCards(current, actor, 'miracle', 1);
      case 3:
        return gain(current, actor, 'followers', 1);
      case 4:
        return takeSupremacy(current, actor);
      case 6:
        return gain(current, actor, 'coins', 6);
      case 12: {
        const paid = payCost(current, actor, { followers: 2 });
        return paid && gain(paid, actor, 'crowds', 1);
      }
      case 13:
        return invoke(current, actor);
      default:
        return null;
    }
  }
  return resolve(state)
    ? (current) => benefit(resolve(current), actor, at)
    : null;
};

const roundActions: RoundActions = (state, actor) => [
  ...miracleActions(state, actor),
  ...intrigueActions(state, actor),
  ...abilityActions(state, actor),
];

export function placeRules(
  actions: RoundActions = roundActions,
  next?: Rules,
): Rules {
  const rules = intentionRules(
    placeEffect,
    roundRules(actions, placeEffect, next),
  );
  return {
    options(state, frame, actor) {
      if (frame.kind === 'give') return giftOptions(state, frame);
      if (frame.kind === 'loseAltar') return lossOptions(state, actor);
      if (frame.kind === 'keep') return keepOptions(frame);
      if (frame.kind === 'celebration') return celebrationOptions(state, actor);
      if (frame.kind === 'select') {
        if (frame.source !== 'revealed' && frame.source.kind === 'ability')
          return abilityOptions(state, frame);
        if (frame.id === 'intrigue') return intrigueOptions(state, frame);
        if (frame.id === 'miracle') return miracleOptions(state, frame);
        const selections = selectionFor(frame.id);
        if (selections) return selections(state, frame);
      }
      return rules.options(state, frame, actor);
    },
    advance: (state, frame) =>
      frame.kind === 'resolve' && ['F3', 'MARS4', 'PSE2'].includes(frame.id)
        ? resumeAbility(state, frame)
        : rules.advance(state, frame),
  };
}
