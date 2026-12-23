<script lang="ts">
  import Reserve from './Reserve.svelte';
  import { deities } from '$lib/ui/deities';
  import Users from '@lucide/svelte/icons/users';
  import Crown from '@lucide/svelte/icons/crown';
  import { colors } from './setup';
  import { portrait } from './library';
  import type { Screen } from './controller';
  import { countAltars, readyCount } from './board';
  let {
    screen,
    player,
    includeActor = false,
    track,
    all,
  }: {
    screen: Screen;
    includeActor?: boolean;
    track?: number;
    player: (i: number) => void;
    all: () => void;
  } = $props();
  let v = $derived(screen.view);
  let seats = $derived(v.players.map((_, i) => i).filter((i) => i !== v.actor));
  let order = $derived(
    includeActor && v.actor != null ? [v.actor, ...seats] : seats,
  );
</script>

<aside aria-label={includeActor ? 'Joueurs' : 'Adversaires'}>
  <button class="all" onclick={all}><Users size={20} />Tous</button>
  <div class="rail scroll">
    {#each order as i (i)}
      {@const p = v.players[i]}
      {@const color = colors[p.color]}
      <button
        class={['person', { current: track === i || i === v.actor }]}
        style:--tone={color.tone}
        onclick={() => player(i)}
        title={(screen.theme.layout === 'list'
          ? 'Repérer '
          : 'Voir la fiche de ') + screen.names[i]}
        aria-pressed={screen.theme.layout === 'list' ? track === i : undefined}
      >
        <img class="avatar" src={portrait(p.rune, screen.theme)} alt="" />
        <div class="stack">
          <strong class="ellipsis"
            >{color.symbol}
            {screen.names[i]}{#if v.first === i}
              · PJ{/if}
            {#if v.supremacy?.owner === i}<Crown
                color="var(--gold)"
                size={14}
              />{/if}</strong
          >
          <span class="stats"
            >{p.followers} Fidèles · {readyCount(v, i)} Prêtres · {p.miracles +
              p.intrigues} Cartes</span
          >
          <span class="stats"
            >{p.crowds} Foules · {p.coins} Pièces · {p.power} PD</span
          >
          <small
            >{deities[p.rune]} · {countAltars(v, i)}/5 Autels · {p.invocations}/2
            Inv.</small
          >
        </div>
        <span class="stats"
          ><Reserve {screen} seat={i} size={27} label={false} /></span
        >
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
    scrollbar-width: thin;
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
    flex: 1 0 208px;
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
  .stats {
    grid-column: 1/-1;
    font-size: 0.82rem;
    line-height: 1.2;
  }
  strong {
    color: var(--tone);
  }
  small {
    display: none;
  }
  @media (min-width: 1000px) {
    small {
      display: block;
      grid-column: 1/-1;
      color: var(--muted);
    }
  }
</style>
