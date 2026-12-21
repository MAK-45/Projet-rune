import { placementTerms } from '../engine/intention';
import type { Action, View } from '../engine';
import type { Place, Seat } from '../engine/types';
import { position, preview, previewOptions, ranking } from '../engine/preview';
import { localInfluence, patriarchStrength } from '../engine/influence';
import { cards, locations, where } from './library';
import { colors } from './setup';
import type { Entry } from './storage';
import { recaps } from './resolution';
export function board(
  view: View,
  names: string[],
  visited: number[],
  log: Entry[] = [],
) {
  const resolved = view.contest || view.outcome ? recaps(log, view.turn) : [];
  const s = position(view, view.actor ?? 0);
  const current = view.contest?.at;
  const terms =
    view.window === 'intention' && view.actor !== undefined
      ? placementTerms(s, view.actor)
      : undefined;
  const followers = view.players[view.actor ?? 0].followers;
  return locations.map((at) => {
    const people = view.players.flatMap((p, i) => {
      const totals = localInfluence(s, i as Seat, at);
      if (!totals.present) return [];
      const markers = Object.entries(view.pieces).filter(
        ([, piece]) =>
          piece.seat === i && 'at' in piece.zone && piece.zone.at === at,
      );
      const parts = markers
        .map(([id, { zone, value }]) => {
          const force =
            zone.kind === 'altar'
              ? p.altar
              : value === 'patriarch'
                ? p.patriarch
                : value + (zone.kind === 'board' ? zone.boost : 0);
          const prefix =
            zone.kind === 'altar' ? '⛩' : value === 'patriarch' ? '♛' : '';
          const stake = zone.kind === 'board' ? zone.stake : 0;
          return {
            id,
            force,
            label: prefix + force,
            stake,
            chief: value === 'patriarch',
            altar: zone.kind === 'altar',
          };
        })
        .sort((a, b) => b.force - a.force);
      const description = parts
        .map(
          (part) =>
            part.label +
            (part.stake
              ? ' (mise des Bas-fonds de ' + part.stake + ' pièces)'
              : ''),
        )
        .join('+');
      return [
        {
          ...totals,
          parts,
          description,
          name: names[i],
          rune: p.rune,
          color: p.color,
          seat: i,
          markers,
          hasAltar: markers.some(([, p]) => p.zone.kind === 'altar'),
          ...colors[p.color],
        },
      ];
    });
    const status =
      current === at
        ? 'Actif'
        : view.outcome || (current && at < current)
          ? visited.includes(at)
            ? 'Résolu'
            : 'Ignoré'
          : 'À venir';
    const placement = terms && {
      rank: terms.rank,
      cost: terms.cost,
      followers,
      minimum: terms.minimum(at),
    };
    const recap = resolved.find((r) => r.at === at && r.finished);
    const winner = recap?.score?.winner;
    const champion =
      winner != null
        ? { ...colors[view.players[winner].color], name: names[winner] }
        : undefined;
    return { at, people, status, placement, recap, champion };
  });
}
export type Tile = ReturnType<typeof board>[number];

export function projection(view: View, action: Action) {
  if (
    action.decision.kind !== 'preach' ||
    view.actor !== action.actor ||
    action.revision !== view.revision
  )
    return;
  const {
    actor,
    decision: { at, piece },
  } = action;
  const s = position(view, actor);
  const op = previewOptions(s, actor)[view.options.indexOf(action)];
  if (!op) return;
  const next = preview(s, op);
  const rankingAfter = ranking(next, at);
  const value = next.pieces[piece].value;
  const to = rankingAfter.influence[actor];
  const winner = rankingAfter.winner;
  return {
    from: localInfluence(s, actor, at).influence,
    to,
    force: value === 'patriarch' ? patriarchStrength(next, actor) : value,
    lead: winner === actor,
    tied:
      winner !== null &&
      rankingAfter.influence[winner] === to &&
      rankingAfter.eligible.some(
        (seat) => seat !== actor && rankingAfter.influence[seat] === to,
      ),
    followers: next.players[actor].followers,
    paid: s.players[actor].followers - next.players[actor].followers,
    tithe: s.players[actor].coins - next.players[actor].coins,
  };
}
export function placementChoices(view: View, at: Place) {
  return view.options
    .flatMap((action) => {
      const d = action.decision;
      if (d.kind !== 'preach' || d.at !== at) return [];
      const impact = projection(view, action);
      if (!impact) return [];
      const chief = view.pieces[d.piece].value === 'patriarch';
      return [{ action, piece: d.piece, chief, impact }];
    })
    .sort(
      (a, b) =>
        Number(a.chief) - Number(b.chief) || a.impact.force - b.impact.force,
    );
}

export function playable(view: View, at: Place) {
  return (
    !!atAction(view.options, at) ||
    view.options.some(({ decision: d }) => d.kind === 'preach' && d.at === at)
  );
}
// Prévisualiser les effets locaux à cible unique sans sortir de la vue du joueur.
export function roundPreview(v: View, action: Action) {
  const { actor, decision: d } = action;
  if (
    v.window !== 'round' ||
    v.actor !== actor ||
    !v.contest ||
    !v.options.includes(action)
  )
    return;
  const effect =
    d.kind === 'ability'
      ? d.id
      : d.kind === 'play'
        ? cards.find((c) => c.id === d.card)?.effect
        : undefined;
  if (!effect || !['O2', 'M1', 'M3', 'M4', 'I2'].includes(effect)) return;
  const at = v.contest.at;
  const state = position(v, actor);
  const option = previewOptions(state, actor).find(({ decision }) =>
    d.kind === 'play'
      ? decision.kind === 'play' && decision.card === d.card
      : d.kind === 'ability' &&
        decision.kind === 'ability' &&
        decision.id === d.id,
  );
  if (!option) return;
  const first = preview(state, option);
  function changes(next: typeof state) {
    return v.players.flatMap((_, i) => {
      const before = localInfluence(state, i as Seat, at).influence;
      const after = localInfluence(next, i as Seat, at).influence;
      return before === after ? [] : [{ seat: i, before, after }];
    });
  }
  if (first.stack.at(-1)?.kind !== 'select')
    return [{ piece: undefined, changes: changes(first) }];
  return previewOptions(first, actor).flatMap((pick) => {
    const d = pick.decision;
    if (d.kind !== 'pick' || d.choice.field !== 'piece') return [];
    return [
      { piece: String(d.choice.value), changes: changes(preview(first, pick)) },
    ];
  });
}

export function atAction(
  options: readonly Action[],
  at: Place,
  piece?: string,
) {
  return options.find(({ decision: d }) =>
    d.kind === 'preach'
      ? d.at === at && d.piece === piece
      : d.kind === 'prayerEffect' || d.kind === 'takeEffect'
        ? d.at === at
        : d.kind === 'pick' &&
          d.choice.field === 'place' &&
          d.choice.value === at,
  );
}
export function tokens(view: View, seat: number) {
  const result = new Map<string, string[]>();
  for (const [id, p] of Object.entries(view.pieces)) {
    if (p.seat !== seat || p.zone.kind !== 'ready') continue;
    const value = p.value === 'patriarch' ? 'P' : String(p.value);
    const ids = result.get(value) ?? [];
    ids.push(id);
    result.set(value, ids);
  }
  return [...result].sort(([a], [b]) => a.localeCompare(b));
}
export function pieceLabel(view: View, id: string) {
  const p = view.pieces[id];
  if (!p) return '';
  const { value, zone } = p;
  const name =
    value === 'patriarch'
      ? 'Patriarche (' + view.players[p.seat].patriarch + ')'
      : zone.kind === 'altar'
        ? '⛩ Autel (jeton ' + value + ')'
        : 'Prêtre ' + value;
  return (
    name +
    ('at' in zone ? ' · ' + where(zone.at) : '') +
    (zone.kind === 'board' && zone.stake ? ' · mise ' + zone.stake : '') +
    (zone.kind === 'board' && zone.boost ? ' · +' + zone.boost : '')
  );
}
export function countAltars(view: View, seat: number) {
  return Object.values(view.pieces).filter(
    (p) => p.seat === seat && p.zone.kind === 'altar',
  ).length;
}
export function priority(v: View, names: string[]) {
  const c = v.contest;
  if (!c) return '';
  if (c.blocked) return 'Inquisition · effets et Aumônes bloqués';
  if (c.control !== null) return 'Prise de contrôle · ' + names[c.control];
  const carrier = Object.values(v.pieces).find(
    ({ zone }) => zone.kind === 'board' && zone.at === c.at && zone.stake,
  );
  if (carrier) return 'Mise prioritaire · ' + names[carrier.seat];
  return c.invert
    ? 'Calice · influence puis PD les plus faibles'
    : 'Influence puis PD les plus fortes';
}

export function readyCount(view: View, seat: number) {
  return Object.values(view.pieces).filter(
    (p) => p.seat === seat && p.zone.kind === 'ready',
  ).length;
}

export function placementWarning(tile: Tile) {
  const p = tile.placement;
  if (!p) return '';
  if (p.followers < p.cost) return 'Il faut 1 Fidèle pour payer cette pose.';
  if (p.followers < p.minimum)
    return (
      p.followers +
      ' Fidèle' +
      (p.followers === 1 ? '' : 's') +
      ' sur ' +
      p.minimum +
      ' requis.'
    );
  return 'Aucun Prêtre disponible pour cette pose.';
}

export function placementSummary(tile: Tile) {
  const p = tile.placement;
  if (!p) return '';
  if (!p.cost)
    return (
      'Pose gratuite · ' +
      p.followers +
      ' Fidèle' +
      (p.followers === 1 ? '' : 's')
    );
  if (p.followers < p.cost) return 'Coût de la pose · ' + p.cost + ' Fidèle';
  const left = p.followers - p.cost;
  return (
    'Après la pose · ' +
    p.followers +
    ' − ' +
    p.cost +
    ' = ' +
    left +
    ' Fidèle' +
    (left === 1 ? '' : 's')
  );
}
