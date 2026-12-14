<script lang="ts">
  import Lock from '@lucide/svelte/icons/lock-keyhole';
  import Check from '@lucide/svelte/icons/check';
  import type { Screen } from '../controller';
  import { playable, type Tile } from '../board';
  import type { Place } from '../../engine/types';
  import { where } from '../library';
  import { sites, cartouche } from './atlas';
  import type { Cue } from '../storage';
  import { colors } from '../setup';
  let {
    screen,
    tiles,
    selected,
    piece,
    track,
    choose,
    overview = false,
    cue,
  }: {
    screen: Screen;
    tiles: Tile[];
    selected?: Place;
    piece?: string;
    track?: number;
    choose?: (at: Place) => void;
    overview?: boolean;
    cue?: Cue;
  } = $props();
</script>

<div
  class="atlas"
  class:overview
  aria-label="Plan des treize lieux"
  role="group"
>
  {#each tiles as tile (tile.at)}
    {@const at = tile.at}
    {@const on = !overview && playable(screen.view, at, piece)}
    {@const locked = !overview && screen.view.window === 'intention' && !on}
    {@const marked = tile.people.find((p) => p.seat === track)}
    {@const active = tile.status === 'Actif'}
    {@const chosen = at === selected}
    {@const stamp = cue?.at === at}
    <button
      data-at={at}
      class={[
        'site',
        {
          on,
          locked,
          active,
          chosen,
          marked,
          stamp,
          quiet: track !== undefined && !marked,
          past: tile.status === 'Résolu' || tile.status === 'Ignoré',
        },
      ]}
      style:left={sites[at][0] + '%'}
      style:top={sites[at][1] + '%'}
      style:--mark={marked?.tone}
      aria-pressed={chosen}
      aria-label={[
        at,
        where(at),
        tile.status,
        locked ? 'indisponible' : on ? 'accessible' : '',
        ...tile.people.map((p) => p.name + ' influence ' + p.influence),
      ].join(' ')}
      onclick={() => choose?.(at)}
      tabindex={cue ? -1 : 0}
    >
      <span class="tag"
        ><b>{at}</b><strong>{cartouche(at) ?? where(at)}</strong>
        {#if locked}<Lock
            size={11}
          />{:else if chosen || tile.status === 'Résolu'}<Check
            size={12}
          />{/if}
      </span>
      {#if tile.people.length}
        <span class="flags" class:many={tile.people.length > 1}>
          {#each tile.people as p (p.seat)}
            <span
              class:highlight={p.seat === track}
              style:--tone={p.tone}
              title={p.name + ' · ' + p.influence}
            >
              <b>{p.symbol}</b>{#if tile.people.length === 1}<span
                  class="ellipsis">{p.name}</span
                >{/if}{p.influence}
            </span>
          {/each}
        </span>
      {/if}
      {#if stamp && cue}<span
          class="stampInk"
          style:--tone={cue.color ? colors[cue.color].tone : 'var(--accent)'}
          >{cue.token ?? '✦'}</span
        >{/if}
    </button>
  {/each}
</div>

<style>
  .atlas {
    position: relative;
    isolation: isolate;
    width: 100%;
    height: 100%;
    min-height: 380px;
    background: var(--atlas) center/100% 100% no-repeat;
    container-type: inline-size;
    box-shadow: inset 0 0 24px #39120966;
  }
  .atlas.overview {
    height: auto;
    aspect-ratio: 4/5;
  }
  .atlas:before {
    content: '';
    position: absolute;
    inset: 4px;
    pointer-events: none;
    border: 1px solid #ffebac;
    outline: 2px solid #54371b99;
  }
  .site {
    position: absolute;
    translate: -50% -50%;
    width: 30%;
    height: 48px;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    place-items: center;
    gap: 0;
    align-content: center;
    line-height: 1;
    filter: drop-shadow(0 2px 2px #321900ae);
    font-size: clamp(0.75rem, 3.55cqw, 1.08rem);
  }
  .tag {
    display: inline-flex;
    position: relative;
    align-items: center;
    gap: 3px;
    padding: 2px 6px 2px 2px;
    background: #fff2cf;
    border-radius: 20px 4px 4px 20px;
    box-shadow:
      0 0 0 1px #694524,
      inset 0 0 0 1px #d1b582;
    font-family: var(--title);
    color: #322211;
    white-space: nowrap;
  }
  .tag:after {
    content: '';
    position: absolute;
    bottom: -5px;
    left: 45%;
    border-top: 5px solid #fff2cf;
    border-inline: 5px solid transparent;
  }
  .tag b {
    background: #7f2a1a;
    color: #fff4d6;
    display: grid;
    place-items: center;
    border-radius: 50%;
    width: 1.55em;
    height: 1.55em;
  }
  .on .tag {
    background: #064a43;
    color: #fff9dd;
    box-shadow:
      0 0 0 1px #fff3bd,
      0 0 0 2px #073429;
  }
  .on .tag:after {
    border-top-color: #064a43;
  }
  .on .tag b {
    background: #ffdf92;
    color: #14302c;
  }
  .locked .tag {
    background: #eee0c2;
    color: #584635;
  }
  .locked .tag b,
  .past .tag b {
    background: #665744;
  }
  .past:not(.chosen) {
    filter: grayscale(0.7);
  }
  .quiet:not(.chosen, .active) {
    opacity: 0.62;
  }
  .site:is(.active, .chosen, .stamp, .marked, :focus-visible) {
    z-index: 3;
    opacity: 1;
  }
  .marked .tag {
    outline: 3px solid var(--mark);
    box-shadow: 0 0 0 5px white;
  }
  .site:is(.chosen, .active, .stamp) .tag {
    background: #9e2916;
    outline: 2px solid #ffdd73;
    color: #fff6d7;
    box-shadow:
      0 0 0 4px #682213,
      0 0 18px 6px #fff3af;
    animation: ink 0.18s ease-out;
  }
  .site:is(.chosen, .active, .stamp) .tag:after {
    border-top-color: #9e2916;
  }
  .flags {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 1px;
    width: 100%;
    margin-top: 3px;
    z-index: 1;
  }
  .flags > span {
    display: flex;
    align-items: center;
    gap: 3px;
    border-radius: 3px;
    max-width: 100%;
    color: white;
    background: var(--tone);
    font: bold clamp(0.75rem, 3cqw, 1rem)/1.1 var(--body);
    padding: 1px 3px;
    border: 1px solid #fff2cc;
    animation: ink 0.2s;
  }
  .many > span {
    gap: 1px;
    padding: 1px 2px;
  }
  .flags .highlight {
    outline: 2px solid #ffdd73;
  }
  .stampInk {
    position: absolute;
    top: -15px;
    left: 50%;
    translate: -50% 0;
    display: grid;
    place-items: center;
    width: 52px;
    height: 52px;
    background: var(--tone);
    border: 5px double #ffe3af;
    color: white;
    box-shadow: 0 4px 8px #311b0d77;
    border-radius: 50%;
    font: 700 1.6rem var(--title);
    animation: press 0.28s ease-out;
    z-index: 5;
  }
  .site:focus-visible {
    outline: 3px double white;
    background: #142a21a8;
  }
  @keyframes ink {
    from {
      opacity: 0.55;
      transform: scale(0.88);
    }
  }
  @keyframes press {
    from {
      transform: translateY(-42px) rotate(24deg) scale(2.4);
      opacity: 0;
    }
    70% {
      transform: scale(0.82) rotate(-8deg);
    }
  }
  @container (max-width:480px) {
    .flags.many > span {
      font-size: 0.72rem;
      gap: 0;
      line-height: 1;
      padding: 1px;
    }
  }
  @container (max-width:345px) {
    .tag {
      gap: 2px;
      padding-right: 3px;
      font-size: 0.7rem;
    }
    .flags > span {
      font-size: 0.68rem;
    }
  }
</style>
