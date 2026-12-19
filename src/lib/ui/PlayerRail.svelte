<script lang="ts">
  import { deities } from '$lib/ui/deities';
  import User from '@lucide/svelte/icons/user';
  import Coins from '@lucide/svelte/icons/coins';
  import Users from '@lucide/svelte/icons/users';
  import Cards from '@lucide/svelte/icons/gallery-vertical-end';
  import Crown from '@lucide/svelte/icons/crown';
  import { colors } from './setup';
  import { portrait } from './library';
  import type { Screen } from './controller';
  import { countAltars } from './board';
  let {
    screen,
    player,
    all,
  }: { screen: Screen; player: (i: number) => void; all: () => void } =
    $props();
  let v = $derived(screen.view);
</script>

<aside aria-label="Joueurs">
  <button class="all" onclick={all}><Users size={20} />Tous</button>
  <div class="rail scroll">
    {#each v.players as p, i (p.color)}
      {@const color = colors[p.color]}
      <button
        class={['person', { current: v.actor === i }]}
        style:--tone={color.tone}
        onclick={() => player(i)}
        aria-label={'Voir la fiche de ' + screen.names[i]}
      >
        <img class="avatar" src={portrait(p.rune)} alt="" />
        <div class="stack">
          <strong class="ellipsis"
            >{color.symbol}
            {screen.names[
              i
            ]}{#if v.first === i && screen.theme.layout === 'list'}
              · PJ{/if}
            {#if v.supremacy?.owner === i}<Crown
                color="var(--gold)"
                size={14}
              />{/if}</strong
          >
          <span class="line"
            ><User size={14} />{p.followers}<Coins size={14} />{p.coins}<Users
              size={14}
            />{p.crowds}<Cards size={14} />{p.miracles + p.intrigues}</span
          >
          <small
            >{deities[p.rune]} · {p.invocations ? 'Ténèbres' : 'Lumière'} · {p.power}
            PD<br />{countAltars(v, i)}/5 Autels · {p.invocations}/2 Inv.</small
          >
        </div>
      </button>
    {/each}
  </div>
</aside>

<style>
  aside {
    display: flex;
    flex-direction: row-reverse;
    border-bottom: 1px solid var(--line);
    background: #121421ae;
    min-width: 0;
  }
  .rail {
    flex: 1;
    display: flex;
    gap: 8px;
    padding: 5px 10px;
    scroll-snap-type: x proximity;
    scrollbar-width: none;
  }
  .all {
    color: var(--gold);
    font-size: 0.82rem;
    flex-direction: column;
    gap: 2px;
    box-shadow: -6px 0 10px #0f112185;
    z-index: 1;
  }
  .person {
    flex: 1 0 140px;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 3px 6px;
    border: 1px solid #494858;
    padding: 4px 7px;
    border-radius: 6px;
    min-width: 0;
    scroll-snap-align: start;
    justify-content: start;
    text-align: left;
    background: #1f2132;
  }
  .person.current {
    border-color: var(--tone);
    background: linear-gradient(
      115deg,
      color-mix(in srgb, var(--tone) 14%, #171a29),
      #191c2e
    );
  }
  .stack {
    display: contents;
  }
  .avatar {
    width: 25px;
    height: 25px;
  }
  .line {
    font-size: 0.82rem;
    grid-column: 1/-1;
    justify-content: space-between;
    gap: 2px;
  }
  strong {
    color: var(--tone);
  }
  small {
    display: none;
  }
  @media (min-width: 1000px) {
    aside,
    .rail {
      flex-direction: column;
      border: none;
      background: none;
      gap: 10px;
      padding: 0;
    }
    .all {
      flex-direction: row;
      gap: 8px;
      border: 1px solid var(--line);
      font-size: 1rem;
      border-radius: 6px;
    }
    .person {
      flex: 0 0 auto;
      padding: 12px 9px;
    }
    .avatar {
      grid-row: span 3;
      width: 42px;
      height: 42px;
    }
    .line {
      grid-column: 2;
      justify-content: start;
      flex-wrap: wrap;
      font-size: 1rem;
      gap: 5px;
    }
    small {
      display: block;
      line-height: 1.45;
    }
  }
</style>
