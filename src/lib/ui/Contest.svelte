<script lang="ts">
  import { colors } from './setup';
  import Forces from './Forces.svelte';
  import type { Screen } from './controller';
  import { priority, type Tile } from './board';
  import { effects } from './descriptions';
  import { cardInfo, placeArt, where } from './library';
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
  let steps = $derived(roundSteps(active));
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
        {#each steps as { revision, pass, notes, lines, card, power } (revision)}
          {#if pass != null}
            <li>
              <b style:color={colors[v.players[pass].color].tone}
                >{screen.names[pass]}</b
              >
              passe
              {#if !tile.people.some((p) => p.seat === pass)}<small>
                  · Absent du lieu</small
                >{/if}
            </li>
          {:else if notes.length}
            {@const played = card ? cardInfo(card) : undefined}
            <li>
              {#snippet summary()}
                <b style:color={colors[v.players[notes[0].seat].color].tone}
                  >{screen.names[notes[0].seat]}</b
                >
                · {played?.title ?? notes[0].text}
                {#if played || power}<small data-kind={played?.kind}
                    >{played?.kind ?? 'Pouvoir divin'}</small
                  >{/if}
              {/snippet}
              {#if lines.length}
                <details>
                  <summary>{@render summary()}</summary>
                  {#each lines as text, i (i)}<p>{text}</p>{/each}
                </details>
              {:else}{@render summary()}{/if}
              {#each notes.slice(1) as note, i (i)}
                <div>
                  {#if notes[i].seat !== note.seat}
                    <b style:color={colors[v.players[note.seat].color].tone}
                      >{screen.names[note.seat]}</b
                    > ·
                  {/if}
                  {note.text}
                </div>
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
  summary small {
    color: var(--target);
    margin-left: 5px;
  }
  summary small[data-kind='Miracle'] {
    color: #93e5e5;
  }
  summary small[data-kind='Intrigue'] {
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
