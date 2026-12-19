<script lang="ts">
  import { placeArt, where } from './library';
  import { phaseInfo, type PhaseNotice } from './phases';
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
  }: { phase: PhaseNotice; names: string[]; next: () => void } = $props();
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
</script>

<main>
  <div class="scroll">
    <section aria-live="polite">
      <img
        src={location ? placeArt(location) : '/obsidienne/city.webp'}
        alt=""
      />
      <div class="seal"><Icon size={28} /></div>
      <div class="eyebrow">Tour {phase.turn}</div>
      <h1>{info[0]}</h1>
      {#if phase.kind === 'resolution' && !phase.at}
        <p>
          Aucun lieu à disputer ce tour. La partie passe à la vérification des
          victoires.
        </p>
      {:else}
        <p>{info[1]}</p>
      {/if}
      {#if phase.actor !== undefined}
        <strong>À jouer · {names[phase.actor]}</strong>
      {:else if phase.at}
        <strong>Lieu {phase.at} · {where(phase.at)}</strong>
      {/if}
    </section>
  </div>
  <button class="primary full" onclick={next}>OK</button>
</main>

<style>
  main {
    height: 100dvh;
    max-width: 560px;
    margin: auto;
    padding: max(16px, env(safe-area-inset-top)) 16px
      max(16px, env(safe-area-inset-bottom));
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
  }
  .scroll {
    display: flex;
    flex-direction: column;
  }
  section {
    margin: auto 0;
    flex: none;
    text-align: center;
    border-radius: 16px;
    overflow: hidden;
    border: 1px solid var(--border);
    background: var(--surface);
    padding-bottom: 26px;
  }
  img {
    width: 100%;
    height: clamp(110px, 30dvh, 260px);
    object-fit: cover;
    display: block;
  }
  .seal {
    position: relative;
    display: grid;
    place-items: center;
    width: 60px;
    height: 60px;
    border-radius: 50%;
    margin: -30px auto 16px;
    border: 4px double var(--accent);
    color: var(--accent);
    background: var(--surface);
  }
  h1 {
    margin: 8px 14px 14px;
    font-size: clamp(1.45rem, 6vw, 2rem);
    line-height: 1.2;
  }
  p {
    margin: auto;
    padding: 0 20px;
    max-width: 45ch;
    line-height: 1.5;
  }
  strong {
    display: block;
    color: var(--target);
    margin: 18px 20px 0;
    padding-top: 14px;
    border-top: 1px solid var(--border);
    overflow-wrap: anywhere;
  }
  button {
    min-height: 54px;
  }
</style>
