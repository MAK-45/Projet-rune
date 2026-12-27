<script lang="ts">
  import { base } from '$app/paths';
  import '@fontsource/cinzel/latin-700.css';
  import '@fontsource/atkinson-hyperlegible/latin-400.css';
  import '@fontsource/atkinson-hyperlegible/latin-700.css';
  import '@fontsource/fraunces/latin-700.css';
  import '@fontsource/source-sans-3/latin-400.css';
  import '@fontsource/source-sans-3/latin-700.css';
  import '../lib/ui/base.css';
  import '../lib/ui/themes/paper.css';
  import '../lib/ui/themes/gallery.css';
  import '../lib/ui/themes/balance.css';
  import { Table } from '$lib/ui/controller';
  import { setTable } from '$lib/ui/context';
  import { themeFor, variables } from '$lib/ui/themes/registry';
  import { onMount } from 'svelte';
  let { children } = $props();
  setTable(new Table(() => window.localStorage));
  onMount(() => {
    try {
      document.documentElement.classList.toggle(
        'still',
        localStorage.getItem('rune.ui.still') === '1',
      );
    } catch {
      /* Mode privé */
    }
  });
</script>

<svelte:head
  ><link rel="icon" href={base + '/rune.svg'} /><meta
    name="theme-color"
    content="#10121f"
  /></svelte:head
>
<div class="universe" style={variables(themeFor())}>{@render children()}</div>
