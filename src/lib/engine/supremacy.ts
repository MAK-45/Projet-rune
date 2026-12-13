import type { Option } from './actions';
import { activeSeats } from './contest';
import { replaceTop } from './frames';
import { gainToken } from './pieces';
import { drawCards, gain } from './resources';
import type { GameState, Seat, Start, Frame } from './types';

export function takeSupremacy(state: GameState, owner: Seat): GameState | null {
  if (state.supremacy?.owner === owner) return null;
  return {
    ...state,
    supremacy: { owner, sinceTurn: state.turn, spent: false },
  };
}

function eligibleCrown(state: GameState) {
  const crown = state.supremacy;
  return crown &&
    !crown.spent &&
    crown.sinceTurn < state.turn &&
    state.celebrating === null
    ? crown
    : null;
}

// À appeler à l'ouverture, après le choix du PJ et la remise à zéro du tour.
export function openTurn(state: GameState): GameState {
  const stack: Frame[] = [{ kind: 'intention', queue: activeSeats(state) }];
  const crown = eligibleCrown(state);
  if (crown) stack.push({ kind: 'celebration', queue: [crown.owner] });
  return { ...state, stack };
}

type Celebration = Extract<Start, { kind: 'celebrate' }>;

export function celebrationOptions(state: GameState, actor: Seat): Option[] {
  const crown = eligibleCrown(state);
  if (crown?.owner !== actor) return [];
  const options: Option[] = [
    {
      decision: { kind: 'declineCelebration' },
      apply: (state) => ({
        state: replaceTop(state),
        events: [
          { code: 'declineCelebration', values: [actor], audience: 'public' },
        ],
      }),
    },
  ];
  const spent = { ...crown, spent: true };
  function offer(decision: Celebration, rewarded: GameState | null) {
    if (!rewarded) return;
    options.push({
      decision,
      apply() {
        const celebrated = {
          ...rewarded,
          celebrating: actor,
          supremacy: spent,
        };
        return {
          state: openTurn(celebrated),
          events: [
            {
              code: 'celebrate',
              values: decision.rank
                ? [actor, decision.reward, decision.rank]
                : [actor, decision.reward],
              audience: 'public',
            },
          ],
        };
      },
    });
  }
  offer(
    { kind: 'celebrate', reward: 'miracles' },
    drawCards(state, actor, 'miracle', 4),
  );
  offer(
    { kind: 'celebrate', reward: 'intrigues' },
    drawCards(state, actor, 'intrigue', 3),
  );
  offer(
    { kind: 'celebrate', reward: 'followers' },
    gain(state, actor, 'followers', 3),
  );
  offer(
    { kind: 'celebrate', reward: 'coins' },
    gain(state, actor, 'coins', 20),
  );
  for (const rank of [1, 2, 3, 4, 5] as const)
    offer(
      { kind: 'celebrate', reward: 'priest', rank },
      gainToken(state, actor, rank),
    );
  return options;
}
