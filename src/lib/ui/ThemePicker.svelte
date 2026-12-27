<script lang="ts">
  import { base } from '$app/paths';
  import { themes, variables } from './themes/registry';
  const previews = import.meta.glob<string>(
    './themes/packs/*/*.{webp,png,svg}',
    {
      eager: true,
      query: '?url',
      import: 'default',
    },
  );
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
      <img
        src={previews[`./themes/packs/${theme.id}/${theme.preview}`] ??
          `${base}/${theme.id}/${theme.preview}`}
        alt=""
      />
      <strong>{theme.name} {choice === theme.id ? '✓' : ''}</strong>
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
    grid-template-columns: minmax(0, 1fr);
    text-align: left;
    overflow: hidden;
    border: 2px solid var(--border);
    border-radius: 8px;
    color: var(--text);
    background: var(--base);
    font-family: var(--body);
    gap: 0;
    padding: 0;
  }
  .sample[aria-pressed='true'] {
    border-color: var(--target);
    box-shadow: 0 0 0 2px var(--target);
  }
  img {
    width: 100%;
    height: clamp(64px, 11svh, 120px);
    object-fit: cover;
    object-position: center;
  }
  strong {
    padding: 9px 14px;
    font: 700 1.1rem var(--title);
    color: var(--accent);
  }
  .sample:focus-visible {
    outline: 3px solid var(--focus);
  }
</style>
