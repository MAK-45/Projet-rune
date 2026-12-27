import { movement } from './balances';
import type { Place } from '../engine/types';
import { localInfluence, patriarchStrength } from '../engine/influence';
import { eventsFor, type EventRecord, type GameState } from '../engine';
import { abilities, effects } from './descriptions';
import { where, cardInfo } from './cardText';
import type { Entry, PlaceNote, PublicPlay } from './storage';

export function record(
  before: GameState,
  after: GameState,
  events: EventRecord[],
  names: string[],
) {
  const entry: Entry = {
    revision: after.revision,
    turn: before.turn,
    lines: [],
    cues: [],
  };
  const notes: PlaceNote[] = [];
  function note(
    seat: number,
    text: string,
    kind: PlaceNote['kind'] = 'move',
    play?: PublicPlay,
  ) {
    if (before.contest) notes.push({ seat, text, kind, play });
  }
  const alms = new Map<number, number>();
  if (before.contest) {
    const finished =
      before.contest.at !== after.contest?.at || before.turn !== after.turn;
    entry.resolution = {
      at: before.contest.at,
      finished,
      ...movement(before, after, finished),
      notes,
      highlights: [],
    };
  }
  const frame = before.stack.at(-1);
  if (entry.resolution && frame?.kind === 'keep')
    entry.resolution.effectSeat = frame.actor;
  const visited: number[] = [];
  for (const {
    code,
    score,
    values: [a, b, c, price],
  } of eventsFor(events, null)) {
    const who = names[Number(a)];
    if (
      entry.resolution &&
      ['placeEffect', 'stake', 'collision'].includes(code)
    )
      entry.resolution.effectSeat = Number(a);
    let text = '';
    if (
      ['placeEffect', 'stake', 'collision'].includes(code) &&
      (before.stack.at(-1)?.kind === 'community' ||
        before.contest?.result?.usedCommunity.some(
          (seat) => seat === Number(a),
        ))
    )
      note(Number(a), 'Communauté');
    switch (code) {
      case 'preach': {
        const p = before.pieces[b];
        const at = Number(c) as Place;
        entry.actor = p.seat;
        entry.placedPiece = String(b);
        entry.at = at;
        entry.influence = {
          before: localInfluence(before, p.seat, at).influence,
          after: localInfluence(after, p.seat, at).influence,
        };
        text =
          who +
          ' pose ' +
          (p.value === 'patriarch'
            ? 'son Patriarche'
            : 'un Prêtre de ' + p.value) +
          ' · ' +
          where(c);
        entry.cues.push({
          kind: 'pose',
          at: entry.at,
          title: text,
          token: p.value === 'patriarch' ? 'P' : String(p.value),
          color: before.players[p.seat].color,
        });
        break;
      }
      case 'pray':
        text = who + ' prie.';
        break;
      case 'pass':
        if (entry.resolution) entry.resolution.pass = Number(a);
        text = who + ' passe · ' + where(before.contest!.at);
        break;
      case 'skipPrayer':
        text = who + ' renonce au bénéfice de Prière.';
        break;
      case 'endTrade':
        entry.tradeBalance = after.players[Number(a)].coins;
        text = who + ' termine son commerce.';
        break;
      case 'celebrate':
        text = who + ' célèbre et se retire pour ce tour.';
        break;
      case 'declineCelebration':
        text = who + ' conserve son tour.';
        break;
      case 'sell':
        entry.transaction = who + ' vend une Intrigue · +' + b + ' pièces';
        text = who + ' vend une Intrigue pour ' + b + ' pièces.';
        break;
      case 'buy':
        entry.transaction =
          who +
          ' achète ' +
          cardInfo(String(c)).title +
          ' · −' +
          price +
          ' pièces';
        entry.card = String(c);
        text = who + ' achète ' + cardInfo(String(c)).title;
        entry.cues.push({ kind: 'card', title: text, card: entry.card });
        break;
      case 'play':
      case 'reveal':
        if (
          entry.resolution &&
          code === 'play' &&
          (frame?.kind === 'round' ||
            (frame?.kind === 'select' &&
              frame.mode === 'hand' &&
              frame.source !== 'revealed' &&
              frame.source.kind === 'play' &&
              frame.source.card === b))
        )
          entry.resolution.playedCard = true;
        note(
          Number(a),
          (code === 'play' ? 'Joue ' : 'Révèle ') + cardInfo(String(b)).title,
          'move',
          code === 'play' ? { id: String(b) } : undefined,
        );
        entry.card = String(b);
        text =
          who +
          (code === 'play' ? ' joue ' : ' révèle ') +
          cardInfo(entry.card).title +
          ' · ' +
          cardInfo(entry.card).text;
        entry.cues.push({ kind: 'card', title: text, card: entry.card });
        break;
      case 'miracle': {
        // Le choix n'est public qu'au moment où le Miracle est effectivement joué.
        const play = notes.at(-1)?.play;
        if (!play || play.id !== b) break;
        if (c === 'followers' || c === 'coins') play.variant = c;
        else if (typeof c === 'string' && before.pieces[c]) {
          const value = before.pieces[c].value;
          play.target =
            (value === 'patriarch'
              ? 'Patriarche'
              : 'Prêtre de force ' + value) +
            (typeof price === 'number' ? ' → ' + where(price) : '');
        }
        break;
      }
      case 'ability':
        if (entry.resolution)
          entry.resolution.ability = { seat: Number(a), id: String(b) };
        note(Number(a), abilities[b].name);
        text =
          who +
          ' utilise ' +
          abilities[b].name +
          ' · ' +
          abilities[b].cost +
          '. ' +
          abilities[b].text;
        break;
      case 'give':
      case 'transferPrivilege':
        note(
          Number(a),
          'Donne ' + cardInfo(String(c)).title + ' à ' + names[Number(b)],
        );
        text =
          who +
          ' donne ' +
          cardInfo(String(c)).title +
          ' à ' +
          names[Number(b)];
        break;
      case 'loseAltar':
        text = who + ' perd un Autel.';
        break;
      case 'round':
        visited.push(Number(a));
        text = 'Ronde · ' + where(a);
        break;
      case 'score':
        if (entry.resolution && score) entry.resolution.score = score;
        entry.at ??= Number(a);
        text =
          where(a) +
          ' · ' +
          (b === undefined
            ? 'Aucun vainqueur'
            : names[Number(b)] + ' remporte le lieu');
        break;
      case 'placeEffect':
        entry.at = Number(b);
        text =
          who +
          ' active l’effet du lieu « ' +
          where(b) +
          ' » · ' +
          effects['L' + b];
        break;
      case 'declineEffect':
        note(
          Number(a),
          before.contest?.result?.winner === Number(a)
            ? 'Renonce à l’effet'
            : 'Décline la Communauté',
        );
        entry.at ??= Number(b);
        text = who + ' renonce à l’effet · ' + where(b);
        break;
      case 'alms':
        alms.set(Number(a), Number(b));
        note(
          Number(a),
          'Aumône +' + b + ' pièce' + (b === 1 ? '' : 's'),
          'alms',
        );
        text =
          who +
          ' reçoit une Aumône de ' +
          b +
          (b === 1 ? ' pièce.' : ' pièces.');
        break;
      case 'turnStarted':
        text = 'Tour ' + a + ' · ' + names[Number(b)] + ' commence.';
        break;
      case 'victory':
        text = who + ' remporte la partie.';
        break;
      case 'tithe':
        text = who + ' verse une Dîme à ' + names[Number(b)];
        break;
      case 'claimStake':
        text = who + ' récupère une mise de ' + c + ' pièces.';
        break;
      case 'collision':
      case 'stake':
        note(
          Number(a),
          (code === 'collision' ? 'Collision' : 'Mise') + ' · ' + where(c),
        );
        entry.at = Number(c);
        text =
          who +
          (code === 'collision'
            ? ' provoque une collision'
            : ' mise ' + c + ' pièces') +
          ' · ' +
          where(c);
        break;
      case 'invocationFailed':
        note(Number(a), 'Seuil d’Invocation non atteint');
        text = who + ' ne franchit pas le seuil d’Invocation.';
        break;
    }
    if (code === 'placeEffect' || code === 'collision' || code === 'stake')
      entry.cues.push({ kind: 'effect', title: text, at: entry.at });
    if (code === 'score')
      entry.cues.push({ kind: 'score', title: text, at: Number(a) });
    if (text) {
      if (code === 'round' && before.contest) continue;
      // Le détail du lieu complète les gains et le décompte sans répéter le journal.
      if (
        entry.resolution &&
        [
          'play',
          'reveal',
          'ability',
          'transferPrivilege',
          'give',
          'placeEffect',
          'stake',
          'collision',
          'claimStake',
          'loseAltar',
          'tithe',
        ].includes(code)
      )
        entry.resolution.highlights?.push(text);
      if (score?.standings.length) {
        text +=
          '. Influence — ' +
          score.standings
            .map(
              ({ seat, influence, power }) =>
                names[seat] + ' ' + influence + ' (' + power + ' PD)',
            )
            .join(', ');
      }
      entry.lines.push(text);
    }
  }
  const finalCue = entry.cues.at(-1);
  after.players.forEach((p, i) => {
    const was = before.players[i];
    const delta: string[] = [];
    function change(amount: number, noun: string) {
      if (amount)
        delta.push(
          (amount > 0 ? '+' : '') +
            amount +
            ' ' +
            noun +
            (Math.abs(amount) > 1 ? 's' : ''),
        );
    }
    for (const [k, label] of [
      ['coins', 'pièce'],
      ['followers', 'Fidèle'],
      ['crowds', 'Foule'],
      ['invocations', 'Invocation'],
    ] as const) {
      change(p[k] - was[k] - (k === 'coins' ? (alms.get(i) ?? 0) : 0), label);
    }
    for (const id of p.privileges)
      if (!was.privileges.includes(id)) {
        note(i, cardInfo(id).title, 'gain');
        entry.lines.push(
          names[i] + ' obtient le Privilège ' + cardInfo(id).title + '.',
        );
      }
    change(p.hand.length - was.hand.length, 'carte');
    if (delta.length) {
      note(i, delta.join(', '), 'resource');
      const line = names[i] + ' · ' + delta.join(', ');
      if (finalCue && (!finalCue.gain || i === before.contest?.result?.winner))
        finalCue.gain = line;
      entry.lines.push(line);
    }
  });
  if (after.supremacy?.owner !== before.supremacy?.owner) {
    if (after.supremacy) note(after.supremacy.owner, 'Suprématie', 'gain');
    entry.lines.push(
      after.supremacy
        ? names[after.supremacy.owner] + ' détient la Suprématie.'
        : 'Suprématie rendue.',
    );
  }
  for (const [id, { zone, seat }] of Object.entries(after.pieces)) {
    const prev = before.pieces[id].zone;
    const token = after.pieces[id].value;
    const priest =
      token === 'patriarch' ? 'son Patriarche' : 'un Prêtre de force ' + token;
    if (
      entry.resolution &&
      (prev.kind === 'ready') !== (zone.kind === 'ready')
    ) {
      const ready = zone.kind === 'ready';
      const other = ready ? prev : zone;
      let label = ready ? 'Reçu de la réserve' : 'Remis en réserve';
      if (other.kind === 'board')
        label = (ready ? 'Retour du lieu · ' : 'Pose · ') + where(other.at);
      if (other.kind === 'ritual')
        label = ready ? 'Fin du rituel' : 'Rituel jusqu’à la fin du tour';
      if (other.kind === 'altar') label = 'Construction d’un Autel';
      const chief = token === 'patriarch';
      const value = chief
        ? patriarchStrength(ready ? after : before, seat)
        : token;
      (entry.resolution.movements ??= []).push({
        id,
        seat,
        ready,
        chief,
        value,
        label,
      });
    }
    if (zone.kind === 'altar' && prev.kind !== 'altar')
      note(seat, 'Autel · ' + where(zone.at), 'gain');
    if (prev.kind === 'altar' && zone.kind !== 'altar')
      note(seat, '−1 Autel · ' + where(prev.at), 'gain');
    if (
      prev.kind === 'stock' &&
      (zone.kind === 'ready' || zone.kind === 'board')
    )
      note(
        seat,
        'Prêtre de ' +
          token +
          (zone.kind === 'board' ? ' · ' + where(zone.at) : ''),
        'gain',
      );
    if (
      zone.kind === 'board' &&
      prev.kind === 'board' &&
      zone.at !== prev.at &&
      !zone.stake
    )
      note(seat, 'Déplacement · ' + where(zone.at));
    if (zone.kind === 'ready' && prev.kind === 'stock')
      entry.lines.push(names[seat] + ' reçoit ' + priest + '.');
    if (zone.kind === 'stock' && prev.kind !== 'stock')
      entry.lines.push(names[seat] + ' rend ' + priest + ' à la réserve.');
    if (zone.kind === 'ritual' && prev.kind !== 'ritual')
      entry.lines.push(names[seat] + ' engage ' + priest + ' pour un rituel.');
    if (
      before.contest &&
      zone.kind === 'board' &&
      (prev.kind !== 'board' || prev.at !== zone.at)
    )
      entry.lines.push(
        names[seat] + ' place ' + priest + ' à ' + where(zone.at) + '.',
      );
    if (
      zone.kind === 'board' &&
      prev.kind === 'board' &&
      zone.boost !== prev.boost
    )
      entry.lines.push(
        names[seat] +
          ' · bonus du Prêtre à ' +
          where(zone.at) +
          ' → ' +
          zone.boost +
          '.',
      );
    if (zone.kind === 'altar' && prev.kind !== 'altar')
      entry.lines.push(
        names[seat] + ' construit un Autel ⛩ à ' + where(zone.at),
      );
    if (prev.kind === 'board' && zone.kind === 'ready')
      entry.lines.push(
        names[seat] + ' récupère ' + priest + ' de ' + where(prev.at),
      );
  }
  if (before.contest && !entry.lines.length) {
    if (frame?.kind === 'keep')
      entry.lines.push(
        names[frame.actor] +
          ' garde une Intrigue et remet l’autre sur la pioche.',
      );
  }
  return { entry, visited };
}
