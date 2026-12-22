<script lang="ts">
  import { explanations } from './resolution';
  import ResultPriests from './ResultPriests.svelte';
  import Crown from '@lucide/svelte/icons/crown';
  import { playerBalances } from './balances';
  import { colors } from './setup';
  import { portrait } from './library';
  import { deities } from './deities';
  import type { Screen } from './controller';
  import type { Recap } from './resolution';
  let {
    place,
    screen,
    theme,
  }: { place: Recap; screen: Screen; theme: Screen['theme'] } = $props();

  let totals = $derived(place.entries.at(-1)?.resolution?.totals);
  let score = $derived(place.score);
  let rows = $derived(playerBalances(place.entries));
</script>

<div class="cards">
  <div class="profiles">
    {#each rows as stats, seat (seat)}
      {@const player = screen.view.players[seat]}
      {@const winner = seat === score?.winner}
      {@const standing = score?.standings.find((s) => s.seat === seat)}
      {@const facts = explanations(place, seat)}
      {@const snapshot = totals?.[seat]?.reserve}
      <article class={{ won: winner }} style:--tone={colors[player.color].tone}>
        <div class="line">
          <img class="avatar" alt="" src={portrait(player.rune, theme)} />
          <div class="fill">
            <h2>{screen.names[seat]}</h2>
            <small
              >{deities[player.rune]} · {totals?.[seat]?.power ??
                standing?.power ??
                player.power} PD{#if standing}<span>
                  · Influence {standing.influence}</span
                >{/if}</small
            >
          </div>
          {#if winner}<Crown size={22} aria-label="Vainqueur" role="img" />{/if}
        </div>
        {#if snapshot}<ResultPriests
            name={screen.names[seat]}
            {snapshot}
            {seat}
            {player}
            {place}
          />{/if}
        <dl>
          {#each stats as stat (stat.key)}
            {#if stat.key !== 'ready'}
              <div class={{ changed: !!(stat.gain || stat.loss) }}>
                <dt>{stat.label}</dt>
                <dd>
                  {stat.value}
                  {#if stat.loss}<b class="loss">{stat.loss}</b>{/if}
                  {#if stat.gain}<b class="gain">+{stat.gain}</b>{/if}
                </dd>
              </div>
            {/if}
          {/each}
        </dl>
        <div class="facts">
          {#each facts as fact, i (i)}
            <div class:reward={fact.label === 'Récompense du lieu'}>
              <strong>{fact.label}</strong> · {fact.text}
            </div>
          {:else}<small>Aucun changement</small>{/each}
        </div>
      </article>
    {/each}
  </div>
</div>

<style>
  .cards {
    container-type: inline-size;
  }
  .profiles {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    padding: 12px;
  }
  article {
    padding: 12px;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: var(--surface);
  }
  .profiles article.won {
    border-color: var(--gold);
    animation: halo 1.65s ease-in-out infinite;
  }
  @keyframes halo {
    0%,
    100% {
      box-shadow: 0 0 2px #ffcd6722;
    }
    50% {
      box-shadow:
        0 0 11px #ffcd6799,
        inset 0 0 15px #ffcd6744;
    }
  }
  .facts {
    display: grid;
    gap: 5px;
    margin: 9px 0;
    font-size: 0.92rem;
  }
  .facts div {
    padding: 7px 9px;
    border-radius: 6px;
    background: #ffffff09;
    color: var(--muted);
  }
  .facts strong {
    color: var(--gold);
  }
  .facts .reward {
    color: #92efc7;
    background: #173b33;
  }
  .line {
    gap: 10px;
  }
  .avatar {
    width: 44px;
    height: 44px;
    border: 2px solid var(--tone);
    flex-shrink: 0;
  }
  h2 {
    color: var(--tone);
    font-size: 1.16rem;
  }
  .won > .line :global(svg) {
    color: var(--gold);
  }
  dl {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 5px;
    margin: 9px 0 0;
  }
  dl div:last-child {
    grid-column: span 2;
  }
  dl div {
    background: color-mix(in srgb, var(--text) 4%, transparent);
    padding: 5px 2px;
    text-align: center;
    border-radius: 6px;
  }
  dt {
    font-size: 0.77rem;
    color: var(--muted);
  }
  dd {
    margin: 2px 0 0;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  dd b {
    display: inline-block;
    padding: 1px 4px;
    border-radius: 5px;
    font-size: 0.92rem;
  }
  .gain {
    color: #afffdf;
    background: #115041;
  }
  .loss {
    color: #ffdedc;
    background: #832e38;
  }
  .changed {
    box-shadow: inset 0 0 0 1px var(--border);
  }
  @container (max-width: 740px) {
    .profiles {
      grid-template-columns: minmax(0, 1fr);
      padding: 8px;
      gap: 8px;
    }
    article {
      padding: 9px;
    }

    .avatar {
      width: 37px;
      height: 37px;
    }
    dl {
      gap: 4px;
    }
    dt {
      font-size: 0.74rem;
    }
  }
  @container (max-width: 346px) {
    dl {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
</style>
