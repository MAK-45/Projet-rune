<script lang="ts">
  import Cards from '@lucide/svelte/icons/gallery-vertical-end';
  import Coins from '@lucide/svelte/icons/coins';
  import Landmark from '@lucide/svelte/icons/landmark';
  import User from '@lucide/svelte/icons/user-round';
  import Users from '@lucide/svelte/icons/users-round';
  import type { Screen } from '../controller';
  import { countAltars, readyCount } from '../board';
  import { colors } from '../setup';
  import { portrait } from '../library';
  import { deities } from '../deities';
  import Reserve from '../Reserve.svelte';

  let { screen, person }: { screen: Screen; person: (seat: number) => void } =
    $props();
  let v = $derived(screen.view);
  let seats = $derived(
    v.players
      .map((_, seat) => seat)
      .sort((a, b) => Number(b === v.actor) - Number(a === v.actor)),
  );
</script>

<div
  class="players scroll"
  aria-label="Situation des joueurs"
  role="group"
  style:--columns={Math.min(seats.length, 3.25)}
>
  {#each seats as seat (seat)}
    {@const p = v.players[seat]}
    {@const color = colors[p.color]}
    {@const mine = v.actor === seat}
    {@const count = readyCount(v, seat)}
    <button
      class:mine
      style:--tone={color.tone}
      onclick={() => person(seat)}
      title={'Voir la fiche de ' + screen.names[seat]}
    >
      <span class="line identity">
        <img class="avatar" alt="" src={portrait(p.rune, screen.theme)} />
        <span class="fill">
          <strong class="ellipsis">{color.symbol} {deities[p.rune]}</strong>
          <small class="ellipsis"
            >{mine ? 'Vous' : screen.names[seat]}{p.prayed
              ? ' · A prié'
              : v.first === seat
                ? ' · PJ'
                : ''}</small
          >
        </span>
      </span>
      <span class="stats">
        <b>{p.power} PD</b>
        <span title="Fidèles" aria-label={p.followers + ' Fidèles'}
          ><User />{p.followers}</span
        >
        <span title="Pièces" aria-label={p.coins + ' Pièces'}
          ><Coins />{p.coins}</span
        >
        <span title="Autels" aria-label={countAltars(v, seat) + ' Autels'}
          ><Landmark />{countAltars(v, seat)}</span
        >
        <span title="Foules" aria-label={p.crowds + ' Foules'}
          ><Users />{p.crowds}</span
        >
        <span title="Cartes" aria-label={p.miracles + p.intrigues + ' Cartes'}
          ><Cards />{p.miracles + p.intrigues}</span
        >
      </span>
      <span
        class="reserve"
        title={count + (count === 1 ? ' Prêtre' : ' Prêtres')}
      >
        {#if count}<Reserve
            {screen}
            {seat}
            label={false}
            size={26}
          />{:else}Aucun Prêtre{/if}
      </span>
    </button>
  {/each}
</div>

<style>
  .players {
    display: flex;
    gap: 6px;
    margin: 10px 0 4px;
    padding-bottom: 4px;
    overflow: auto;
    scroll-snap-type: x proximity;
    scrollbar-width: thin;
    justify-content: safe center;
  }
  button {
    flex: none;
    width: clamp(96px, calc((100% + 6px) / var(--columns) - 6px), 168px);
    aspect-ratio: 1;
    min-width: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 6px;
    padding: 7px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-top: 3px solid var(--tone);
    border-radius: 10px;
    text-align: left;
    scroll-snap-align: start;
    container-type: inline-size;
  }
  button:hover,
  button.mine {
    background: color-mix(in srgb, var(--tone) 8%, var(--surface));
    border-color: var(--tone);
  }
  .identity {
    gap: 6px;
  }
  .avatar {
    width: 34px;
    height: 34px;
  }
  strong,
  small {
    display: block;
    line-height: 1.3;
  }
  strong {
    color: var(--tone);
  }
  small,
  .reserve {
    font-size: 12px;
    color: var(--muted);
  }
  .stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    align-items: center;
    text-align: center;
    font-weight: bold;
    font-size: 14px;
    gap: 7px 2px;
  }
  .stats span {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 3px;
  }
  .stats b {
    white-space: nowrap;
    font-size: 12px;
  }
  .stats :global(svg) {
    width: 15px;
    height: 15px;
    color: var(--muted);
  }
  .reserve {
    border-top: 1px solid var(--line);
    text-align: center;
    padding-top: 5px;
  }
  .reserve :global(.rack) {
    padding: 0;
    gap: 5px;
    flex-wrap: nowrap;
  }
  .reserve :global(.disc) {
    flex-shrink: 1;
    min-width: 0;
  }
  .reserve :global(.rack:has(.disc:nth-child(5))) {
    gap: 2px;
  }
  @container (max-width:130px) {
    .avatar {
      width: 25px;
      height: 27px;
    }
    .identity {
      gap: 4px;
    }
    strong,
    .stats {
      font-size: 12px;
    }
    .stats {
      gap: 5px 1px;
    }
    .stats b,
    small {
      font-size: 10px;
    }
    .stats span {
      gap: 2px;
    }
    .stats :global(svg) {
      width: 12px;
      height: 12px;
    }
    .reserve :global(.rack) {
      gap: 4px;
    }
    .reserve :global(.disc small) {
      font-size: 8px;
      line-height: 1;
      padding: 0 1px;
      bottom: -3px;
      right: -2px;
    }
    .reserve :global(.disc) {
      --disc: clamp(19px, 21cqw, 25px);
    }
  }
  @container (max-width:102px) {
    .avatar {
      width: 21px;
      height: 24px;
    }
    strong {
      font-size: 11px;
    }
    .stats b {
      font-size: 9px;
    }
  }
  @container (max-width: 90px) {
    .avatar {
      width: 18px;
      height: 20px;
    }
    .stats {
      gap: 3px 1px;
      font-size: 11px;
    }
    .reserve :global(.rack) {
      gap: 3px;
    }
    .reserve :global(.disc) {
      --disc: 18px;
    }
  }
  @media (max-width: 435px) {
    button {
      padding: 4px 5px;
      gap: 2px;
    }
  }
</style>
