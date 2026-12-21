<script lang="ts">
  import Priest from './Priest.svelte';
  import type { Tile } from './board';
  let {
    p,
    placedPiece,
    discs = false,
    total = false,
  }: {
    p: Tile['people'][number];
    placedPiece?: string;
    discs?: boolean;
    total?: boolean;
  } = $props();
  // La dernière pose termine l’addition sans changer l’ordre du plateau.
  let parts = $derived(
    placedPiece
      ? p.parts.toSorted(
          (a, b) => Number(a.id === placedPiece) - Number(b.id === placedPiece),
        )
      : p.parts,
  );
</script>

<span class="forces" title={p.description}>
  {#each parts as part, i (part.id)}
    <span class="term"
      >{i ? '+' : ''}{#if discs && !part.altar}<Priest
          rune={p.rune}
          color={p.color}
          value={part.force}
          chief={part.chief}
          placed={part.id === placedPiece}
        />{:else}{part.label}{/if}{#if part.stake}<span
          class="stake"
          aria-label={'Mise des Bas-fonds de ' + part.stake + ' pièces'}
          ><svg
            width="16"
            height="16"
            viewBox="0 0 20 20"
            fill="#c18426"
            stroke="#ffe593"
            stroke-width="1.3"
            aria-hidden="true"
            ><path d="M2 5v10a8 3 0 0 0 16 0V5Z" /><path
              d="M2 8a8 3 0 0 0 16 0M2 12a8 3 0 0 0 16 0"
              fill="none"
            /><ellipse cx="10" cy="5" rx="8" ry="3" fill="#ffce63" /></svg
          >{part.stake}</span
        >{/if}</span
    >
  {/each}
  {#if total && p.parts.length > 1}<span>= {p.influence}</span>{/if}
</span>

<style>
  .forces {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    max-width: 100%;
    font-variant-numeric: tabular-nums;
  }
  .term,
  .stake {
    display: inline-flex;
    align-items: center;
    white-space: nowrap;
    gap: 2px;
  }
  .forces:has(:global(.placed)) .term {
    gap: 5px;
    margin-right: 3px;
  }
  .stake {
    background: #382411;
    color: #ffe593;
    border-radius: 5px;
    padding: 1px 3px 1px 1px;
    margin-left: 2px;
    font: bold 0.77rem var(--body);
  }
</style>
