import type { Option } from './actions';
import { getCatalog } from './catalog';
import { replaceTop } from './frames';
import { bank } from './resources';
import type { GameState, Seat } from './types';

export function tradeOptions(state: GameState, actor: Seat): Option[] {
  const catalog = getCatalog(state.config.catalog);
  const player = state.players[actor];
  const stock = bank(state);
  const options: Option[] = [
    {
      decision: { kind: 'endTrade' },
      apply(state) {
        return {
          state: replaceTop(state),
          events: [{ code: 'endTrade', values: [actor], audience: 'public' }],
        };
      },
    },
  ];
  if (stock > 0)
    for (const card of player.hand) {
      const intrigue = catalog.intrigues.find((c) => c.id === card);
      if (!intrigue) continue;
      const amount = Math.min(stock, intrigue.sale);
      options.push({
        decision: { kind: 'sell', card },
        apply(state) {
          const players = state.players.slice();
          players[actor] = {
            ...player,
            coins: player.coins + amount,
            hand: player.hand.filter((id) => id !== card),
          };
          const piles = {
            ...state.piles,
            intrigue: [...state.piles.intrigue, card],
          };
          return {
            state: { ...state, players, piles },
            events: [
              { code: 'sell', values: [actor, amount], audience: 'public' },
            ],
          };
        },
      });
    }
  for (const slot of [0, 1, 2] as const) {
    const card = catalog.privileges.find((c) => c.id === state.market[slot]);
    if (!card || card.price > player.coins) continue;
    options.push({
      decision: { kind: 'buy', slot },
      apply(state) {
        const players = state.players.slice();
        players[actor] = {
          ...player,
          coins: player.coins - card.price,
          privileges: [...player.privileges, card.id],
        };
        const market: GameState['market'] = [...state.market];
        market[slot] = null;
        return {
          state: { ...state, players, market },
          events: [
            {
              code: 'buy',
              values: [actor, slot, card.id, card.price],
              audience: 'public',
            },
          ],
        };
      },
    });
  }
  return options;
}
