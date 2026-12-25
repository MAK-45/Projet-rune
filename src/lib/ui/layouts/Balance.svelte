<script lang="ts">
  import type { Snippet } from 'svelte';
  import { bonuses } from './bonuses';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import Arrow from '@lucide/svelte/icons/arrow-right';
  import Book from '@lucide/svelte/icons/book-open';
  import Cards from '@lucide/svelte/icons/gallery-vertical-end';
  import Coins from '@lucide/svelte/icons/coins';
  import Crown from '@lucide/svelte/icons/crown';
  import History from '@lucide/svelte/icons/history';
  import Landmark from '@lucide/svelte/icons/landmark';
  import Menu from '@lucide/svelte/icons/menu';
  import User from '@lucide/svelte/icons/user-round';
  import Users from '@lucide/svelte/icons/users-round';
  import type { Screen } from '../controller';
  import type { Action } from '../../engine';
  import type { Place } from '../../engine/types';
  import { countAltars, placementWarning, type Tile } from '../board';
  import { effects } from '../descriptions';
  import { phase } from '../decisions';
  import { data, placeArt, where } from '../library';
  import { deities } from '../deities';
  import { forecasts, numberLabel } from './balance';
  import BalanceTiles from './BalanceTiles.svelte';
  import Sheet from '../Sheet.svelte';

  let {
    screen,
    tiles,
    selected,
    choose,
    inspect,
    piece = $bindable(),
    person,
    open,
    dock,
    ask,
    submit,
  }: {
    screen: Screen;
    tiles: Tile[];
    selected?: Place;
    piece?: string;
    choose: (at: Place) => void;
    inspect: (at: Place) => void;
    person: (seat: number) => void;
    open: (
      name: 'menu' | 'log' | 'all' | 'overview' | 'rules' | 'hand',
    ) => void;
    dock: Snippet;
    ask: (action: Action) => void;
    submit: (action: Action) => void;
  } = $props();

  let v = $derived(screen.view);
  let actor = $derived(v.actor!);
  let self = $derived(v.players[actor]);
  let placing = $derived(v.window === 'intention');
  let prayer = $derived(v.options.find((a) => a.decision.kind === 'pray'));
  let guide = $state(false);
  let filter = $state(0);
  const tabs = ['Tous', 'Accessibles', 'En tête'];
  let model = $derived(forecasts(v, tiles, piece));
  let active = $derived(model.groups[filter].length ? filter : 0);
  let rows = $derived(model.groups[active]);
  let row = $derived(rows.find((r) => r.tile.at === selected) ?? rows[0]);
  let at = $derived(row.tile.at);
  let impact = $derived(row.impact);
  let estimates = $derived(new Map(rows.map((r) => [r.tile.at, r.impact])));
  let opponent = $derived(
    Math.max(
      0,
      ...row.tile.people
        .filter((p) => p.seat !== actor)
        .map((p) => p.influence),
    ),
  );
  let stats = $derived([
    { icon: User, label: 'Fidèles', value: self.followers },
    { icon: Coins, label: 'Pièces', value: self.coins },
    { icon: Landmark, label: 'Autels', value: countAltars(v, actor) },
    { icon: Users, label: 'Foules', value: self.crowds },
  ]);
  function preach() {
    if (!row.action || !impact) return;
    if (impact.paid) {
      choose(at);
      ask(row.action);
    } else submit(row.action);
  }
</script>

<main>
  <header class="line">
    <button
      class="brand"
      aria-label="Menu de la partie"
      onclick={() => open('menu')}
    >
      <svg viewBox="0 0 40 40" width="38" height="36" aria-hidden="true"
        ><path
          d="M1 35 20 2l19 33H29L20 19 11 35ZM15 35l5-9 5 9Z"
          fill="var(--lime)"
        /></svg
      >CULTE
    </button>
    <div class="phases line fill" aria-live="polite">
      <b>Tour {v.turn}</b><strong>{placing ? 'Intention' : phase(v)}</strong><i
      ></i><span>Résolution</span>
    </div>
    <button aria-label="Règles du jeu" onclick={() => open('rules')}
      ><Book size={18} /><span>Guide</span></button
    >
    <button aria-label="Journal public" onclick={() => open('log')}
      ><History size={18} /><span>Journal</span></button
    >
    <button aria-label="Menu" onclick={() => open('menu')}
      ><Menu size={21} /></button
    >
  </header>
  {#if screen.warning}<p class="warning">{screen.warning}</p>{/if}
  <div class="workspace">
    <section>
      <div class="head line between">
        <h1>Rapport de force</h1>
        {#if placing}
          <div class="tabs line" role="group" aria-label="Filtrer les lieux">
            {#each tabs as tab, i (tab)}
              <button
                aria-pressed={active === i}
                disabled={!model.groups[i].length}
                onclick={() => (filter = i)}
                >{tab} · {model.groups[i].length}</button
              >
            {/each}
          </div>
        {/if}
      </div>
      <div class="legend line">
        <span><i></i>Influence actuelle</span>
        {#if model.selected}<span><i class="stripe"></i>Apport du Prêtre</span
          >{/if}
        <button class="aqua" onclick={() => open('overview')}
          >Vue d’ensemble <ArrowUpRight size={15} /></button
        >
      </div>
      <BalanceTiles
        {screen}
        {person}
        tiles={rows.map((r) => r.tile)}
        selected={placing ? at : selected}
        {choose}
        forecasts={placing ? estimates : undefined}
      />
      <div class="foot line between">
        <span
          >{placing
            ? 'Projection avant la réponse des autres cultes.'
            : 'Touchez un lieu pour le consulter.'}</span
        >
        <button class="aqua" onclick={() => (guide = true)}
          >Comment lire le tableau ?</button
        >
      </div>
    </section>
    {#if placing}
      <div class="resources">
        <button class="mobile" onclick={() => open('all')}
          >{deities[self.rune]} <ArrowUpRight size={15} /></button
        >
        {#each stats as { icon: Icon, label, value } (label)}
          <button
            aria-label={label + ' · ' + value}
            onclick={() => person(actor)}
            ><b><Icon size={18} /> {value}</b><span>{label}</span></button
          >
        {/each}
        <button
          class="mobile"
          aria-label={'Ma main · ' + v.hand.length}
          onclick={() => open('hand')}
          ><Cards size={17} />{v.hand.length}</button
        >
      </div>
    {/if}
    <aside>
      {#if placing}
        <div class="inspector">
          <div
            class="picture"
            style:--picture={'url(' + placeArt(at, screen.theme) + ')'}
          >
            <span class="cap">Lieu {numberLabel(at)} / 13</span>
            <h2 class={{ long: where(at).length > 12 }}>{where(at)}</h2>
          </div>
          <div class="inside">
            <p>{effects['L' + at]}</p>
            <div class="meta">
              {row.tile.placement?.minimum
                ? 'Accès · ' + row.tile.placement.minimum + ' Fidèles'
                : 'Accès libre'} &nbsp; / &nbsp; Aumône · {data.places[at].alms} pièce{data
                .places[at].alms > 1
                ? 's'
                : ''}
            </div>
            <div class="line between">
              <b class="cap">Votre Prêtre · {deities[self.rune]}</b>
              <button class="aqua" onclick={() => inspect(at)}
                ><span class="desktop">Détails</span><span class="mobile"
                  >{where(at)}</span
                >
                <ArrowUpRight size={15} /></button
              >
              <b class="mobile verdict"
                >{impact ? bonuses[at][1] : placementWarning(row.tile)}</b
              >
            </div>
            <div class="selection">
              <div class="tokens line">
                {#each model.priests as priest (priest.piece)}
                  <button
                    aria-label={'Choisir ' +
                      (priest.chief ? 'le Patriarche' : 'le Prêtre') +
                      ' · ' +
                      priest.impact.force}
                    aria-pressed={model.selected?.piece === priest.piece}
                    onclick={() => (piece = priest.piece)}
                  >
                    {#if priest.chief}<Crown size={18} />{:else}<User
                        size={17}
                      />{/if}{priest.impact.force}
                  </button>
                {:else}<small>Aucun Prêtre disponible</small>{/each}
              </div>
              <div class="forecast" aria-live="polite">
                {#if impact}
                  <div class="line between">
                    <b>Influence {impact.from} → {impact.to}</b><b
                      class="verdict">{impact.lead ? 'En tête' : 'Devancé'}</b
                    >
                  </div>
                  <small
                    >{impact.tied
                      ? 'Égalité départagée. '
                      : opponent
                        ? 'Meilleure influence adverse · ' + opponent + '. '
                        : 'Aucun adversaire ici. '}{impact.paid
                      ? 'Après paiement · ' +
                        impact.followers +
                        ' Fidèle' +
                        (impact.followers > 1 ? 's' : '')
                      : 'Pose gratuite'}{impact.tithe
                      ? ' · Dîme de ' + impact.tithe + ' pièce(s)'
                      : ''}</small
                  >
                {:else}<small>{placementWarning(row.tile)}</small>{/if}
              </div>
              <div class="actions line">
                <button
                  class="secondary"
                  disabled={!prayer}
                  onclick={() => prayer && ask(prayer)}>Prier</button
                >
                <button class="primary fill" disabled={!impact} onclick={preach}
                  >Prêcher{impact?.paid ? ' · −1' : ''}<Arrow
                    size={18}
                  /></button
                >
              </div>
            </div>
            {#if impact?.tithe}<small class="mobile"
                >Dîme de {impact.tithe} pièce(s)</small
              >{/if}
          </div>
        </div>
        <div class="shortcuts line between">
          <button onclick={() => open('hand')}
            ><Cards size={18} />Ma main ({v.hand.length})</button
          >
          <button onclick={() => open('all')}
            ><Crown size={18} />Tous les joueurs</button
          >
        </div>
      {:else}
        {@render dock()}
      {/if}
    </aside>
  </div>
</main>
{#if guide}
  <Sheet title="Lire le tableau" close={() => (guide = false)}>
    <div class="stack">
      <p>
        Chaque colonne montre l’influence d’un culte. Touchez son nom pour
        consulter sa fiche.
      </p>
      <p>
        Les barres pleines indiquent les forces sur place. Les hachures montrent
        l’apport du Prêtre choisi. Le chiffre inclut cet apport.
      </p>
      <p>
        « En tête » tient compte du départage avant la réponse des adversaires.
        Un cadenas indique une pose indisponible.
      </p>
      <button class="primary" onclick={() => (guide = false)}
        >Retour au tableau</button
      >
    </div>
  </Sheet>
{/if}

<style>
  main {
    font-size: 14px;
  }
  header {
    background: #111617;
    color: white;
    min-height: 65px;
    padding: env(safe-area-inset-top) 3vw 0;
    gap: 20px;
  }
  .brand {
    font: bold italic 31px Arial;
    letter-spacing: -2px;
  }
  .phases {
    font-size: 13px;
    font-weight: bold;
    gap: 17px;
    margin-left: 12px;
  }
  .phases b {
    padding-left: 24px;
    border-left: 1px solid #ffffff50;
  }
  .phases strong {
    color: var(--lime);
  }
  .phases span {
    color: #b4bdc1;
  }
  .phases i {
    width: 28px;
    height: 1px;
    background: #767c7f;
  }
  header button {
    min-width: 32px;
  }
  header button:hover {
    color: var(--lime);
  }
  .workspace {
    width: min(94%, 1640px);
    margin: auto;
    display: grid;
    grid-template-columns: minmax(0, 1fr) clamp(315px, 26vw, 406px);
    gap: 0 2.5vw;
    padding: clamp(16px, 3vh, 38px) 0;
  }
  section {
    grid-row: 1/4;
    min-width: 0;
  }
  h1 {
    font-size: clamp(27px, 2.4vw, 40px);
    letter-spacing: -0.055em;
  }
  .tabs {
    gap: 2px;
    background: var(--track);
    border-radius: 7px;
    padding: 4px;
  }
  .tabs button {
    padding: 6px 10px;
    min-height: 32px;
    border-radius: 5px;
    font-weight: bold;
    font-size: 13px;
    color: var(--muted);
  }
  .tabs button[aria-pressed='true'] {
    background: var(--surface);
    color: var(--text);
    box-shadow: 0 1px 3px #1517191f;
  }
  .legend,
  .foot {
    font-size: 13px;
    color: var(--muted);
    gap: 18px;
  }
  .legend {
    margin: 6px 0 10px;
  }
  .legend span {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .legend i {
    width: 20px;
    height: 10px;
    background: var(--accent);
    border-radius: 1px;
  }
  .legend button {
    margin-left: auto;
  }
  .aqua {
    color: var(--accent);
    font-weight: bold;
    font-size: 13px;
    min-height: 36px;
  }
  .aqua:hover,
  .shortcuts button:hover {
    text-decoration: underline;
  }
  aside {
    grid-area: 1/2;
    min-width: 0;
  }
  .inspector {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 13px;
    overflow: hidden;
  }
  .picture {
    isolation: isolate;
    position: relative;
    background: #203ae6;
    color: white;
    height: clamp(130px, 19vh, 230px);
    padding: 17px 19px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .picture::before,
  .picture::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
  }
  .picture::before {
    background: var(--picture) center 46% / cover;
    filter: grayscale(1) contrast(1.3);
    mix-blend-mode: screen;
  }
  .picture::after {
    background: linear-gradient(180deg, #0d21a457, transparent 30%, #061690dd);
  }
  .cap {
    font:
      700 11px/1.2 'Courier New',
      monospace;
    text-transform: uppercase;
    letter-spacing: 0.075em;
    color: var(--muted);
  }
  .picture .cap {
    background: var(--lime);
    color: #15221a;
    padding: 6px 9px;
    width: fit-content;
    border-radius: 3px;
  }
  h2 {
    font-size: clamp(28px, 2.6vw, 42px);
    letter-spacing: -0.045em;
    line-height: 1;
  }
  h2.long {
    font-size: 28px;
  }
  .inside {
    padding: 17px;
  }
  .inside p {
    font-size: 15px;
    min-height: 40px;
  }
  .meta {
    font-size: 13px;
    color: var(--muted);
    padding: 9px 0 16px;
    border-bottom: 1px solid var(--line);
    margin-bottom: 8px;
  }
  .tokens {
    flex-wrap: wrap;
    margin: 8px 0 18px;
  }
  .tokens button {
    background: var(--surface);
    flex: 1;
    font-size: 21px;
    border-radius: 7px;
    border: 1px solid var(--border);
    font-weight: bold;
    gap: 4px;
    min-height: 52px;
  }
  .tokens button[aria-pressed='true'] {
    background: var(--accent);
    color: var(--ink);
    border-color: var(--accent);
  }
  .verdict {
    color: var(--accent);
  }
  .forecast small {
    display: block;
    margin: 7px 0 14px;
    font-size: 13px;
  }
  .resources {
    display: flex;
    justify-content: space-between;
    grid-area: 2/2;
    align-self: start;
    margin: 14px 0;
  }
  .resources button {
    flex-direction: column;
    gap: 2px;
    align-items: start;
  }
  .resources span {
    font-size: 12px;
    color: var(--muted);
  }
  .resources b {
    font-size: 20px;
  }
  .shortcuts {
    border-top: 1px solid var(--line);
    font-weight: bold;
  }
  .mobile,
  .resources .mobile {
    display: none;
  }
  @media (min-width: 951px) {
    .workspace {
      grid-template-rows: auto auto 1fr;
    }
    aside:has(.inspector) {
      display: contents;
    }
    .inspector {
      grid-area: 1/2;
    }
    .shortcuts {
      grid-area: 3/2;
      align-self: start;
      margin-top: 0;
    }
  }
  @media (max-width: 1180px) {
    .workspace {
      width: 96%;
      column-gap: 1.7vw;
    }
    .head {
      flex-wrap: wrap;
    }
    .tabs button {
      padding: 5px 7px;
      font-size: 12px;
    }
  }
  @media (max-width: 950px) {
    .workspace {
      display: flex;
      flex-direction: column;
      width: 100%;
      padding: 0;
      min-height: calc(100dvh - 54px);
    }
    header {
      gap: 10px;
      min-height: 54px;
    }
    .brand {
      font-size: 24px;
    }
    .brand svg {
      width: 28px;
    }
    header button span,
    .picture,
    .inside p,
    .meta,
    .inside .cap,
    .desktop,
    .forecast,
    .shortcuts,
    .resources span {
      display: none;
    }
    section {
      padding: 14px 3vw 0;
      flex: 1;
    }
    .resources {
      order: -1;
      background: var(--track);
      width: 100%;
      padding: 0 3vw;
      margin: 0;
      font-size: 13px;
      font-weight: bold;
    }
    .resources button.mobile {
      flex-direction: row;
      gap: 3px;
    }
    .resources b {
      font-size: 14px;
    }
    .resources button {
      min-width: 36px;
      min-height: 44px;
      align-items: center;
    }
    .mobile,
    .resources .mobile {
      display: flex;
    }
    aside {
      position: sticky;
      bottom: 0;
      background: var(--surface);
      box-shadow: 0 -4px 18px #13171a17;
      z-index: 2;
      max-height: 50dvh;
      overflow: auto;
    }
    .inspector {
      border-radius: 0;
      border-width: 1px 0 0;
    }
    .inside {
      padding: 0 3vw calc(10px + env(safe-area-inset-bottom));
    }
    .selection {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .tokens {
      margin: 0;
      gap: 5px;
    }
    .tokens button {
      min-height: 44px;
      font-size: 17px;
      min-width: 34px;
    }
    .actions button {
      min-height: 44px;
      padding: 6px 10px;
    }
    .verdict {
      font-size: 12px;
      color: var(--muted);
      text-align: right;
    }
    .inside .aqua {
      text-align: left;
      gap: 3px;
      flex-shrink: 0;
      max-width: 50%;
    }
  }
  @media (max-width: 640px) {
    header {
      gap: 3px;
    }
    .brand {
      font-size: 21px;
      gap: 4px;
    }
    .phases {
      font-size: 12px;
      gap: 6px;
      margin-left: 6px;
    }
    .phases b {
      border: 0;
      padding: 0;
    }
    .phases span,
    .phases i,
    .foot span,
    .legend button,
    .tokens :global(.lucide-user-round),
    .actions :global(svg) {
      display: none;
    }
    .head {
      display: block;
    }
    .tabs {
      margin-top: 10px;
    }
    .tabs button {
      flex: 1;
      padding-inline: 0;
    }
    .legend {
      font-size: 12px;
      margin: 12px 0;
      gap: 12px;
    }
    .foot {
      justify-content: center;
    }
    .selection {
      gap: 6px;
    }
    .actions {
      gap: 4px;
    }
    .actions button {
      font-size: 13px;
      padding: 6px;
    }
    .tokens button {
      min-width: 28px;
    }
  }
  @media (max-width: 365px) {
    .brand svg {
      width: 22px;
    }
    .phases strong {
      font-size: 11px;
    }
    .selection {
      grid-template-columns: 1fr 1.15fr;
    }
    .tokens button {
      min-width: 24px;
    }
    .tokens :global(svg) {
      width: 12px;
    }
    .resources .mobile {
      gap: 2px;
    }
  }
</style>
