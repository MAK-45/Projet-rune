<script lang="ts">
  import PlayedCard from './PlayedCard.svelte';
  import CostBenefit from './CostBenefit.svelte';
  import { tick } from 'svelte';
  import Crown from '@lucide/svelte/icons/crown';

  import type { Screen } from './controller';
  import { roundDecisions, verdict, type Report } from './resolution';
  import RoundAction from './RoundAction.svelte';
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
      (notice.kind !== 'result' ? notice.entry.resolution?.at : undefined),
  );
  let score = $derived(place?.score);
  let turn = $derived(
    notice.kind !== 'result' ? notice.entry.turn : notice.place.turn,
  );
  function focusHeading(node: HTMLElement) {
    void tick().then(() => node.focus({ preventScroll: true }));
  }
</script>

<main class={{ power: notice.kind !== 'result' }}>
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
            Tour {turn} · {place
              ? 'Lieu résolu'
              : notice.kind === 'card'
                ? 'Carte jouée'
                : 'Pouvoir divin'}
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
      {#if notice.kind !== 'result'}
        {@const actor = screen.view.players[notice.seat]}
        {@const info =
          notice.kind === 'ability' ? abilities[notice.id] : undefined}
        {@const notes = notice.entry.resolution?.notes ?? []}
        <div class="explanation stack" style:--tone={colors[actor.color].tone}>
          <div class="line">
            <img class="avatar" alt="" src={portrait(actor.rune, theme)} />
            <div>
              <b style:color="var(--tone)"
                >{screen.names[notice.seat]} · {deities[actor.rune]}</b
              >
              {#if info}<h2>{info.name}</h2>{/if}
            </div>
          </div>
          {#if notice.kind === 'ability' && info}
            {#if notice.id === 'MARS2'}
              <div class="payment">
                <strong>Coût du rituel</strong>{info.cost}. Le Patriarche peut
                remplir ce rôle.
              </div>
              <div class="payment">
                <strong>Prêtres à rendre</strong>Rendre à la réserve 3 autres
                Prêtres ordinaires disponibles, ou tous ceux qui restent s’il y
                en a moins de 3. Le Patriarche est exclu.
              </div>
              <div class="payment benefit">
                <strong>Bénéfice</strong>Prendre un Prêtre de force 5 dans la
                réserve et le poser ici.
              </div>
            {:else}
              <CostBenefit
                id={notice.id}
                impact={{
                  seat: notice.seat,
                  changes: notice.entry.resolution?.changes ?? [],
                }}
              />
              <p>{info.text}</p>
            {/if}
          {/if}
          {#each notes as note, i (i)}
            {#if note.play}
              <PlayedCard
                play={note.play}
                seat={note.seat}
                changes={notice.kind === 'card' &&
                notice.entry.resolution?.playedCard
                  ? notice.entry.resolution.changes
                  : undefined}
              />
            {/if}
          {/each}
          {#if info}
            <details>
              <summary>Prêtre, jeton ou Patriarche ?</summary>
              <p>
                Un Prêtre ordinaire est un jeton numéroté de 1 à 5. Le
                Patriarche porte une couronne. Un Prêtre disponible est chez son
                propriétaire, libre d’agir.
              </p>
              <p>
                Un rituel immobilise le Prêtre jusqu’à la fin du tour. Un
                sacrifice le rend à la réserve générale.
              </p>
              <p>
                Pour défausser une carte, le joueur peut choisir dans sa main,
                ses Privilèges ou sa Suprématie.
              </p>
            </details>
          {/if}
          {#each notes as note, i (i)}
            {#if !note.play && note.text !== info?.name}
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
        {#if notice.place.entries.some((e) => e.resolution?.score && e.resolution.finished)}
          <div class="immediate">
            {#each roundDecisions(notice.place, screen.names.length) as [seat, decision] (seat)}
              {#if decision?.card || decision?.power}
                <RoundAction {screen} {theme} {seat} {decision} />
              {/if}
            {/each}
          </div>
        {/if}
        <ResultCards {screen} {theme} place={notice.place} />
      {/if}
    </div>
    <footer>
      <button class="primary full" onclick={next}>Continuer</button>
    </footer>
  </section>
</main>

<style>
  .immediate {
    padding-inline: 12px;
  }
  .payment {
    background: #452930;
    padding: 11px;
    border-radius: 9px;
  }
  .payment strong {
    color: #ffb1b8;
    display: block;
    margin-bottom: 4px;
  }
  .benefit {
    background: #163b31;
  }
  .benefit strong {
    color: #94e6be;
  }
  summary {
    cursor: pointer;
    color: var(--gold);
    padding: 8px 0;
  }
  details p {
    margin-bottom: 8px;
  }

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
    width: 54px;
    height: 54px;
  }

  .impact {
    border-top: 1px solid var(--line);
    padding-top: 8px;
  }
  @media (max-width: 740px) {
    .explanation {
      padding: 14px;
      gap: 10px;
      font-size: 0.94rem;
    }
    main {
      padding-inline: 7px;
    }
    header {
      padding: 12px;
    }
  }
</style>
