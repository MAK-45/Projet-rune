import { patriarchStrength } from './influence';
import type { GameState, PieceId, Place, Rank, Seat, Zone } from './types';

export function readyPriests(state: GameState, seat: Seat) {
  return Object.keys(state.pieces)
    .filter((id) => {
      const piece = state.pieces[id];
      return piece.seat === seat && piece.zone.kind === 'ready';
    })
    .sort();
}

function setZone(state: GameState, id: PieceId, zone: Zone): GameState {
  return {
    ...state,
    pieces: { ...state.pieces, [id]: { ...state.pieces[id], zone } },
  };
}

export function placePriest(
  state: GameState,
  seat: Seat,
  id: PieceId,
  at: Place,
) {
  const piece = state.pieces[id];
  if (piece?.seat !== seat || piece.zone.kind !== 'ready') return null;
  return setZone(state, id, { kind: 'board', at, stake: 0, boost: 0 });
}

export function sacrifice(state: GameState, seat: Seat, id: PieceId) {
  const piece = state.pieces[id];
  if (
    piece?.seat !== seat ||
    piece.zone.kind !== 'ready' ||
    piece.value === 'patriarch'
  )
    return null;
  return setZone(state, id, { kind: 'stock' });
}

export function ritual(
  state: GameState,
  seat: Seat,
  id: PieceId,
  threshold: number,
  mode: 'minimum' | 'exact' = 'minimum',
) {
  const piece = state.pieces[id];
  if (piece?.seat !== seat || piece.zone.kind !== 'ready') return null;
  const strength =
    piece.value === 'patriarch' ? patriarchStrength(state, seat) : piece.value;
  if (mode === 'exact' ? strength !== threshold : strength < threshold)
    return null;
  return setZone(state, id, { kind: 'ritual' });
}

// Le déplacement libère toute mise et efface les bonus du Lieu quitté.
// Le seuil éventuel dépend de l'effet qui provoque le déplacement.
export function movePriest(
  state: GameState,
  seat: Seat,
  id: PieceId,
  at: Place,
) {
  const piece = state.pieces[id];
  if (
    piece?.seat !== seat ||
    piece.zone.kind !== 'board' ||
    !Number.isInteger(at) ||
    at <= piece.zone.at ||
    at > 13
  )
    return null;
  return setZone(state, id, { kind: 'board', at, stake: 0, boost: 0 });
}

export function returnPriest(state: GameState, id: PieceId) {
  const zone = state.pieces[id]?.zone;
  if (zone?.kind !== 'board' && zone?.kind !== 'ritual') return null;
  return setZone(state, id, { kind: 'ready' });
}

export function buildAltar(state: GameState, seat: Seat, id: PieceId) {
  const piece = state.pieces[id];
  if (
    piece?.seat !== seat ||
    piece.value === 'patriarch' ||
    piece.zone.kind !== 'board'
  )
    return null;
  const at = piece.zone.at;
  if (
    Object.values(state.pieces).some(
      (p) => p.seat === seat && p.zone.kind === 'altar' && p.zone.at === at,
    )
  )
    return null;
  return setZone(state, id, { kind: 'altar', at });
}

export function destroyAltar(state: GameState, id: PieceId) {
  if (state.pieces[id]?.zone.kind !== 'altar') return null;
  return setZone(state, id, { kind: 'stock' });
}

export function reinforce(
  state: GameState,
  seat: Seat,
  id: PieceId,
  amount: number,
) {
  const piece = state.pieces[id];
  if (
    piece?.seat !== seat ||
    piece.value === 'patriarch' ||
    piece.zone.kind !== 'board' ||
    !Number.isSafeInteger(amount) ||
    amount <= 0
  )
    return null;
  return setZone(state, id, {
    ...piece.zone,
    boost: piece.zone.boost + amount,
  });
}

type Request = { seat: Seat; value: Rank; zone: Zone; source?: PieceId };

// B3. Seule la copie locale est modifiée. Les jetons rendus par le lot sont
// utilisables immédiatement, même si leur demande est traitée en dernier.
function exchange(state: GameState, requests: Request[]): GameState | null {
  const pieces = { ...state.pieces };
  for (const { source } of requests) {
    if (source) pieces[source] = { ...pieces[source], zone: { kind: 'stock' } };
  }
  const ids = Object.keys(pieces).sort();
  const supports: { seat: Seat; at: Place }[] = [];
  for (const { seat, value, zone } of requests) {
    let target: PieceId | undefined;
    let lowest = Infinity;
    for (const id of ids) {
      const p = pieces[id];
      if (p.seat !== seat || p.value !== value) continue;
      if (p.zone.kind === 'stock') {
        target = id;
        break;
      }
      if (p.zone.kind === 'altar' && p.zone.at < lowest) {
        lowest = p.zone.at;
        target = id;
      }
    }
    if (!target) return null;
    const old = pieces[target];
    if (old.zone.kind === 'altar') supports.push({ seat, at: old.zone.at });
    pieces[target] = { ...old, zone };
  }
  // Réserver toutes les valeurs demandées avant de remplacer les supports.
  // Pour une couleur donnée, l'ordre des ID est celui des valeurs puis des copies.
  for (const { seat, at } of supports.sort((a, b) => a.at - b.at)) {
    const id = ids.find(
      (key) => pieces[key].seat === seat && pieces[key].zone.kind === 'stock',
    );
    if (!id) return null;
    pieces[id] = { ...pieces[id], zone: { kind: 'altar', at } };
  }
  return { ...state, pieces };
}

export function gainToken(state: GameState, seat: Seat, value: Rank) {
  return exchange(state, [{ seat, value, zone: { kind: 'ready' } }]);
}

export function upgrade(
  state: GameState,
  seat: Seat,
  id: PieceId,
  amount: number,
) {
  const p = state.pieces[id];
  if (
    p?.seat !== seat ||
    p.value === 'patriarch' ||
    p.value === 5 ||
    (p.zone.kind !== 'ready' && p.zone.kind !== 'board') ||
    !Number.isSafeInteger(amount) ||
    amount <= 0
  )
    return null;
  return exchange(state, [
    {
      source: id,
      seat,
      value: Math.min(5, p.value + amount) as Rank,
      zone: p.zone,
    },
  ]);
}

export function weakenAt(state: GameState, at: Place, amount: number) {
  if (!Number.isSafeInteger(amount) || amount <= 0) return null;
  let hasToken = false;
  const requests: Request[] = [];
  for (const source of Object.keys(state.pieces).sort()) {
    const { value, seat, zone } = state.pieces[source];
    if (zone.kind !== 'board' || zone.at !== at || value === 'patriarch')
      continue;
    hasToken = true;
    if (value === 1) continue;
    requests.push({
      source,
      seat,
      zone,
      value: Math.max(1, value - amount) as Rank,
    });
  }
  if (!hasToken) return null;
  return requests.length ? exchange(state, requests) : state;
}

export function deployToken(
  state: GameState,
  seat: Seat,
  value: Rank,
  at: Place,
) {
  return exchange(state, [
    { seat, value, zone: { kind: 'board', at, stake: 0, boost: 0 } },
  ]);
}
