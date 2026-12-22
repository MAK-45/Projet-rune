import type { Action, View } from '../engine';
import type { Choice } from '../engine/types';
import { pieceLabel } from './board';
import { abilities, effects } from './descriptions';
import { cardInfo, data, where } from './library';

export const phases = {
  celebration: 'Célébration',
  intention: 'Placement',
  prayer: 'Prière',
  trade: 'Commerce',
  round: 'Ronde',
  winner: 'Victoire locale',
  community: 'Communauté',
  select: 'Choix',
  give: 'Don',
  loseAltar: 'Perte',
  keep: 'Pioche',
};
export function phase(v: View) {
  return v.window && v.window in phases
    ? phases[v.window as keyof typeof phases]
    : 'Résolution';
}
export function source(v: View) {
  const f = v.selection;
  if (!f) return '';
  if (f.source !== 'revealed' && f.source.kind === 'play')
    return cardInfo(f.source.card).title;
  return abilities[f.id]?.name ?? where(f.id.slice(1));
}
export function choiceLabel(v: View, c: Choice) {
  const value = String(c.value),
    n = Number(c.value),
    id = v.selection?.id;
  switch (c.field) {
    case 'altar':
    case 'piece':
      return pieceLabel(v, value);
    case 'card':
      return cardInfo(value).title;
    case 'place': {
      const collision = Object.values(v.pieces).some(
        ({ zone }) => zone.kind === 'board' && zone.at === n && zone.stake,
      );
      return (
        where(n) +
        (id === 'L2'
          ? ' · ' +
            value +
            ' pièces' +
            (collision ? ' · collision, les deux rentrent' : '')
          : '')
      );
    }
    case 'variant':
      return (
        (
          {
            followers: 'Fidèles',
            coins: 'Pièces',
            gain: 'Recevoir un Prêtre de 1',
            upgrade: 'Améliorer de 1',
          } as Record<string, string>
        )[value] ?? value
      );
    case 'slot':
      return 'Emplacement ' + (n + 1) + ' · ' + cardInfo(v.market[n]!).title;
    case 'amount':
      return id === 'N1'
        ? value + ' Fidèle(s) → Prêtre de ' + value
        : value +
            ' pièces → +' +
            (n === 5 ? 2 : 4) +
            (id === 'L9' ? ' Fidèles' : ' sur un jeton');
  }
}
export function optionCard(v: View, { decision: d }: Action) {
  if ('card' in d) return d.card;
  if (d.kind === 'buy') return v.market[d.slot];
  if (d.kind === 'pick') {
    if (d.choice.field === 'card') return String(d.choice.value);
    if (d.choice.field === 'slot') return v.market[Number(d.choice.value)];
  }
}
export function label(v: View, { decision: d }: Action): string {
  switch (d.kind) {
    case 'preach':
      return 'Poser · ' + where(d.at);
    case 'play':
      return 'Jouer · ' + cardInfo(d.card).title;
    case 'sell':
      return 'Vendre · ' + cardInfo(d.card).title;
    case 'buy':
      return 'Acheter · ' + cardInfo(v.market[d.slot]!).title;
    case 'ability':
      return abilities[d.id].name;
    case 'celebrate':
      return (
        'Célébrer · ' +
        {
          miracles: '4 Miracles',
          followers: '3 Fidèles',
          intrigues: '3 Intrigues',
          priest: 'Prêtre de ' + d.rank,
          coins: '20 pièces',
        }[d.reward]
      );
    case 'declineCelebration':
      return 'Continuer sans célébrer';
    case 'pray':
      return 'Prier';
    case 'prayerEffect':
      return where(d.at);
    case 'skipPrayer':
      return 'Sans bénéfice';
    case 'endTrade':
      return 'Terminer';
    case 'pass':
      return 'Passer';
    case 'takeEffect':
      return 'Prendre l’effet';
    case 'declineEffect':
      return v.window === 'community' ? 'Garder l’Aumône' : 'Renoncer';
    case 'pick':
      return choiceLabel(v, d.choice);
    case 'finishSelection':
      return 'Terminer la sélection';
    case 'give':
      return 'Donner · ' + cardInfo(d.card).title;
    case 'keep':
      return 'Garder · ' + cardInfo(d.card).title;
    case 'loseAltar':
      return 'Retirer · ' + pieceLabel(v, d.piece);
  }
}

export function detail(v: View, { decision: d }: Action) {
  switch (d.kind) {
    case 'pray':
      return 'Plus de pose ce tour. Accédez à la Prière selon vos Foules, puis au commerce.';
    case 'celebrate':
      return 'Renoncez aux poses, à la Prière et aux bénéfices de ce tour.';
    case 'declineEffect':
      return 'Vous renoncez à l’effet de ce lieu.';
    case 'endTrade':
      return 'Vous ne pourrez plus acheter ni vendre ce tour.';
    case 'pass':
      return 'Vous renoncez à jouer ici pour cette ronde.';
    case 'ability':
      return abilities[d.id].cost + ' · ' + abilities[d.id].text;
    case 'takeEffect':
    case 'prayerEffect':
      return effects['L' + d.at];
    case 'pick':
      return d.choice.field === 'place'
        ? effects['L' + d.choice.value]
        : 'Ce choix sera enregistré immédiatement.';
    case 'play':
      return 'Cette carte engage votre action pour cette ronde.';
    case 'sell':
      return (
        'Vous recevrez jusqu’à ' +
        Math.min(v.bank, data.intrigues.find((c) => c.id === d.card)!.sale) +
        ' pièces.'
      );
    default:
      return '';
  }
}
export function task(v: View, names: string[]) {
  const f = v.selection;
  if (f) {
    const choice = v.options.find((d) => d.decision.kind === 'pick')?.decision;
    const field = choice?.kind === 'pick' ? choice.choice.field : null;
    const prefix = source(v) + ' · ';
    if (field === 'card') {
      const discard: Record<string, number> = {
        E2: 1,
        S3: 2,
        U1: 2,
        U4: 9,
        F2: 2,
        MARS1: 1,
        MARS3: 3,
        N3: 2,
        PSE4: 3,
      };
      const total = discard[f.id] ?? 0;
      if (total > f.picked.length)
        return prefix + 'Défausse ' + (f.picked.length + 1) + '/' + total;
      return prefix + 'Choisissez une carte';
    }
    if (field === 'piece' && f.id === 'N3')
      return prefix + (f.picked.length - 2) + ' Prêtres choisis (4 min.)';
    if (field === 'piece' && f.id === 'MARS2' && f.picked.length)
      return prefix + 'Rendez un autre Prêtre ordinaire à la réserve';
    if (
      field === 'piece' &&
      abilities[f.id] &&
      !f.picked.length &&
      /^(Immobiliser|Rendre)/.test(abilities[f.id].cost)
    )
      return prefix + abilities[f.id].cost;
    return (
      prefix +
      {
        piece: 'Choisissez un Prêtre',
        place: 'Choisissez la destination',
        variant: 'Choisissez le gain',
        amount: 'Choisissez le montant',
        slot: 'Choisissez le Privilège',
        altar: 'Choisissez un Autel',
      }[field ?? 'variant']
    );
  }
  switch (v.window) {
    case 'give':
      return 'Donnez une carte à ' + names[v.recipient!];
    case 'keep':
      return 'Gardez une Intrigue';
    case 'loseAltar':
      return 'Choisissez l’Autel à perdre';
    case 'trade':
      return 'Achetez ou vendez, puis terminez.';
    case 'round':
      return 'Jouez une carte ou une aptitude, ou passez.';
    case 'celebration':
      return 'Célébrer vous fait renoncer au tour.';
    case 'winner':
      return 'Voulez-vous prendre l’effet du lieu ?';
    case 'community': {
      const amount = data.places[v.contest!.at].alms;
      return (
        'Communauté · L’effet ou l’Aumône de ' +
        amount +
        (amount === 1 ? ' pièce ?' : ' pièces ?')
      );
    }
    case 'prayer':
      return 'Choisissez un effet de lieu ou renoncez.';
    default:
      return 'Choisissez un lieu, puis un Prêtre.';
  }
}
