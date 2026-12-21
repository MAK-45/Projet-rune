<script lang="ts">
  import type { Rune } from '../engine/types';
  import { deities } from './deities';
  let { rune }: { rune: Rune } = $props();
</script>

<svg
  viewBox="0 0 36 36"
  role="img"
  aria-label={deities[rune]}
  fill="none"
  stroke="currentColor"
  stroke-width="2.4"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  {#if rune === 'Orcus'}<path
      fill="currentColor"
      stroke="none"
      d="M2 2l12 12 4-1 4 1L34 2l-5 18-6 6-2 6-3 3-3-3-2-6-6-6z"
    /><path
      stroke="#18181e"
      d="M8 9l4 7m16-7-4 7M11 19l4 2m10-2-4 2m-5 8h4"
    /><path stroke="#18181e" stroke-width="1.5" d="M18 16v8" />
  {:else if rune === 'Minerve'}<ellipse
      cx="18"
      cy="21"
      rx="5"
      ry="8"
      fill="currentColor"
    /><circle cx="18" cy="10" r="3" fill="currentColor" /><path
      d="M14 15 9 10 8 3m14 12 5-5 1-7M14 18 5 14 2 9m20 9 9-4 3-5M14 21l-9 2-3 5m20-7 9 2 3 5M14 24l-5 4-1 6m14-10 5 4 1 6"
    />
  {:else if rune === 'Saturne'}<path
      d="M10 19Q1 3 18 3t8 16M10 13l4 2m12-2-4 2M13 19C9 19 14 32 3 25M23 19C27 19 22 32 33 25M16 19c-3 5 3 9-5 13m9-13c3 5-3 9 5 13M18 23v10"
    />
  {:else if rune === 'Mercure'}<path
      d="M5 31c3-10 18-6 14-14l-7 4-9-3 6-7 4-1-3-7 11 5 10-4-4 8 6 2-6 4c5 7 0 12-1 14-5-5-12-5-21-1Z"
    /><path d="m13 13 3-1m6 13 3 2" />
  {:else if rune === 'Uranus'}<path
      d="M18 5c-8-4-12 5-11 9l-5 6 5 1 1 6 6 1 4 5 4-5 6-1 1-6 5-1-5-6c1-4-3-13-11-9Zm0 0v28M9 14l4 1m14-1-4 1"
    />
  {:else if rune === 'Fortuna'}<path
      d="m7 13-3-9 9 4 5-6 5 6 9-4-3 9H7Zm0 2v6q0 5 6 5v6h10v-6q6 0 6-5v-6M12 19l3 2m9-2-3 2m-3 7v4"
    />
  {:else if rune === 'Mars'}<path
      d="M17 17C2 21 1 9 6 3q0 9 8 8l4-6 4 6q8 1 8-8c5 6 4 18-11 14l-1 5zM4 26q4-5 9-1t10 0 9 0M5 32q4-5 9-1t10 0 8 0"
    />
  {:else if rune === 'Poseidon'}<circle
      cx="18"
      cy="18"
      r="2"
      fill="currentColor"
    /><ellipse
      cx="18"
      cy="18"
      rx="16"
      ry="6"
      transform="rotate(0 18 18)"
    /><ellipse
      cx="18"
      cy="18"
      rx="16"
      ry="6"
      transform="rotate(60 18 18)"
    /><ellipse cx="18" cy="18" rx="16" ry="6" transform="rotate(120 18 18)" />
  {/if}
</svg>

<style>
  svg {
    width: var(--emblem, 38px);
    height: var(--emblem, 38px);
    border: 1px solid currentColor;
    border-radius: 50%;
    padding: 4px;
    background: radial-gradient(#30303b, #0d0e13);
    flex: none;
  }
</style>
