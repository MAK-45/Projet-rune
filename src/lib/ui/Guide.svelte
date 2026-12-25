<script lang="ts">
  import Card from './Card.svelte';
  import { data, placeArt, locations, short, cards } from './library';
  import { effects } from './descriptions';
  import type { Place } from '../engine/types';
  import type { Theme } from './themes/schema';
  let { page, theme }: { theme?: Theme; page: 'rules' | 'atlas' | 'cards' } =
    $props();
  let place = $state<Place>(9);
  let family = $state('miracle');
  let selected = $derived(
    cards.filter(
      (c) =>
        c.family === family &&
        (c.family === 'privilege' ||
          c.id.endsWith('a') ||
          (c.id.endsWith('b') && (c.effect === 'M3' || c.effect === 'M7'))),
    ),
  );
</script>

{#if page === 'rules'}
  <div class="stack">
    <img
      class="banner"
      src={theme?.layout === 'balance' ? placeArt(4, theme) : placeArt(16)}
      alt=""
    />
    <h3 class="gold">Trois voies de victoire</h3>
    <p>
      Terminez un tour avec 5 Autels, 4 Foules ou 2 Invocations. Si plusieurs
      joueurs y parviennent, la plus forte Puissance Divine (PD) l’emporte.
    </p>
    <h3>1 · Prêcher ou prier</h3>
    <p>
      Touchez un lieu, choisissez un jeton et touchez « {theme?.layout ===
      'balance'
        ? 'Prêcher'
        : 'Poser'} ». Confirmez si la pose est payante. Votre influence y augmente
      de sa force. Les trois premières poses sont gratuites, les suivantes coûtent
      un Fidèle sauf Sauf-conduit. Le seuil du lieu est vérifié avant la pose. Avec
      3 Fidèles, vous pouvez poser à l’Académie puis payer 1 Fidèle.
    </p>
    <p>
      Pour commencer, tentez les Taudis. Un Fidèle de plus vous ouvre le Port et
      le quartier des artisans.
    </p>
    <p>
      En priant, vous terminez uniquement vos propres poses. Les autres joueurs
      continuent. Vos Foules peuvent vous donner un effet de lieu. Achetez
      ensuite des Privilèges ou vendez des Intrigues, puis terminez le commerce.
    </p>
    <h3>2 · Résoudre les lieux</h3>
    <p>
      Quand tout le monde a prié, parcourez les lieux occupés du 1 au 13. À
      chaque ronde, même absent, jouez une carte, utilisez une aptitude ou
      passez. Les décisions uniques sont automatiques. Suivez les actions sur la
      fiche du lieu et retrouvez les bilans dans le journal public.
    </p>
    <p>
      Le total des forces départage les joueurs présents, puis la PD. Une Prise
      de contrôle prime sur une mise, qui prime sur le Calice. Le vainqueur peut
      prendre l’effet. Les autres reçoivent l’Aumône ou utilisent leur
      Communauté.
    </p>
    <h3>3 · Préparer la suite</h3>
    <p>
      Les Prêtres reviennent après chaque lieu. Les Autels ⛩ restent et valent
      4. Le Patriarche vaut vos Fidèles plus ses bonus. Le dernier vainqueur de
      lieu commence le tour suivant.
    </p>
    <p>
      La première Invocation retourne votre divinité côté Ténèbres, change votre
      PD et vos aptitudes, et déverrouille les cartes à sceau noir.
    </p>
    <p class="muted">
      Sur un appareil partagé, passez l’écran au pseudo indiqué. Les mains sont
      privées. La sauvegarde reste sur cet appareil et contient toutes les
      mains.
    </p>
  </div>
{:else if page === 'atlas'}
  <div class="stack">
    <div class="places">
      {#each locations as at (at)}
        <button
          aria-pressed={place === at}
          style:background-image={'linear-gradient(transparent,#070918ef),url(' +
            placeArt(at, theme) +
            ')'}
          onclick={() => (place = at)}><span>{at}</span>{short(at)}</button
        >
      {/each}
    </div>
    {#key place}
      <article class="pane stack">
        <h3 class="gold">{place} · {data.places[place].name}</h3>
        <p>{effects['L' + place]}</p>
        <small
          >Accès · {data.places[place].minFollowers} Fidèles<br />Prière · {data
            .places[place].minCrowds === null
            ? 'indisponible'
            : data.places[place].minCrowds + ' Foule(s)'}<br />Aumône · {data
            .places[place].alms} pièce(s)</small
        >
      </article>
    {/key}
  </div>
{:else}
  <div class="line wrap">
    {#each [['miracle', 'Miracles'], ['intrigue', 'Intrigues'], ['privilege', 'Privilèges']] as [key, title] (key)}
      <button
        class={['fill', { primary: family === key, secondary: family !== key }]}
        aria-pressed={family === key}
        onclick={() => (family = key)}>{title}</button
      >
    {/each}
  </div>
  <p class="muted">
    Les Miracles et Intrigues existent aussi avec un sceau noir, jouable côté
    Ténèbres ou par Duplicité.
  </p>
  <div class="stack">
    {#each selected as card (card.id)}<Card id={card.id} />{/each}
    {#if family === 'privilege'}<Card id="SUP" />{/if}
  </div>
{/if}

<style>
  .banner {
    width: 100%;
    height: 130px;
    object-fit: cover;
    border-radius: 6px;
  }
  .places {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
  .places button {
    background-size: cover;
    background-position: center;
    border: 1px solid var(--border);
    border-radius: 6px;
    align-items: end;
    position: relative;
    font-size: 0.88rem;
    text-shadow: 0 1px 3px #000;
    color: white;
    padding: 22px 2px 6px;
    min-height: clamp(54px, 9svh, 85px);
    font-weight: bold;
  }
  .places button:last-child {
    grid-column: 1/-1;
  }
  .places [aria-pressed='true'] {
    border: 2px solid var(--target);
    color: var(--target);
  }
  .places span {
    position: absolute;
    top: 3px;
    left: 4px;
    background: #0b0c1ccc;
    padding: 2px 4px;
    color: var(--gold);
  }
  article {
    animation: arrive 0.16s;
  }
  .line + p {
    margin: 12px 0;
  }
  .line button {
    padding-inline: 6px;
    min-width: 80px;
  }
</style>
