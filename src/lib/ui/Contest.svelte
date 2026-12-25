<script lang="ts">
  import PlayedCard from './PlayedCard.svelte';
  import CostBenefit from './CostBenefit.svelte';
  import { colors } from './setup';
  import Forces from './Forces.svelte';
  import type { Screen } from './controller';
  import { priority, type Tile } from './board';
  import { effects } from './descriptions';
  import { cardInfo, placeArt, portrait, where } from './library';
  import Emblem from './Emblem.svelte';
  import { deities } from './deities';
  import { recaps, roundSteps } from './resolution';
  import PlaceRecap from './PlaceRecap.svelte';
  let {
    screen,
    tile,
    inspect,
  }: { screen: Screen; tile: Tile; inspect: () => void } = $props();
  let v = $derived(screen.view);
  let places = $derived(recaps(screen.log, v.turn));
  let active = $derived(places.find((p) => p.at === tile.at));
  let steps = $derived(active?.score ? [] : roundSteps(active));
</script>

<section aria-label="Lieu actif">
  <div
    class="hero"
    style:--picture={'url(' + placeArt(tile.at, screen.theme) + ')'}
  >
    <div class="line">
      <span class="number">{tile.at}</span>
      <h1 class="fill">{where(tile.at)}</h1>
      <button
        class="flag"
        aria-label={'Consulter le lieu actif · ' + where(tile.at)}
        onclick={inspect}><span>En cours ⓘ</span></button
      >
    </div>
    <p>{effects['L' + tile.at]}</p>
  </div>
  <div class="situation">
    <div class="line between eyebrow">
      <span>Présents</span> <span>Influence</span>
    </div>
    {#each tile.people as p (p.seat)}
      <div class="line player" style:--tone={p.tone}>
        <Emblem rune={p.rune} />
        <div class="fill">
          <b>{p.name}</b>
          <small
            >{deities[p.rune]} · {v.players[p.seat].power} PD{p.seat ===
            v.celebrating
              ? ' · Célèbre'
              : ''}</small
          >
        </div>
        <div class="pieces"><Forces {p} discs /></div>
        <span class="muted">=</span><strong>{p.influence}</strong>
      </div>
    {:else}<small>Aucun occupant</small>{/each}
    {#if !active?.score}<small class="priority"
        >{priority(v, screen.names)}</small
      >{/if}
    {#if active?.score}
      <PlaceRecap {screen} place={active} live />
    {:else if steps.length}
      <div class="divider eyebrow">
        {v.window === 'round' ? 'Avant vous' : 'Ronde en cours'}
      </div>
      <ol aria-label="Décisions déjà prises sur ce lieu">
        {#each steps as { revision, pass, forcedPass, notes, lines, card, power, changes } (revision)}
          {#if pass != null}
            <li>
              <b style:color={colors[v.players[pass].color].tone}
                >{screen.names[pass]}</b
              >
              {forcedPass ? '· Pas de décision' : 'passe'}
              {#if !tile.people.some((p) => p.seat === pass)}<small>
                  · Absent du lieu</small
                >{/if}
            </li>
          {:else if notes.length}
            {@const played = card ? cardInfo(card) : undefined}
            {@const seat = notes[0].seat}
            {@const actor = v.players[seat]}
            {@const id = card ?? power}
            <li class={{ action: !!id }}>
              {#snippet summary()}
                {#if id}
                  <span class="line">
                    <img
                      class={{ god: !!power }}
                      alt=""
                      src={played?.art ?? portrait(actor.rune, screen.theme)}
                    />
                    <span class="fill">
                      <small data-kind={played?.kind}
                        ><b style:color={colors[actor.color].tone}
                          >{screen.names[seat]}</b
                        >
                        · {played
                          ? 'Carte ' + played.kind
                          : deities[actor.rune] + ' · Pouvoir divin'}</small
                      >
                      <span class="title">{played?.title ?? notes[0].text}</span
                      >
                    </span>
                    {#if lines.length}<span aria-hidden="true">⌄</span>{/if}
                  </span>
                  <CostBenefit
                    {id}
                    impact={{ seat, changes, variant: notes[0].play?.variant }}
                  />
                {:else}
                  <b style:color={colors[actor.color].tone}
                    >{screen.names[seat]}</b
                  >
                  · {notes[0].text}
                {/if}
              {/snippet}
              {#if lines.length}
                <details>
                  <summary>{@render summary()}</summary>
                  {#each lines as text, i (i)}<p>{text}</p>{/each}
                </details>
              {:else}{@render summary()}{/if}
              {#each notes.slice(1) as note, i (i)}
                {#if note.play}
                  <PlayedCard play={note.play} seat={note.seat} />
                {:else if !id || note.kind !== 'resource' || note.seat !== seat}
                  <div>
                    {#if notes[i].seat !== note.seat}
                      <b style:color={colors[v.players[note.seat].color].tone}
                        >{screen.names[note.seat]}</b
                      > ·
                    {/if}
                    {note.text}
                  </div>
                {/if}
              {/each}
            </li>
          {:else if lines.length}
            <li>{lines[0]}</li>
          {/if}
        {/each}
      </ol>
    {/if}
  </div>
</section>

<style>
  section {
    overflow-wrap: anywhere;
  }
  .hero {
    background:
      linear-gradient(90deg, #0b0c14b8, transparent 72%),
      linear-gradient(0deg, #15161cf5, transparent 80%),
      var(--picture) center 40% / cover;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 10px 12px 9px;
    min-height: clamp(80px, 11dvh, 125px);
    gap: 10px;
    color: #fff8e9;
    text-shadow: 0 1px 5px #000;
  }
  section .hero h1 {
    font: bold 1.6rem var(--title);
  }
  .hero p {
    font-size: 0.9rem;
  }
  .number,
  .flag {
    background: var(--target);
    color: var(--ink);
    font-weight: bold;
    text-shadow: none;
  }
  .number {
    display: grid;
    place-items: center;
    border-radius: 50%;
    width: 28px;
    height: 28px;
  }
  .flag {
    margin-block: -9px;
    border-radius: 6px;
    padding: 0 8px;
    font-size: 0.78rem;
    background: none;
    color: var(--target);
  }
  .flag span {
    border-radius: 5px;
    background: var(--target);
    color: var(--ink);
    padding: 5px 7px;
  }
  .situation {
    padding: 9px 12px 6px;
  }
  .eyebrow {
    font-size: 0.7rem;
    letter-spacing: 0.11em;
  }
  .player {
    min-height: 49px;
    padding-block: 3px;
    color: var(--tone);
    --disc: 38px;
  }
  .player + .player {
    border-top: 1px solid var(--line);
  }
  .player small,
  .priority {
    display: block;
    font-size: 0.8rem;
  }
  .player strong {
    min-width: 24px;
    text-align: center;
    font: bold 1.45rem var(--title);
  }
  .pieces {
    max-width: 49%;
    color: var(--text);
    text-align: right;
  }
  .priority {
    margin-top: 3px;
  }
  .divider {
    margin-top: 8px;
  }
  ol {
    font-size: 0.9rem;
    margin: 4px 0 0;
    padding-left: 1.3rem;
  }
  li {
    padding-block: 3px;
  }
  li::marker,
  summary {
    color: var(--gold);
  }
  details summary {
    color: var(--text);
    padding: 3px 0;
  }
  li.action,
  li.action:has(details) {
    list-style: none;
    margin: 6px 0 6px -1.3rem;
    padding: 8px;
    border: 1px solid #494752;
    border-radius: 12px;
    background: #24242e;
  }
  .action summary {
    display: block;
    cursor: pointer;
    padding: 0;
  }
  .action summary::-webkit-details-marker {
    display: none;
  }
  .action .line {
    margin-bottom: 8px;
  }
  .action img {
    object-fit: cover;
    width: 44px;
    height: 44px;
    border-radius: 8px;
  }
  .action img.god {
    border-radius: 50%;
  }
  .title {
    display: block;
    font: bold 1.08rem var(--title);
    margin-top: 3px;
  }
  .action small {
    color: var(--target);
    font: bold 0.68rem var(--body);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .action small[data-kind='Miracle'] {
    color: #93e5e5;
  }
  .action small[data-kind='Intrigue'] {
    color: #dfbaff;
  }
  li:has(details) {
    padding-block: 0;
  }
  details p {
    color: var(--muted);
  }
  @media (max-width: 375px) {
    .situation {
      padding-inline: 9px;
    }
    .player {
      --emblem: 31px;
      --disc: 31px;
      gap: 4px;
    }
    .player small {
      font-size: 0.75rem;
    }
  }
</style>
