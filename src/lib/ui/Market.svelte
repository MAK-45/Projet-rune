<script lang="ts">
  import type { Screen } from './controller';
  import type { Action } from '../engine';
  import { cardInfo, data, locations, where, placeArt } from './library';
  import { effects } from './descriptions';

  let {
    screen,
    submit,
    cover,
  }: { screen: Screen; submit: (a: Action) => void; cover: () => void } =
    $props();
  let view = $derived(screen.view),
    actor = $derived(view.actor!),
    player = $derived(view.players[actor]);
  let prayer = $derived(view.window === 'prayer');
  let stop = $derived(
    view.options.find(
      (a) => a.decision.kind === (prayer ? 'skipPrayer' : 'endTrade'),
    ),
  );
  let offers = $derived(
    view.market.flatMap((id, slot) => {
      const card = data.privileges.find((c) => c.id === id);
      return card
        ? [
            {
              card,
              slot,
              info: cardInfo(card.id),
              buy: view.options.find(
                ({ decision: d }) => d.kind === 'buy' && d.slot === slot,
              ),
            },
          ]
        : [];
    }),
  );
  let sales = $derived(view.options.filter((a) => a.decision.kind === 'sell'));
</script>

<main>
  <header
    style:background-image={'linear-gradient(#12131bcc,#14151beb),url(' +
      placeArt(10, screen.theme) +
      ')'}
  >
    <div class="line between">
      <div>
        <div class="eyebrow">Tour {view.turn} · {screen.names[actor]}</div>
        <h1>{prayer ? 'Votre prière' : 'Marché du Palais'}</h1>
      </div>
      <button class="secondary" onclick={cover}>Masquer</button>
    </div>
    <div class="funds" aria-live="polite">
      {player.coins} pièces · {player.crowds}
      {player.crowds === 1 ? 'Foule fanatique' : 'Foules fanatiques'}
    </div>
  </header>
  {#key view.revision}
    <div class="body">
      {#snippet prayers()}
        <section>
          <h2>Effets de prière</h2>
          <p>
            {prayer
              ? 'Choisissez un seul effet. Vos Foules restent disponibles.'
              : player.crowds
                ? 'Prière terminée ou aucun effet accessible.'
                : 'Une Foule au minimum est nécessaire.'}
          </p>
          {#each locations as at (at)}
            {@const min = data.places[at].minCrowds}
            {@const action = view.options.find(
              ({ decision: d }) => d.kind === 'prayerEffect' && d.at === at,
            )}
            {#if min !== null}
              <button
                class="item"
                disabled={!action}
                onclick={() => action && submit(action)}
              >
                <img src={placeArt(at, screen.theme)} alt="" />
                <span
                  ><strong>{where(at)} · {min} Foule{min > 1 ? 's' : ''}</strong
                  >{effects['L' + at]}
                  {#if action}<b>Appliquer cet effet</b
                    >{:else if prayer && player.crowds >= min}<small
                      >Conditions de l’effet non remplies</small
                    >{/if}</span
                ></button
              >
            {/if}
          {/each}
        </section>
      {/snippet}
      {#if prayer}{@render prayers()}{/if}
      <section>
        <h2>Privilèges disponibles</h2>
        {#if prayer}<p>Choisissez ou passez la prière pour acheter.</p>{/if}
        {#each offers as { card, info, buy, slot } (slot)}
          {@const missing = card.price - player.coins}
          <button
            class="item"
            disabled={!buy}
            onclick={() => buy && submit(buy)}
          >
            <img src={info.art} alt="" />
            <span
              ><strong>{info.title}</strong><small>{info.note}</small
              >{info.text}
              {#if missing > 0}<b class="missing"
                  >Il manque {missing} pièce{missing > 1 ? 's' : ''}</b
                >{:else if buy}<b>Acheter · {card.price} pièces</b>{/if}</span
            >
          </button>
        {:else}<p>Le Palais est vide.</p>{/each}
      </section>
      <section>
        <h2>Vendre une Intrigue</h2>
        {#each sales as action, i (i)}
          {#if action.decision.kind === 'sell'}
            {@const id = action.decision.card}
            {@const info = cardInfo(id)}
            <button class="item" onclick={() => submit(action)}
              ><span
                ><strong>{info.title}</strong>{info.text}<b
                  >Vendre · +{Math.min(
                    view.bank,
                    data.intrigues.find((c) => c.id === id)!.sale,
                  )} pièces</b
                ></span
              ></button
            >
          {/if}
        {:else}<p>
            {prayer
              ? 'Vente après la prière.'
              : view.bank
                ? 'Aucune Intrigue à vendre.'
                : 'La banque est vide.'}
          </p>{/each}
      </section>
      {#if !prayer}{@render prayers()}{/if}
    </div>
  {/key}
  <footer>
    <button
      class="primary full"
      disabled={!stop}
      onclick={() => stop && submit(stop)}
      >{prayer
        ? 'Passer la prière et voir le marché'
        : 'Terminer le commerce'}</button
    >
  </footer>
</main>

<style>
  main {
    height: 100dvh;
    max-width: 680px;
    margin: auto;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    background: var(--base);
    padding: env(safe-area-inset-top) 0 env(safe-area-inset-bottom);
    overflow-wrap: anywhere;
  }
  header,
  footer {
    padding: 12px;
    background: var(--surface);
  }
  header {
    background-size: cover;
    background-position: center;
  }
  h1 {
    font-size: 1.45rem;
  }
  .funds {
    color: var(--gold);
    margin: 8px 0;
    font-weight: bold;
  }
  .body {
    overflow: auto;
    padding: 0 12px 12px;
  }
  section {
    display: grid;
    gap: 8px;
    margin-top: 16px;
  }
  h2 {
    font-size: 1.16rem;
    color: var(--gold);
  }
  p,
  small {
    color: var(--muted);
  }
  .item {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    text-align: left;
    justify-content: start;
    padding: 10px;
    line-height: 1.32;
  }
  .item span {
    display: grid;
    gap: 4px;
    flex: 1;
    min-width: 0;
  }
  img {
    width: 24%;
    height: 100px;
    border-radius: 7px;
    object-fit: cover;
  }
  strong {
    font: bold 1.08rem var(--title);
  }
  b {
    color: #86e6ba;
  }
  .item:disabled {
    background: #202127;
    border-color: #404149;
    color: #aaaab1;
  }
  :disabled img {
    filter: grayscale(1);
    opacity: 0.55;
  }
  .missing {
    color: #ff979c;
  }
</style>
