<script lang="ts">
  import { colors } from './setup';
  import Forces from './Forces.svelte';
  import type { Screen } from './controller';
  import { priority, type Tile } from './board';
  import { effects } from './descriptions';
  import { placeArt, where } from './library';
  import { vignette } from './layouts/atlas';
  import { recaps, roundSteps } from './resolution';
  import PlaceRecap from './PlaceRecap.svelte';
  let { screen, tile }: { screen: Screen; tile: Tile } = $props();
  let v = $derived(screen.view);
  let places = $derived(recaps(screen.log, v.turn));
  let active = $derived(places.find((p) => p.at === tile.at));
  let steps = $derived(roundSteps(active));
</script>

<section aria-label="Lieu actif">
  <figure>
    {#if screen.theme.layout === 'list'}
      <div class="engraving" style={vignette(tile.at)}></div>
    {:else}
      <img src={placeArt(tile.at, screen.theme)} alt="" />
    {/if}
    <figcaption>
      <span class="number">{tile.at}</span>
      <h1>{where(tile.at)}</h1>
    </figcaption>
  </figure>
  <div class="situation">
    <p>{effects['L' + tile.at]}</p>
    <div class="divider eyebrow">
      Influence{active?.score ? ' au décompte' : ''}
    </div>
    {#if !active?.score}
      <div class="forces">
        {#each tile.people as p (p.seat)}
          <span
            ><b style:color={p.tone}>{p.symbol} {p.name}</b>
            <Forces {p} total />
            <small
              >({v.players[p.seat].power} PD){p.seat === v.celebrating
                ? ' · Célèbre'
                : ''}</small
            ></span
          >
        {:else}<small>Aucun occupant</small>{/each}
      </div>
      <small>{priority(v, screen.names)}</small>
    {/if}
    {#if active?.score}
      <PlaceRecap {screen} place={active} live />
    {:else if steps.length}
      <div class="divider eyebrow">
        {v.window === 'round' ? 'Avant vous' : 'Ronde en cours'}
      </div>
      <ol aria-label="Décisions déjà prises sur ce lieu">
        {#each steps as { revision, pass, notes, lines } (revision)}
          {#if pass != null}
            <li>
              <b style:color={colors[v.players[pass].color].tone}
                >{screen.names[pass]}</b
              > passe
            </li>
          {:else if notes.length}
            <li>
              {#each notes as note, i (i)}
                <div>
                  {#if notes[i - 1]?.seat !== note.seat}
                    <b style:color={colors[v.players[note.seat].color].tone}
                      >{screen.names[note.seat]}</b
                    > ·
                  {/if}
                  {note.text}
                </div>
              {/each}
              {#if lines.length}
                <details>
                  <summary>Voir l’effet</summary>
                  {#each lines as text, i (i)}<p>
                      {text}
                    </p>{/each}
                </details>
              {/if}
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
    flex: none;
    border: 1px solid var(--border);
    border-radius: 13px;
    overflow: hidden;
    background: var(--surface);
  }
  figure {
    position: relative;
    margin: 0;
  }
  img,
  .engraving {
    display: block;
    width: 100%;
    height: clamp(110px, 22dvh, 235px);
    object-fit: cover;
  }
  figcaption {
    position: absolute;
    inset: auto 0 0;
    padding: 40px 16px 13px;
    display: flex;
    align-items: center;
    gap: 10px;
    color: #fff6e3;
    background: linear-gradient(transparent, #090a12ee);
  }
  .number {
    display: grid;
    place-items: center;
    border-radius: 50%;
    border: 1px solid #e4bf79;
    min-width: 36px;
    height: 36px;
    font: 1.28rem var(--title);
    color: #ffe2a5;
    background: #0e1016c9;
  }
  h1 {
    font-size: clamp(1.4rem, 3vw, 1.9rem);
  }
  .situation {
    padding: 13px 15px;
    overflow-wrap: anywhere;
  }
  .divider {
    margin-top: 11px;
  }
  .forces {
    display: flex;
    gap: 4px 15px;
    flex-wrap: wrap;
    margin: 7px 0;
  }
  ol {
    margin: 8px 0 0;
    padding-left: 1.35rem;
    font-size: 0.93rem;
    line-height: 1.4;
  }
  li {
    padding: 5px 0 5px 2px;
  }
  li + li {
    border-top: 1px solid var(--line);
  }
  li::marker,
  summary {
    color: var(--gold);
  }
  summary {
    cursor: pointer;
    font-size: 0.88rem;
    padding: 5px 0;
  }
  details p {
    color: var(--muted);
  }
  @media (max-width: 760px) {
    img,
    .engraving {
      height: clamp(92px, 15dvh, 150px);
    }
    .situation {
      padding: 10px 12px;
    }
  }
</style>
