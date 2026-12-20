<script lang="ts">
  import Crown from '@lucide/svelte/icons/crown';
  import type { Tile } from './board';
  let { winner }: { winner: NonNullable<Tile['champion']> } = $props();
</script>

<span class="winner" style:color={winner.tone}>
  <Crown size={14} /><b class="ellipsis">{winner.name}</b>
</span>

<style>
  .winner {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: 100%;
    border: 1px solid currentColor;
    border-radius: 20px;
    padding: 3px 6px;
    background: var(--base);
    font-size: 0.8rem;
    align-self: start;
  }
</style>
