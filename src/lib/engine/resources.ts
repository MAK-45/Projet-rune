import type { GameState, Seat } from './types';

type Resource = 'coins' | 'followers' | 'crowds';

export function bank(state: GameState) {
  let coins = 100;
  for (const p of state.players) coins -= p.coins;
  for (const { zone } of Object.values(state.pieces))
    if (zone.kind === 'board') coins -= zone.stake;
  return coins;
}

export function available(state: GameState, seat: Seat, resource: Resource) {
  switch (resource) {
    case 'coins':
      return bank(state);
    case 'followers':
      return 9 - state.players[seat].followers;
    case 'crowds':
      return 16 - state.players.reduce((total, p) => total + p.crowds, 0);
  }
}

function adjust(
  state: GameState,
  seat: Seat,
  resource: Resource,
  delta: number,
) {
  const players = state.players.slice();
  const p = players[seat];
  players[seat] = { ...p, [resource]: p[resource] + delta };
  return { ...state, players };
}

function valid(amount: number) {
  return Number.isSafeInteger(amount) && amount > 0;
}

// Un coût est intégral, contrairement à une perte imposée.
export function pay(
  state: GameState,
  seat: Seat,
  resource: Resource,
  amount: number,
) {
  if (!valid(amount) || state.players[seat][resource] < amount) return null;
  return adjust(state, seat, resource, -amount);
}

export function lose(
  state: GameState,
  seat: Seat,
  resource: Resource,
  amount: number,
) {
  if (!valid(amount)) throw new RangeError('Perte invalide');
  const loss = Math.min(amount, state.players[seat][resource]);
  return loss === 0 ? state : adjust(state, seat, resource, -loss);
}

// null indique un gain volontaire impossible. Un effet secondaire peut conserver l'état.
export function gain(
  state: GameState,
  seat: Seat,
  resource: Resource,
  amount: number,
) {
  if (!valid(amount)) return null;
  const stock = available(state, seat, resource);
  if (stock <= 0 || (resource === 'crowds' && stock < amount)) return null;
  return adjust(state, seat, resource, Math.min(stock, amount));
}

export function distributeCoins(
  state: GameState,
  recipients: readonly Seat[],
  amount: number,
) {
  let result = state;
  for (let offset = 0; offset < state.players.length; offset++) {
    const seat = ((state.first + offset) % state.players.length) as Seat;
    if (recipients.includes(seat))
      result = gain(result, seat, 'coins', amount) ?? result;
  }
  return result;
}

// Le sommet est à l'index zéro. Les identifiants restent dans la main privée.
export function drawCards(
  state: GameState,
  seat: Seat,
  family: 'miracle' | 'intrigue',
  count: number,
  from: 'top' | 'bottom' = 'top',
) {
  const pile = state.piles[family];
  if (!valid(count) || !pile.length) return null;
  const drawn =
    from === 'top' ? pile.slice(0, count) : pile.slice(-count).reverse();
  const remaining = from === 'top' ? pile.slice(count) : pile.slice(0, -count);
  const players = state.players.slice();
  const player = players[seat];
  players[seat] = {
    ...player,
    hand: [...player.hand, ...drawn],
  };
  return {
    ...state,
    players,
    piles: { ...state.piles, [family]: remaining },
  };
}
