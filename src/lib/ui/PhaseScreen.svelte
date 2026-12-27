<script lang="ts">
  import { base } from '$app/paths';
  import { placeArt, where } from './library';
  import { phaseInfo, type PhaseNotice } from './phases';
  import { recaps } from './resolution';
  import type { Screen } from './controller';
  import { vignette } from './layouts/atlas';
  import type { Place } from '../engine/types';
  import PlaceRecap from './PlaceRecap.svelte';
  import Crown from '@lucide/svelte/icons/crown';
  import Pin from '@lucide/svelte/icons/map-pin';
  import Sparkles from '@lucide/svelte/icons/sparkles';
  import Coins from '@lucide/svelte/icons/coins';
  import Scale from '@lucide/svelte/icons/scale';
  import Flag from '@lucide/svelte/icons/flag';
  let {
    phase,
    names,
    next,
    screen,
    theme,
  }: {
    phase: PhaseNotice;
    names: string[];
    next: () => void;
    screen?: Screen;
    theme?: Screen['theme'];
  } = $props();
  const icons = {
    celebration: Crown,
    placement: Pin,
    prayer: Sparkles,
    trade: Coins,
    resolution: Scale,
    end: Flag,
  };
  let Icon = $derived(icons[phase.kind]);
  let info = $derived(phaseInfo[phase.kind]);
  let location = $derived(
    phase.at ??
      {
        celebration: 4,
        prayer: 5,
        trade: 10,
        placement: 0,
        end: 0,
        resolution: 0,
      }[phase.kind],
  );
  let summary = $derived(
    screen && phase.kind === 'end' ? recaps(screen.log, phase.turn) : [],
  );
  let art = $derived(
    location
      ? placeArt(location, theme)
      : theme?.layout === 'gallery' || theme?.layout === 'balance'
        ? placeArt(4, theme)
        : base + '/obsidienne/city.webp',
  );
</script>

<main class={{ ledger: theme?.layout === 'list' }}>
  <section class={{ ending: summary.length > 0 }}>
    <div class="scroll">
      {#if theme?.layout === 'list'}
        <div
          class="hero"
          style={location
            ? vignette(location as Place)
            : 'background:var(--atlas) center/cover'}
        ></div>
      {:else}
        <img class="hero" src={art} alt="" />
      {/if}
      <div class="seal"><Icon size={25} /></div>
      <div class="copy" aria-live="polite">
        <div class="eyebrow divider">Tour {phase.turn}</div>
        <h1>{info[0]}</h1>
        {#if phase.kind === 'resolution' && !phase.at}
          <p>
            Aucun lieu à disputer ce tour. La partie passe à la vérification des
            victoires.
          </p>
        {:else if summary.length && screen}
          <p>
            {screen.view.outcome
              ? 'Les conditions de victoire sont vérifiées.'
              : names[screen.view.first] + ' commencera le prochain tour.'}
          </p>
        {:else}<p>{info[1]}</p>{/if}
        {#if phase.actor !== undefined}
          <strong>À jouer · {names[phase.actor]}</strong>
        {:else if phase.at}
          <strong>Lieu {phase.at} · {where(phase.at)}</strong>
        {/if}
      </div>
      {#if summary.length && screen}
        <div class="list stack">
          {#each summary as place (place.at)}
            <PlaceRecap {place} {screen} appearance={theme} />
          {/each}
        </div>
      {/if}
    </div>
    <div class="continue">
      <button class="primary full" onclick={next}>OK</button>
    </div>
  </section>
</main>

<style>
  main {
    height: 100dvh;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    place-items: center;
    padding: max(14px, env(safe-area-inset-top)) 14px
      max(14px, env(safe-area-inset-bottom));
    background: radial-gradient(
      ellipse at center,
      color-mix(in srgb, var(--accent) 10%, transparent),
      transparent 72%
    );
  }
  section {
    width: min(100%, 490px);
    max-height: 100%;
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
    grid-template-columns: minmax(0, 1fr);
    text-align: center;
    border-radius: 16px;
    overflow: hidden;
    border: 1px solid var(--border);
    background: var(--surface);
    box-shadow: 0 12px 65px #0005;
    animation: arrive 0.18s ease-out;
  }
  .ledger {
    background:
      linear-gradient(#153530af, #0e3430cf),
      var(--atlas) center/cover;
  }
  .ledger section {
    background: var(--paper);
    border: 6px double var(--border);
    border-radius: 3px;
  }
  .hero {
    width: 100%;
    height: clamp(95px, 23dvh, 210px);
    object-fit: cover;
    display: block;
  }
  .seal {
    position: relative;
    display: grid;
    place-items: center;
    width: 54px;
    height: 54px;
    border-radius: 50%;
    margin: -27px auto 10px;
    border: 4px double var(--accent);
    color: var(--accent);
    background: var(--surface);
  }
  .copy {
    padding: 0 22px 4px;
    overflow-wrap: anywhere;
  }
  h1 {
    margin: 8px 0 12px;
    font-size: clamp(1.45rem, 6vw, 2rem);
  }
  p {
    line-height: 1.5;
    color: var(--muted);
  }
  strong {
    display: block;
    color: var(--target);
    margin-top: 15px;
  }
  .continue {
    padding: 18px 22px 22px;
  }
  .ending {
    width: min(100%, 620px);
  }
  .ending .hero {
    height: 95px;
  }
  .list {
    padding: 12px 14px;
  }
</style>
