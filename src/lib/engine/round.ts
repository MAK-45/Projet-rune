import { finishPlay } from './cards';
import type { Option } from './actions';
import {
  activeSeats,
  cleanupContest,
  communitySeats,
  currentContest,
  meetsInvocationThreshold,
  nextPlace,
  resultOf,
  adjudicate,
} from './contest';
import { divinePower } from './influence';
import { endTurn } from './endTurn';
import { advanceQueue, replaceTop } from './frames';
import type { Rules } from './transition';
import type {
  EventRecord,
  Frame,
  GameState,
  Place,
  Seat,
  Transition,
} from './types';

export type RoundActions = (state: GameState, actor: Seat) => readonly Option[];
export type PlaceEffect = (
  state: GameState,
  actor: Seat,
  at: Place,
) => Option['apply'] | null;

function scan(state: GameState, start: number): Transition {
  const at = nextPlace(state, start);
  if (at === null)
    return { state: replaceTop(state, { kind: 'endTurn' }), events: [] };
  const contest = {
    at,
    control: null,
    invert: false,
    blocked: false,
    result: null,
  };
  return {
    state: replaceTop(
      { ...state, contest },
      { kind: 'scan', next: at + 1 },
      { kind: 'cleanup' },
      { kind: 'round', queue: activeSeats(state) },
    ),
    events: [{ code: 'round', values: [at], audience: 'public' }],
  };
}

function score(state: GameState): Transition {
  const { scored, priority } = adjudicate(state);
  const contest = currentContest(scored);
  const { winner, eligible, influence } = resultOf(contest);
  const frames: Frame[] = [];
  if (!contest.blocked) {
    for (const actor of communitySeats(scored).reverse())
      frames.push({ kind: 'offer', role: 'community', actor });
    if (winner !== null)
      frames.push({ kind: 'offer', role: 'winner', actor: winner });
  }
  return {
    state: replaceTop(scored, ...frames),
    events: [
      {
        code: 'score',
        score: {
          winner,
          priority,
          blocked: contest.blocked,
          standings: eligible.map((seat) => ({
            seat,
            influence: influence[seat],
            power: divinePower(state, seat),
          })),
        },
        values: winner === null ? [contest.at] : [contest.at, winner],
        audience: 'public',
      },
    ],
  };
}

function offer(
  state: GameState,
  frame: Extract<Frame, { kind: 'offer' }>,
  effect: PlaceEffect,
): Transition {
  const { actor, role } = frame;
  const { at } = currentContest(state);
  const rest = replaceTop(state);
  if (at === 13 && !meetsInvocationThreshold(state, actor))
    return {
      state: rest,
      events: [
        { code: 'invocationFailed', values: [actor], audience: 'public' },
      ],
    };
  if (!effect(rest, actor, at)) return { state: rest, events: [] };
  return {
    state: replaceTop(state, { kind: role, queue: [actor] }),
    events: [],
  };
}

function benefits(
  state: GameState,
  actor: Seat,
  community: boolean,
  effect: PlaceEffect,
): Option[] {
  const contest = currentContest(state);
  const rest = replaceTop(state);
  const apply = effect(rest, actor, contest.at);
  if (!apply) throw new Error('Bénéfice sans réalisation');
  return [
    {
      decision: { kind: 'declineEffect' },
      apply: () => ({
        state: rest,
        events: [
          {
            code: 'declineEffect',
            values: [actor, contest.at],
            audience: 'public',
          },
        ],
      }),
    },
    {
      decision: { kind: 'takeEffect', at: contest.at },
      apply() {
        if (!community) return apply(rest);
        const result = resultOf(contest);
        const usedCommunity = [...result.usedCommunity, actor];
        return apply({
          ...rest,
          contest: { ...contest, result: { ...result, usedCommunity } },
        });
      },
    },
  ];
}

function cleanup(state: GameState): Transition {
  const cleaned = cleanupContest(state);
  const events: EventRecord[] = [];
  for (const actor of activeSeats(state)) {
    const amount = cleaned.players[actor].coins - state.players[actor].coins;
    if (amount)
      events.push({
        code: 'alms',
        values: [actor, amount],
        audience: 'public',
      });
  }
  return { state: replaceTop(cleaned), events };
}

export function roundRules(
  actions: RoundActions,
  effect: PlaceEffect,
  next?: Rules,
): Rules {
  return {
    options(state, frame, actor) {
      switch (frame.kind) {
        case 'round': {
          // Consommer le passage avant toute sélection ou réponse imbriquée.
          const rest = advanceQueue(state);
          return [
            ...actions(rest, actor).map(({ decision, apply }) => ({
              decision,
              apply: () => apply(rest),
            })),
            {
              decision: { kind: 'pass' },
              apply: () => ({
                state: rest,
                events: [{ code: 'pass', values: [actor], audience: 'public' }],
              }),
            },
          ];
        }
        case 'winner':
        case 'community':
          return benefits(state, actor, frame.kind === 'community', effect);
        default:
          return next?.options(state, frame, actor) ?? [];
      }
    },
    advance(state, frame) {
      switch (frame.kind) {
        case 'scan':
          return scan(state, frame.next);
        case 'round':
          return score(state);
        case 'offer':
          return offer(state, frame, effect);
        case 'cleanup':
          return cleanup(state);
        default:
          if (frame.kind === 'resolve' && frame.id === 'playedCard')
            return finishPlay(state, frame);
          if (next) return next.advance(state, frame);
          if (frame.kind === 'endTurn') return endTurn(state);
          throw new Error('Cadre automatique inconnu : ' + frame.kind);
      }
    },
  };
}
