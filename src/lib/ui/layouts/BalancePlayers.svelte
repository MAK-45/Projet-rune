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

  let { screen, person }: { screen: Screen; person: (seat: number) => void } =
    $props();
  let v = $derived(screen.view);
</script>

<div class="players" aria-label="Situation des joueurs" role="group">
  {#each v.players as p, seat (p.color)}
    {@const color = colors[p.color]}
    {@const mine = v.actor === seat}
    {@const count = readyCount(v, seat)}
    {@const reserve = count + (count === 1 ? ' Prêtre' : ' Prêtres')}
    <button
      class:mine
      style:--tone={color.tone}
      onclick={() => person(seat)}
      title={'Voir la fiche de ' + screen.names[seat]}
    >
      <span class="line identity">
        <img class="avatar" alt="" src={portrait(p.rune, screen.theme)} />
        <span class="fill">
          <strong class="ellipsis"
            >{color.symbol}
            {mine ? 'Vous' : 'J' + (seat + 1)} · {deities[p.rune]}</strong
          >
          <small
            >{screen.names[seat]}{p.prayed
              ? ' · A prié'
              : v.first === seat
                ? ' · PJ'
                : ''}<span class="available"> · {reserve}</span></small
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
        <span class="reserve">{reserve}</span>
      </span>
    </button>
  {/each}
</div>

<style>
  .available {
    display: none;
  }
  .players {
    display: flex;
    gap: 8px;
    margin: 14px 0;
  }
  button {
    flex: 1;
    min-width: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
    padding: 10px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-left: 3px solid var(--tone);
    border-radius: 8px;
    text-align: left;
  }
  button:hover,
  button.mine {
    background: color-mix(in srgb, var(--tone) 7%, var(--surface));
    border-color: var(--tone);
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
  small {
    overflow-wrap: anywhere;
    font-size: 12px;
  }
  .stats,
  .stats span {
    display: flex;
    align-items: center;
    gap: 3px;
  }
  .stats {
    justify-content: space-between;
    font-size: 13px;
    font-weight: bold;
    flex-wrap: wrap;
    gap: 6px;
  }
  .stats :global(svg) {
    width: 15px;
    height: 15px;
    color: var(--muted);
  }
  .stats .reserve {
    font-size: 12px;
    color: var(--muted);
    font-weight: normal;
  }
  @media (max-width: 1100px) {
    .players {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 5px;
      margin: 9px 0;
    }
    button {
      padding: 5px 8px;
      grid-template-columns: minmax(0, 1fr) max-content;
      gap: 4px;
    }
    .stats {
      font-size: 12px;
      gap: 6px;
    }
    .stats :global(svg) {
      width: 13px;
      height: 13px;
    }
    .stats .reserve {
      display: none;
    }
    .available {
      white-space: nowrap;
      display: inline-block;
    }
    .identity {
      gap: 6px;
      font-size: 12px;
    }
    small {
      font-size: 11px;
    }
    .avatar {
      width: 28px;
      height: 30px;
    }
  }
  @media (max-width: 365px) {
    .avatar {
      display: none;
    }
    .stats {
      gap: 4px;
    }
    button {
      padding-inline: 5px;
    }
  }
</style>
