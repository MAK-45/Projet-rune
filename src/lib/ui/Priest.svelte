<script lang="ts">
  import type { Rune, Color } from '../engine/types';
  import { robes } from './priests';
  import { deities } from './deities';
  import Crown from '@lucide/svelte/icons/crown';
  const id = $props.id();
  let {
    rune,
    color,
    value,
    chief = false,
    count = 1,
    placed = false,
  }: {
    rune: Rune;
    color: Color;
    value: number;
    chief?: boolean;
    count?: number;
    placed?: boolean;
  } = $props();
  let title = $derived(
    (chief ? 'Patriarche' : 'Prêtre') +
      ' · ' +
      deities[rune] +
      ' · force ' +
      value +
      (count > 1 ? ' ×' + count : '') +
      (placed ? ' · Dernière pose' : ''),
  );
</script>

<span class={['disc', { placed }]} role="img" aria-label={title} {title}>
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <linearGradient {id} x2="1" y2=".35">
        {#each ['#100e19', robes[color][0], robes[color][1], robes[color][0], '#151221', robes[color][0], robes[color][1]] as stop, i (i)}
          <stop offset={i / 6} stop-color={stop} />{/each}
      </linearGradient>
      <clipPath id={id + 'c'}><circle cx="50" cy="50" r="46" /></clipPath>
    </defs>
    <circle
      cx="50"
      cy="50"
      r="48"
      stroke={robes[color][1]}
      stroke-width="5"
      fill={robes[color][0]}
    />
    <g clip-path={'url(#' + id + 'c)'}>
      <path
        fill={'url(#' + id + ')'}
        d="M-5 106L2 74 21 61Q18 22 50 5Q82 20 79 61L98 74 105 106Z"
      />
      <path
        fill="#130f19"
        stroke="#ffda87"
        stroke-width="2.4"
        d="M50 17Q23 31 30 63L50 81 70 63Q77 31 50 17Z"
      />
      <path
        d="M10 73L32 62 50 79 68 62 90 73M22 68L45 99M78 68L55 99"
        stroke="#f4cb83"
        fill="none"
        stroke-width="3"
      />
      <path
        fill="#fff1b6"
        d="M50 8L56 17 50 25 44 17ZM50 78L57 86 50 95 43 86Z"
      />
    </g>
    <text
      x="50"
      y="66"
      text-anchor="middle"
      fill="#fff9dc"
      stroke="#19111a"
      stroke-width="4"
      paint-order="stroke">{value}</text
    >
  </svg>
  {#if chief}<Crown size={16} />{/if}
  {#if count > 1}<small>×{count}</small>{/if}
</span>

<style>
  .disc {
    display: inline-flex;
    position: relative;
    width: var(--disc, 44px);
    aspect-ratio: 1;
    flex: none;
    vertical-align: middle;
    border-radius: 50%;
    box-shadow: 0 2px 4px #0007;
  }
  .placed {
    margin: 4px;
    box-shadow:
      0 0 0 1px #211500,
      0 0 0 3px #ffe5a0,
      0 0 12px 4px #ffc051b0;
  }
  .placed::after {
    content: '';
    position: absolute;
    inset: -4px;
    border-radius: 50%;
    box-shadow: 0 0 10px 4px #ffcf69;
    pointer-events: none;
    animation: glow 1.15s ease-in-out infinite alternate;
  }
  @keyframes glow {
    from {
      opacity: 0.18;
      transform: scale(0.94);
    }
    to {
      opacity: 0.9;
      transform: scale(1.05);
    }
  }
  svg {
    width: 100%;
    height: 100%;
  }
  text {
    font:
      bold 51px Arial,
      serif;
  }
  .disc :global(.lucide) {
    position: absolute;
    top: -18%;
    left: 28%;
    width: 44%;
    height: 44%;
    color: #ffebaf;
    fill: #996316;
    filter: drop-shadow(0 1px 1px black);
  }
  small {
    position: absolute;
    bottom: -4px;
    right: -5px;
    color: white;
    background: #312437;
    border-radius: 5px;
    font: bold 11px Arial;
    padding: 1px 2px;
  }
</style>
