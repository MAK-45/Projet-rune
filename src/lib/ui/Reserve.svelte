<script lang="ts">
  import type { Screen } from './controller';
  import { reserve, type Reserve } from './priests';
  import Priest from './Priest.svelte';
  let {
    screen,
    seat,
    snapshot,
    size = 34,
    label = true,
  }: {
    screen: Screen;
    seat: number;
    snapshot?: Reserve;
    size?: number;
    label?: boolean;
  } = $props();
  let player = $derived(screen.view.players[seat]);
  let ready = $derived(
    snapshot ?? reserve(screen.view.pieces, seat, player.patriarch),
  );
  let total = $derived(
    ready.values.length + Number(ready.patriarch !== undefined),
  );
</script>

<span class="rack" style:--disc={size + 'px'}>
  {#if label}<span
      >{total} Prêtre{total === 1 ? '' : 's'} disponible{total === 1
        ? ''
        : 's'}</span
    >{/if}
  {#each [...new Set(ready.values)] as value (value)}<Priest
      rune={player.rune}
      color={player.color}
      {value}
      count={ready.values.filter((v) => v === value).length}
    />{/each}
  {#if ready.patriarch !== undefined}<Priest
      rune={player.rune}
      color={player.color}
      value={ready.patriarch}
      chief
    />{/if}
  {#if !label && !total}Aucun Prêtre disponible{/if}
</span>

<style>
  .rack {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 6px;
    max-width: 100%;
    padding: 7px 0 3px;
    color: var(--muted);
    font: 0.84rem var(--body);
  }
</style>
