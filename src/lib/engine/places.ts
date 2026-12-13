import type { Option } from './actions';
import { replaceTop, selectionOptions, type SelectionFrame } from './frames';
import { intentionRules } from './intention';
import { gainToken, upgrade } from './pieces';
import { drawCards, gain } from './resources';
import { roundRules, type RoundActions, type PlaceEffect } from './round';
import { stakeOptions, stakePriests } from './stakes';
import { celebrationOptions, takeSupremacy } from './supremacy';
import type { Rules } from './transition';
import type { GameState, Seat, Transition } from './types';

function templeChoices(state: GameState, actor: Seat) {
  const canGain = !!gainToken(state, actor, 1);
  const targets = Object.keys(state.pieces).filter((id) => {
    const { zone, seat } = state.pieces[id];
    return (
      seat === actor &&
      (zone.kind === 'ready' || (zone.kind === 'board' && zone.at === 5)) &&
      upgrade(state, actor, id, 1) !== null
    );
  });
  return { canGain, targets };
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
  const { canGain, targets } = templeChoices(state, actor);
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

export const placeEffect: PlaceEffect = (state, actor, at) => {
  if (at === 2 || at === 5) {
    if (at === 2) {
      if (!stakePriests(state, actor).length) return null;
    } else {
      const { canGain, targets } = templeChoices(state, actor);
      if (!canGain && !targets.length) return null;
    }
    return (current) => {
      const frame: SelectionFrame = {
        kind: 'select',
        id: 'L' + at,
        actor,
        source: { kind: current.contest ? 'takeEffect' : 'prayerEffect', at },
        picked: [],
      };
      return {
        state: { ...current, stack: [...current.stack, frame] },
        events: [],
      };
    };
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
      default:
        return null;
    }
  }
  return resolve(state)
    ? (current) => benefit(resolve(current), actor, at)
    : null;
};

export function placeRules(actions: RoundActions, next: Rules): Rules {
  const rules = intentionRules(
    placeEffect,
    roundRules(actions, placeEffect, next),
  );
  return {
    options(state, frame, actor) {
      if (frame.kind === 'celebration') return celebrationOptions(state, actor);
      if (frame.kind === 'select' && frame.id === 'L2')
        return stakeOptions(state, frame);
      if (frame.kind === 'select' && frame.id === 'L5')
        return temples(state, frame);
      return rules.options(state, frame, actor);
    },
    advance: rules.advance,
  };
}
