<script lang="ts">
  import { colors, runes } from '../ui/setup';
  import { deities } from '../ui/deities';
  import { portrait } from '../ui/library';
  import { labels } from '../ui/session';
  import type { Member, Snapshot, Control } from './protocol';
  import ArrowUp from '@lucide/svelte/icons/arrow-up';
  import X from '@lucide/svelte/icons/x';
  let {
    snapshot,
    control,
    leave,
    appearance,
  }: {
    snapshot: Snapshot;
    control: (input: Control) => void;
    leave: () => void;
    appearance: () => void;
  } = $props();
  let members = $derived(snapshot.members);
  let me = $derived(members[snapshot.me]);
  let difficulty = $state<Exclude<Member['role'], 'human'>>('standard');
  let valid = $derived(
    members.length >= 2 && members.every((m) => m.ready && m.connected),
  );
  let copied = $state('');
  async function invite() {
    const url = new URL(window.location.href);
    url.searchParams.set('salon', snapshot.code);
    try {
      await window.navigator.clipboard.writeText(url.href);
      copied = 'Lien copié';
    } catch {
      copied = url.href;
    }
  }
</script>

<main class="stack">
  <header class="line between">
    <button onclick={leave}>Quitter</button>
    <h1>CULTE</h1>
    <button onclick={appearance}>Thème</button>
  </header>
  <section class="pane stack">
    <div class="line between">
      <div>
        <div class="eyebrow">Salon · {members.length}/5</div>
        <h2>{snapshot.code}</h2>
      </div>
      <button class="secondary" onclick={invite}>Copier le lien</button>
    </div>
    {#if copied}<small role="status">{copied}</small>{/if}
    <p>
      Choisissez votre divinité et votre couleur, puis confirmez. Toute
      modification de la table annule les confirmations.
    </p>
  </section>
  {#each members as m, i (m.id)}
    {@const editable = m === me || (m.role !== 'human' && me.admin)}
    <article class="pane stack" style:--tone={colors[m.color].tone}>
      <div class="line">
        <img class="avatar" src={portrait(m.rune)} alt="" />
        <div class="fill">
          <strong>{m.name}{m === me ? ' · Vous' : ''}</strong>
          <p class="small">
            {m.admin ? 'Admin' : labels[m.role]} · {m.connected
              ? m.ready
                ? 'Prêt'
                : 'En attente'
              : 'Déconnecté'}
          </p>
        </div>
        {#if me.admin}
          {#if i > 0}<button
              aria-label={'Avancer ' + m.name}
              onclick={() => control({ kind: 'up', id: m.id })}
              ><ArrowUp size={19} /></button
            >{/if}
          {#if m !== me}<button
              aria-label={'Retirer ' + m.name}
              onclick={() => control({ kind: 'remove', id: m.id })}
              ><X size={19} /></button
            >{/if}
        {/if}
      </div>
      {#if editable}
        <div class="line">
          <select
            aria-label={'Divinité de ' + m.name}
            value={m.rune}
            onchange={(e) =>
              control({
                kind: 'edit',
                id: m.id,
                color: m.color,
                rune: e.currentTarget.value as Member['rune'],
              })}
          >
            <option value="random">Au hasard</option>
            {#each runes as rune (rune)}<option
                value={rune}
                disabled={members.some((p) => p !== m && p.rune === rune)}
                >{deities[rune]}</option
              >{/each}
          </select>
          <select
            aria-label={'Couleur de ' + m.name}
            value={m.color}
            onchange={(e) =>
              control({
                kind: 'edit',
                id: m.id,
                rune: m.rune,
                color: e.currentTarget.value as Member['color'],
              })}
          >
            {#each Object.entries(colors) as [id, c] (id)}<option
                value={id}
                disabled={members.some((p) => p !== m && p.color === id)}
                >{c.symbol} {c.label}</option
              >{/each}
          </select>
        </div>
      {:else}
        <span
          >{m.rune === 'random' ? 'Au hasard' : deities[m.rune]} · {colors[
            m.color
          ].label}</span
        >
      {/if}
    </article>
  {/each}
  {#if me.admin && members.length < 5}
    <div class="line">
      <select aria-label="Difficulté" bind:value={difficulty}>
        {#each ['easy', 'standard', 'expert'] as level (level)}<option
            value={level}>{labels[level as keyof typeof labels]}</option
          >{/each}
      </select>
      <button
        class="secondary full"
        onclick={() => control({ kind: 'bot', role: difficulty })}
        >Ajouter une IA</button
      >
    </div>
  {/if}
  <button
    class={me.ready ? 'secondary' : 'primary'}
    aria-pressed={me.ready}
    onclick={() => control({ kind: 'ready' })}
    >{me.ready ? 'Annuler ma confirmation' : 'Je suis prêt'}</button
  >
  {#if me.admin}
    <button
      class="primary"
      disabled={!valid}
      onclick={() => control({ kind: 'start' })}>Lancer la partie</button
    >
  {:else if me.ready}<p class="center">
      En attente du lancement par l’administrateur.
    </p>{/if}
</main>

<style>
  main {
    max-width: 560px;
    margin: auto;
    padding: 16px 14px 40px;
  }
  article {
    border-inline-start: 4px solid var(--tone);
  }
  p,
  small,
  strong {
    overflow-wrap: anywhere;
  }
  h2 {
    letter-spacing: 0.08em;
  }
</style>
