<script lang="ts">
  import { tick } from 'svelte';
  import Crown from '@lucide/svelte/icons/crown';
  import Sparkles from '@lucide/svelte/icons/sparkles';
  import type { Screen } from './controller';
  import { verdict, type Report } from './resolution';
  import ResultCards from './ResultCards.svelte';
  import { colors } from './setup';
  import { abilities } from './descriptions';
  import { deities } from './deities';
  import { placeArt, portrait, where } from './library';
  import { vignette } from './layouts/atlas';
  import type { Place } from '../engine/types';

  let {
    screen,
    theme,
    notice,
    next,
  }: {
    screen: Screen;
    theme: Screen['theme'];
    notice: NonNullable<Report['notice']>;
    next: () => void;
  } = $props();
  let place = $derived(notice.kind === 'result' ? notice.place : undefined);
  let at = $derived(
    place?.at ??
      (notice.kind === 'ability' ? notice.entry.resolution?.at : undefined),
  );
  let score = $derived(place?.score);
  let turn = $derived(
    notice.kind === 'ability' ? notice.entry.turn : notice.place.turn,
  );
  function focusHeading(node: HTMLElement) {
    void tick().then(() => node.focus({ preventScroll: true }));
  }
</script>

<main class={{ power: notice.kind === 'ability' }}>
  <section aria-labelledby="heading">
    <div class="scroll">
      <header>
        {#if at}
          {#if theme.layout === 'list'}
            <div class="image" style={vignette(at as Place)}></div>
          {:else}
            <img class="image" src={placeArt(at, theme)} alt="" />
          {/if}
        {/if}
        <div class="caption">
          <div class="eyebrow">
            Tour {turn} · {place ? 'Lieu résolu' : 'Pouvoir divin'}
          </div>
          <h1 id="heading" tabindex="-1" {@attach focusHeading}>
            {at} · {where(at ?? 0)}
          </h1>
          {#if score}
            <div class="winner">
              {#if score.winner != null}<Crown size={18} /><b
                  >{screen.names[score.winner]}</b
                > <span>·</span>
              {/if}{verdict(score)}
            </div>
          {/if}
        </div>
      </header>
      {#if notice.kind === 'ability'}
        {@const actor = screen.view.players[notice.seat]}
        {@const info = abilities[notice.id]}
        <div class="explanation stack" style:--tone={colors[actor.color].tone}>
          <div class="line">
            <img class="avatar" alt="" src={portrait(actor.rune, theme)} />
            <div>
              <b style:color="var(--tone)"
                >{screen.names[notice.seat]} · {deities[actor.rune]}</b
              >
              <h2>{info.name}</h2>
            </div>
          </div>
          <div class="price"><Sparkles size={16} /> Coût · {info.cost}</div>
          <p>{info.text}</p>
          {#each notice.entry.resolution?.notes ?? [] as note, i (i)}
            {#if note.text !== info.name}
              <div class="impact">
                <b
                  style:color={colors[screen.view.players[note.seat].color]
                    .tone}>{screen.names[note.seat]}</b
                >
                {note.text}
              </div>
            {/if}
          {/each}
        </div>
      {:else}
        {#if score?.blocked}<p class="blocked">
            Inquisition · effets et Aumônes bloqués
          </p>{/if}
        <ResultCards {screen} {theme} place={notice.place} />
      {/if}
    </div>
    <footer>
      <button class="primary full" onclick={next}>Continuer</button>
    </footer>
  </section>
</main>

<style>
  main {
    height: 100dvh;
    display: grid;
    place-items: center;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    padding: max(12px, env(safe-area-inset-top)) 12px
      max(12px, env(safe-area-inset-bottom));
    background: radial-gradient(
      ellipse at top,
      color-mix(in srgb, var(--accent) 12%, transparent),
      transparent 80%
    );
  }
  section {
    display: grid;
    grid-template: minmax(0, 1fr) auto/minmax(0, 1fr);
    max-height: 100%;
    width: min(100%, 850px);
    border: 1px solid var(--border);
    border-radius: 16px;
    background: var(--base);
    box-shadow: 0 20px 70px #0005;
    overflow: hidden;
    overflow-wrap: anywhere;
    animation: arrive 0.16s ease-out;
  }
  .power section {
    width: min(100%, 490px);
    background: var(--surface);
  }
  header {
    position: relative;
    isolation: isolate;
    text-align: center;
    padding: 20px 12px;
    color: #fff4df;
    background: #151721;
  }
  .image,
  header:after {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    z-index: -1;
  }
  header:after {
    content: '';
    background: linear-gradient(180deg, #0d0e16a6, #0b0d17dc);
  }
  .eyebrow,
  .winner {
    color: #ffe09f;
  }
  h1 {
    font-size: clamp(1.35rem, 4vw, 1.9rem);
    color: inherit;
    margin: 5px 0;
    outline: none;
  }
  .winner :global(svg) {
    vertical-align: middle;
  }
  .winner b {
    color: white;
  }
  .blocked {
    text-align: center;
    color: var(--gold);
    padding: 10px 8px 0;
  }
  .line {
    gap: 10px;
  }
  .price {
    color: var(--gold);
  }
  .avatar {
    border: 2px solid var(--tone);
    flex-shrink: 0;
  }
  .winner span {
    margin-inline: 5px;
  }
  .winner :global(svg) {
    margin-right: 5px;
  }
  footer {
    padding: 10px 14px 14px;
    border-top: 1px solid var(--line);
  }
  footer button {
    max-width: 480px;
    margin: auto;
  }
  .explanation {
    padding: 20px;
    line-height: 1.45;
  }
  .explanation h2 {
    font-size: 1.38rem;
    color: var(--text);
    margin-top: 3px;
  }
  .explanation .avatar {
    width: 64px;
    height: 64px;
  }
  .price {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.94rem;
  }
  .impact {
    border-top: 1px solid var(--line);
    padding-top: 8px;
  }
  @media (max-width: 740px) {
    main {
      padding-inline: 7px;
    }
    header {
      padding: 12px;
    }
  }
</style>
