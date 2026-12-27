<script lang="ts">
  import { browser } from '$app/environment';
  import { onMount } from 'svelte';
  import { base } from '$app/paths';
  import { Connection, type Status } from './client';
  import type { Snapshot } from './protocol';
  import type { Screen } from '../ui/controller';
  import type { Action } from '../engine';
  import { getTable } from '../ui/context';
  import { themeFor, variables } from '../ui/themes/registry';
  import { board } from '../ui/board';
  import Board from '../ui/Board.svelte';
  import PlacementBoard from '../ui/PlacementBoard.svelte';
  import RoundScreen from '../ui/RoundScreen.svelte';
  import SessionEnd from '../ui/SessionEnd.svelte';
  import Market from '../ui/Market.svelte';
  import Sheet from '../ui/Sheet.svelte';
  import ThemePicker from '../ui/ThemePicker.svelte';
  import EventLog from '../ui/EventLog.svelte';
  import HandSheet from '../ui/HandSheet.svelte';
  import Lobby from './Lobby.svelte';
  import Users from '@lucide/svelte/icons/users';
  import Menu from '@lucide/svelte/icons/menu';
  let { local }: { local: () => void } = $props();
  const table = browser ? getTable() : null;
  const configured =
    import.meta.env.VITE_COLYSEUS_URL ||
    (import.meta.env.DEV ? 'ws://localhost:2567' : '');
  let endpoint = $state(configured);
  let name = $state(''),
    password = $state(''),
    code = $state('');
  let status = $state<Status>('idle'),
    error = $state(''),
    pending = $state(false);
  let snapshot = $state.raw<Snapshot>();
  let theme = $state.raw(themeFor());
  let panel = $state<
    'Session' | 'Apparence' | 'Journal' | 'Ma main' | 'Main masquée' | null
  >(null);
  const connection = new Connection((data) => {
    if (snapshot?.game?.id !== data.snapshot?.game?.id) panel = null;
    snapshot = data.snapshot;
    status = data.status;
    error = data.error ?? '';
    pending = !!data.pending;
  });
  let me = $derived(snapshot?.members[snapshot.me]);
  let absent = $derived(
    snapshot?.members
      .filter((m) => !m.connected)
      .map((m) => m.name)
      .join(', '),
  );
  let screen = $derived.by((): Screen | undefined => {
    if (!snapshot?.game) return;
    const { view, phase, log, visited } = snapshot.game;
    return {
      view,
      phase,
      log,
      visited,
      names: snapshot.members.map((m) => m.name),
      effectOffer:
        view.window === 'winner' || view.window === 'community'
          ? view.window
          : null,
      theme,
      choice: theme.id,
      bot: null,
      solo: false,
      covered: false,
      warning: '',
    };
  });
  function join(event: SubmitEvent) {
    event.preventDefault();
    const url = endpoint
      .trim()
      .replace(/\/$/, '')
      .replace(/^https:/, 'wss:');
    if (
      !/^wss:\/\/[a-z\d.-]+(:\d+)?$/i.test(url) &&
      !/^ws:\/\/(localhost|127\.0\.0\.1):\d+$/.test(url)
    ) {
      error = 'Indiquez l’adresse sécurisée du serveur Colyseus (wss://…).';
      return;
    }
    if (code.trim() && !/^[\w-]{1,32}$/.test(code.trim())) {
      error = 'Code de salon invalide.';
      return;
    }
    void connection.join(url, password, name, code.trim());
    password = '';
  }
  function leave() {
    if (
      snapshot?.game &&
      !snapshot.interrupted &&
      !screen?.view.outcome &&
      !window.confirm('Quitter interrompt la partie pour tous. Continuer ?')
    )
      return;
    connection.leave();
    panel = null;
    code = '';
  }
  function reset() {
    if (
      !snapshot?.interrupted &&
      !screen?.view.outcome &&
      !window.confirm('Terminer la partie en cours et retourner au salon ?')
    )
      return;
    connection.control({ kind: 'reset' });
    panel = null;
  }
  function changeTheme(id: string | null) {
    if (!table) return;
    theme = id ? table.setDeviceTheme(id) : table.deviceTheme();
    panel = null;
  }
  function submit(action: Action, piece?: string) {
    connection.submit(action, piece);
  }
  function cover() {
    panel = 'Main masquée';
  }
  onMount(() => {
    if (table) theme = table.deviceTheme();
    code = new URL(window.location.href).searchParams.get('salon') ?? '';
    connection.restore();
    return () => connection.leave();
  });
</script>

{#if error}<button
    class="warning full"
    aria-live="assertive"
    onclick={() => {
      error = '';
      connection.dismiss();
    }}>{error} · Fermer</button
  >{/if}
{#if status === 'reconnecting'}
  <main class="center wait">
    <h2>Reconnexion en cours…</h2>
    <p>Votre siège est réservé pendant 120 secondes.</p>
    <button class="secondary" onclick={leave}>Quitter</button>
  </main>
{:else if !snapshot || !me}
  <main
    class="entrance"
    style:--city={'url(' + base + '/obsidienne/city.webp)'}
  >
    <div class="gate">
      <h1>CULTE</h1>
      <div class="divider eyebrow">La Cité éternelle</div>
      <form class="stack" onsubmit={join}>
        <h2 class="line"><Users size={21} /> Partie en ligne</h2>
        <label
          >Pseudo<input
            autocomplete="nickname"
            placeholder="Facultatif"
            maxlength="16"
            bind:value={name}
          /></label
        >
        <label
          >Mot de passe<input
            type="password"
            autocomplete="current-password"
            required
            bind:value={password}
          /></label
        >
        {#if !configured}
          <label
            >Serveur Colyseus<input
              type="url"
              required
              placeholder="wss://…"
              bind:value={endpoint}
            /></label
          >
          <small
            >Le serveur n’est pas encore configuré. Utilisez l’adresse fournie
            par l’hôte.</small
          >
        {/if}
        <details open={!!code}>
          <summary>Code du salon (facultatif)</summary>
          <input
            aria-label="Code du salon"
            placeholder="Salon ouvert par défaut"
            maxlength="32"
            autocapitalize="off"
            bind:value={code}
          />
        </details>
        <button class="gilded" disabled={status === 'connecting'}
          >{status === 'connecting'
            ? 'Connexion…'
            : 'Entrer dans le salon'}</button
        >
      </form>
      <button class="full offline" onclick={local}
        >Jouer sur cet appareil · Règles</button
      >
    </div>
  </main>
{:else}
  <div
    class="skin game"
    data-layout={theme.layout}
    data-scheme={theme.scheme}
    style={variables(theme)}
  >
    {#if snapshot.failed || snapshot.interrupted || ((absent || snapshot.paused) && !screen?.view.outcome)}
      <main class="center wait stack">
        <h2>
          {snapshot.failed
            ? 'Sauvegarde impossible'
            : snapshot.interrupted
              ? 'Partie interrompue'
              : 'Partie en pause'}
        </h2>
        {#if snapshot.failed}<p>
            La dernière décision n’a pas été enregistrée.
          </p>
        {:else if snapshot.interrupted}<p>
            Aucun vainqueur. Un joueur a quitté la partie.
          </p>
        {:else if absent}<p>
            En attente de {absent}. Délai de reconnexion de 120 secondes.
          </p>
        {:else}<p>L’administrateur a suspendu la partie.</p>{/if}
        {#if me.admin}
          {#if snapshot.paused && !absent && !snapshot.failed && !snapshot.interrupted}<button
              class="primary"
              onclick={() => connection.control({ kind: 'pause' })}
              >Reprendre</button
            >{/if}
          {#if screen || snapshot.failed}<button
              class="secondary"
              onclick={reset}>Retour au salon</button
            >{/if}
        {/if}
        <button onclick={leave}>Quitter</button>
      </main>
    {:else if !screen}
      <Lobby
        {snapshot}
        control={(input) => connection.control(input)}
        {leave}
        appearance={() => (panel = 'Apparence')}
      />
    {:else}
      {@const view = screen.view}
      <div class="online-bar line">
        <strong class="ellipsis fill" aria-live="polite"
          >{pending
            ? 'Envoi…'
            : view.outcome
              ? 'Partie terminée'
              : view.actor === snapshot.me
                ? 'À vous de jouer'
                : screen.names[view.actor!] + ' joue…'}</strong
        >
        <button onclick={() => (panel = 'Session')}
          >{me.admin ? 'Gérer' : 'Salon'} <Menu size={18} /></button
        >
      </div>
      <div class="field" inert={pending}>
        {#key view.revision}
          {#if view.outcome}
            <SessionEnd {screen} online={true} />
          {:else if view.actor !== snapshot.me}
            {#if view.contest}
              <RoundScreen
                {screen}
                tiles={board(view, screen.names, screen.visited, screen.log)}
                open={(name) =>
                  (panel =
                    name === 'hand'
                      ? 'Ma main'
                      : name === 'menu'
                        ? 'Session'
                        : 'Journal')}
              >
                <p class="center">{screen.names[view.actor!]} réfléchit…</p>
              </RoundScreen>
            {:else}
              <PlacementBoard {screen} online />
            {/if}
          {:else if view.window === 'trade' || view.window === 'prayer'}
            <Market {screen} {submit} {cover} />
          {:else}
            <Board {screen} {submit} {cover} {changeTheme} online={true} />
          {/if}
        {/key}
      </div>
    {/if}
    {#if panel}
      <Sheet title={panel} close={() => (panel = null)}>
        {#if panel === 'Apparence'}
          <ThemePicker
            current={theme.id}
            cancel={() => (panel = null)}
            apply={changeTheme}
          />
        {:else if panel === 'Journal' && screen}<EventLog {screen} />
        {:else if panel === 'Ma main' && screen}<HandSheet
            v={{ ...screen.view, actor: screen.view.seat!, options: [] }}
            ask={() => {}}
          />
        {:else if panel === 'Main masquée'}<button
            class="primary full"
            onclick={() => (panel = null)}>Revenir au plateau</button
          >
        {:else}
          <div class="stack">
            <h3>{me.name} · Salon {snapshot.code}</h3>
            {#if me.admin && screen && !screen.view.outcome}
              <button
                class="primary"
                onclick={() => {
                  connection.control({ kind: 'pause' });
                  panel = null;
                }}>Mettre en pause</button
              >
            {/if}
            {#if screen}
              <button class="secondary" onclick={() => (panel = 'Journal')}
                >Journal public</button
              >
              <button class="secondary" onclick={() => (panel = 'Ma main')}
                >Ma main</button
              >
            {/if}
            <button class="secondary" onclick={() => (panel = 'Apparence')}
              >Apparence</button
            >
            {#if me.admin}<button class="secondary" onclick={reset}
                >Retour au salon</button
              >{/if}
            <button onclick={leave}>Quitter la partie</button>
          </div>
        {/if}
      </Sheet>
    {/if}
  </div>
{/if}

<style>
  .entrance {
    min-height: 100dvh;
    display: grid;
    place-items: center;
    padding: clamp(22px, 6vh, 76px) 20px 20px;
    background:
      linear-gradient(#080b1725, #080b17bb 70%, #080b17),
      var(--city) center 30% / cover;
    color: #fff4da;
  }
  .gate {
    width: min(100%, 386px);
    text-shadow: 0 2px 6px #050716;
  }
  h1 {
    text-align: center;
    font-size: clamp(3.3rem, 15vw, 5.7rem);
    line-height: 1;
    letter-spacing: 0.1em;
    padding-left: 0.1em;
    color: #ffe1a0;
  }
  .divider {
    margin: 9px 0 26px;
    color: #ffe7b6;
    letter-spacing: 0.2em;
  }
  form {
    padding: clamp(18px, 5vw, 28px);
    border: 1px solid #bc975d99;
    border-radius: 16px;
    background: #10131eef;
    box-shadow: 0 16px 50px #08081880;
  }
  h2 {
    color: #ffe0a0;
    font-size: 1.35rem;
  }
  label,
  summary {
    font-size: 0.94rem;
  }
  input {
    margin-top: 5px;
    font-weight: 400;
    font-size: 1rem;
  }
  summary {
    cursor: pointer;
    color: #ecd5ad;
    padding: 5px 0;
  }
  .offline {
    font-weight: bold;
    margin-top: 8px;
    text-shadow: 0 2px 6px #050716;
  }
  .wait {
    max-width: 460px;
    margin: auto;
    padding: 20vh 20px 30px;
  }
  .online-bar {
    height: 46px;
    background: var(--surface);
    padding: 0 14px;
    border-bottom: 1px solid var(--border);
    color: var(--gold);
  }
  .online-bar button {
    min-height: 42px;
  }
  .field > :global(main) {
    height: calc(100dvh - 46px);
  }
</style>
