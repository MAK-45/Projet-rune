import { abilities, effects } from './descriptions';
import { cards } from './library';
import type { PublicPlay } from './storage';
import type { Change } from './balances';

// Libellés courts des effets. Les conditions complètes restent dans la fiche.
const benefits: Record<string, string> = {
  O1: '+1 Fidèle par Prêtre présent',
  O2: 'Reprendre le Prêtre renforcé et gagner 2 pièces',
  S1: 'Ajouter la force du Prêtre sacrifié',
  S2: '+1 Autel ici',
  E1: 'Prêtre renforcé de 1 puis déplacé au lieu suivant',
  E2: 'Valeur de vente de l’Intrigue',
  U1: '+1 Fidèle et classement inversé',
  U2: '+1 Miracle par Prêtre présent',
  F1: '+3 Miracles',
  F2: '+1 Privilège accessible',
  MARS1: 'Jouer une carte à sceau noir',
  MARS2: 'Poser un Prêtre de force 5 ici',
  N1: 'Poser un Prêtre de même valeur',
  N2: 'Lieu suivant et +1 Pièce',
  PSE1: '+1 Fidèle si aucun Prêtre adverse',
  PSE2: 'Jouer puis piocher une Intrigue, +3 Pièces',
  O3: '+1 Miracle, −1 Foule en Lumière',
  O4: 'Un Prêtre de force égale au nombre de Prêtres disponibles',
  S3: '+2 Fidèles, chacun rend 7 Pièces si possible',
  S4: 'Lumière adverse · −1 Foule et don d’une carte si possible',
  E3: 'Jusqu’à 7 Pièces par adversaire Lumière',
  E4: '+1 Foule et +2 Miracles',
  U3: '+1 Intrigue par point sacrifié',
  U4: '+2 Foules et destruction des Autels ici',
  F3: 'Jouer jusqu’à 3 Intrigues',
  F4: 'Prêtre de 5 ici et +1 Foule',
  MARS3: '−1 Foule pour chaque culte présent',
  MARS4: 'Jouer 1 Miracle puis en piocher 2',
  N3: 'Poser au moins 4 Prêtres',
  N4: '+3 Pièces, 1 Intrigue, 1 Miracle et 1 Privilège',
  PSE3: 'Une carte par adversaire Lumière si possible',
  PSE4: '+1 Autel si aucun ici',
  M1: 'Poser 1 Prêtre',
  M2: 'Déplacer 1 Prêtre plus loin',
  M4: 'Reprendre 1 Prêtre et +7 Pièces',
  M5: '+1 Autel ici',
  M6: '+1 Foule',
  I1: 'Moitié des Pièces du seul adversaire le plus riche si vous ne l’êtes pas',
  I2: '−2 par jeton (minimum 1)',
  I3: 'Plus grande main unique · −1 Foule, −1 Autel et −2 Fidèles au maximum',
  I4: 'Jusqu’à −2 Fidèles par culte présent',
  I5: '−1 Foule par culte présent si possible',
  I6: '+1 carte par adversaire éligible',
  I7: 'Privilège du Patriarche le plus fort si adverse',
  I8: 'Détruire les Autels ici',
  I9: 'Récupérer la mise et renvoyer le porteur',
  I10: 'Bloquer effet, Communautés et Aumônes',
  I11: 'Renvoyer les Prêtres et remporter le lieu',
};
const costs: Record<string, string> = {
  M5: '−3 Fidèles',
  M6: '−4 Fidèles',
  MARS2:
    'Immobiliser un Prêtre de force 3 ou plus pour ce tour et rendre jusqu’à 3 autres Prêtres ordinaires',
};
export type PublicImpact = {
  seat: number;
  changes: Change[];
  variant?: PublicPlay['variant'];
};
export function roundTerms(id: string, impact?: PublicImpact) {
  const card = cards.find((c) => c.id === id);
  const key = card?.effect ?? id;
  const cost =
    costs[key] ??
    abilities[key]?.cost.replace(/^(\d+ (?:Fidèles?|Pièces?))$/, '−$1');
  let benefit = benefits[key] ?? effects[key] ?? abilities[key]?.text;
  if (card?.effect === 'M3') benefit = '+' + card.boost + ' influence';
  if (card?.effect === 'M7')
    benefit =
      '+' +
      card.followers +
      ' Fidèle' +
      (card.followers > 1 ? 's' : '') +
      ' ou +' +
      card.coins +
      ' Pièces';
  if (impact) {
    const own = impact.changes.filter((c) => c.seat === impact.seat);
    // Les dons de Larcin arrivent après le paiement de la carte, un par réponse.
    const gain = (resource: Change['key']) =>
      own
        .filter((c) => c.key === resource && c.amount > 0)
        .reduce((sum, c) => sum + c.amount, 0);
    const received = gain('cards');
    const followers = gain('followers');
    const coins = gain('coins');
    const plus = (count: number, noun: string) =>
      '+' + count + ' ' + noun + (count > 1 ? 's' : '');
    // Une dépense du pouvoir ou un bonus de Privilège peut masquer le choix de Gain.
    if (card?.effect === 'M7' && impact.variant)
      return {
        cost,
        benefit: plus(
          card[impact.variant],
          impact.variant === 'coins' ? 'Pièce' : 'Fidèle',
        ),
      };
    if (key === 'I6' && received)
      benefit = plus(received, 'carte') + (received > 1 ? ' reçues' : ' reçue');
    if ((key === 'U2' || key === 'F1') && received)
      benefit = plus(received, 'Miracle');
    if (key === 'U3' && received) benefit = plus(received, 'Intrigue');
    if ((key === 'O1' || key === 'M7') && followers)
      benefit = plus(followers, 'Fidèle');
    else if (['M7', 'I1', 'E3', 'I9'].includes(key) && coins)
      benefit = plus(coins, 'Pièce');
    if (key === 'M4' && coins)
      benefit = 'Prêtre repris et ' + plus(coins, 'Pièce');
    if (key === 'N1') {
      const paid = own.find((c) => c.key === 'followers' && c.amount < 0);
      if (paid)
        return {
          cost: '−' + -paid.amount + ' Fidèle' + (paid.amount < -1 ? 's' : ''),
          benefit: 'Prêtre de ' + -paid.amount + ' posé',
        };
    }
  }
  return { cost, benefit };
}
