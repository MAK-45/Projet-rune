<script lang="ts">
  import { themes, variables } from './themes/registry';
  import { vignette } from './layouts/atlas';
  import { placeArt } from './library';
  let {
    current,
    apply,
    cancel,
    personal = false,
  }: {
    current: string | null;
    apply: (value: string | null) => void;
    cancel: () => void;
    personal?: boolean;
  } = $props();
  let draft = $state<string | null | undefined>();
  let choice = $derived(draft === undefined ? current : draft);
</script>

<div class="stack">
  {#each themes as theme (theme.id)}
    <button
      class="sample"
      style={variables(theme)}
      aria-pressed={choice === theme.id}
      onclick={() => (draft = theme.id)}
    >
      <span
        class={['port', { paperArt: theme.scheme === 'light' }]}
        style={theme.layout === 'list'
          ? vignette(9)
          : 'background-image:url(' + placeArt(9, theme) + ')'}
      ></span>
      <span class="caption"
        ><b>09 · Le Port</b> <span>▲ Tiamat 1 · ≈ Vous 2</span></span
      >
      <strong>{theme.name} {choice === theme.id ? '✓' : ''}</strong>
      <span>{theme.description}</span>
    </button>
  {/each}
  {#if personal}<button
      class="secondary"
      aria-pressed={choice === null}
      onclick={() => (draft = null)}
      >Thème de l’appareil {choice === null ? '✓' : ''}</button
    >{/if}
  <div class="line">
    <button class="secondary fill" onclick={cancel}>Annuler</button><button
      class="primary fill"
      onclick={() => apply(choice)}>Appliquer</button
    >
  </div>
</div>

<style>
  .sample {
    display: grid;
    grid-template-columns: 1fr;
    text-align: left;
    overflow: hidden;
    border: 2px solid var(--border);
    border-radius: 8px;
    color: var(--text);
    background: var(--base);
    font-family: var(--body);
    gap: 0;
    padding-bottom: 10px;
  }
  .sample[aria-pressed='true'] {
    border-color: var(--target);
    box-shadow: 0 0 0 2px var(--target);
  }
  .sample > span:not(.port),
  strong {
    padding: 4px 12px;
  }
  .port {
    height: clamp(54px, 10svh, 98px);
    background: center 54% / cover;
  }
  .paperArt {
    border-bottom: 3px double var(--accent);
  }
  .caption {
    display: flex;
    justify-content: space-between;
    gap: 4px;
    flex-wrap: wrap;
    background: var(--surface);
    font-size: 0.91rem;
    color: var(--target);
  }
  strong {
    font: 700 1.1rem var(--title);
    color: var(--accent);
  }
  .sample:focus-visible {
    outline: 3px solid var(--focus);
  }
</style>
