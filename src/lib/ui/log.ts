import { eventsFor, type EventRecord, type GameState } from '../engine';
import { abilities } from './descriptions';
import { where, cardInfo } from './library';
import type { Entry } from './storage';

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
  const visited: number[] = [];
  for (const {
    code,
    values: [a, b, c],
  } of eventsFor(events, null)) {
    const who = names[Number(a)];
    let text = '';
    switch (code) {
      case 'preach': {
        const p = before.pieces[b];
        entry.at = Number(c);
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
        text = who + ' passe · ' + where(before.contest!.at);
        break;
      case 'skipPrayer':
        text = who + ' renonce au bénéfice de Prière.';
        break;
      case 'endTrade':
        text = who + ' termine son commerce.';
        break;
      case 'celebrate':
        text = who + ' célèbre et se retire pour ce tour.';
        break;
      case 'declineCelebration':
        text = who + ' conserve son tour.';
        break;
      case 'sell':
        text = who + ' vend une Intrigue pour ' + b + ' pièces.';
        break;
      case 'buy':
        entry.card = String(c);
        text = who + ' achète ' + cardInfo(String(c)).title;
        entry.cues.push({ kind: 'card', title: text, card: entry.card });
        break;
      case 'play':
      case 'reveal':
        entry.card = String(b);
        text =
          who +
          (code === 'play' ? ' joue ' : ' révèle ') +
          cardInfo(entry.card).title;
        entry.cues.push({ kind: 'card', title: text, card: entry.card });
        break;
      case 'ability':
        text = who + ' utilise ' + abilities[b].name;
        break;
      case 'give':
      case 'transferPrivilege':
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
        text = who + ' active ' + where(b);
        break;
      case 'declineEffect':
        text = who + ' renonce à l’effet · ' + where(b);
        break;
      case 'alms':
        text = who + ' reçoit une Aumône de ' + b + ' pièce(s).';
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
        text = who + ' ne franchit pas le seuil d’Invocation.';
        break;
    }
    if (code === 'placeEffect' || code === 'collision' || code === 'stake')
      entry.cues.push({ kind: 'effect', title: text, at: entry.at });
    if (code === 'score')
      entry.cues.push({ kind: 'score', title: text, at: Number(a) });
    if (text) entry.lines.push(text);
  }
  const finalCue = entry.cues.at(-1);
  after.players.forEach((p, i) => {
    const was = before.players[i];
    const delta: string[] = [];
    for (const [k, label] of [
      ['coins', 'pièce(s)'],
      ['followers', 'Fidèle(s)'],
      ['crowds', 'Foule(s)'],
      ['invocations', 'Invocation(s)'],
    ] as const) {
      const n = p[k] - was[k];
      if (n) delta.push((n > 0 ? '+' : '') + n + ' ' + label);
    }
    const change = p.hand.length - was.hand.length;
    if (change) delta.push((change > 0 ? '+' : '') + change + ' carte(s)');
    if (delta.length) {
      const line = names[i] + ' · ' + delta.join(', ');
      if (finalCue && (!finalCue.gain || i === before.contest?.result?.winner))
        finalCue.gain = line;
      entry.lines.push(line);
    }
  });
  if (after.supremacy?.owner !== before.supremacy?.owner)
    entry.lines.push(
      after.supremacy
        ? names[after.supremacy.owner] + ' détient la Suprématie.'
        : 'Suprématie rendue.',
    );
  for (const [id, { zone, seat }] of Object.entries(after.pieces)) {
    const prev = before.pieces[id].zone;
    if (zone.kind === 'altar' && prev.kind !== 'altar')
      entry.lines.push(names[seat] + ' · Autel à ' + where(zone.at));
    if (prev.kind === 'board' && zone.kind === 'ready')
      entry.lines.push(names[seat] + ' · retour de ' + where(prev.at));
  }
  return { entry, visited };
}
