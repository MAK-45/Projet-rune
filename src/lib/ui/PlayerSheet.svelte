<script lang="ts">
  import { deities } from '$lib/ui/deities';
  import type { Screen } from './controller';
  import { colors } from './setup';
  import { countAltars, pieceLabel, tokens } from './board';
  import { portrait, ways } from './library';
  import { abilities } from './descriptions';
  import Card from './Card.svelte';
  let { screen, index }: { screen: Screen; index: number } = $props();
  let v = $derived(screen.view),
    p = $derived(v.players[index]),
    color = $derived(colors[p.color]);
  let pieces = $derived(
    Object.entries(v.pieces).filter(([, piece]) => piece.seat === index),
  );
  let crown = $derived(v.supremacy?.owner === index);
</script>

<div class="stack" style:--tone={color.tone}>
  <div class="line">
    <img class="avatar" alt="" src={portrait(p.rune, screen.theme)} />
    <div>
      <h3 style:color={color.tone}>{color.symbol} {screen.names[index]}</h3>
      <p>
        {deities[p.rune]} · {p.invocations ? 'Ténèbres' : 'Lumière'} · {p.power} PD
      </p>
    </div>
  </div>
  <small
    >{v.first === index ? 'Premier joueur · ' : ''}{v.celebrating === index
      ? 'En Célébration'
      : p.prayed
        ? 'A prié'
        : p.placements + ' pose(s)'}</small
  >
  <div class="numbers pane">
    {#each [['Fidèles', p.followers], ['Pièces', p.coins], ['Prêtres prêts', pieces.filter(([, x]) => x.zone.kind === 'ready').length], ['Autels', countAltars(v, index) + '/5'], ['Foules', p.crowds + '/4'], ['Invocations', p.invocations + '/2']] as [name, n] (name)}
      <div><strong>{n}</strong><small>{name}</small></div>
    {/each}
  </div>
  {#if p.thresholds.length}
    <p class="aqua">
      Seuil provisoire · {p.thresholds.map((w) => ways[w]).join(' et ')}.
      Victoire vérifiée en fin de tour.
    </p>
  {/if}
  <h3 class="gold">Prêtres</h3>
  <div class="line wrap">
    Disponibles
    {#each tokens(v, index) as [value, ids] (value)}
      <b
        >{value === 'P' ? 'P' + p.patriarch : value}{ids.length > 1
          ? ' ×' + ids.length
          : ''}</b
      >
    {:else}· Aucun{/each}
  </div>
  <p>Patriarche {p.lying ? 'couché' : 'debout'} · {p.patriarch} de force</p>
  <small
    >{p.followers} Fidèles + {p.patriarch - p.followers - (crown ? 7 : 0)} de Privilèges{crown
      ? ' + 7 de Suprématie'
      : ''}</small
  >
  {#each pieces as [id, piece] (id)}
    {#if 'at' in piece.zone || piece.zone.kind === 'ritual'}
      <p>
        {pieceLabel(v, id)}{piece.zone.kind === 'ritual'
          ? ' · en Rituel'
          : ''}{piece.zone.kind === 'altar' ? ' · force ' + p.altar : ''}
      </p>
    {/if}
  {/each}
  <h3 class="gold">Cartes en main</h3>
  <p>{p.miracles} Miracle(s) · {p.intrigues} Intrigue(s)</p>
  <h3 class="gold">Aptitudes</h3>
  {#each p.abilities as id (id)}
    {@const ability = abilities[id]}
    <div class="pane stack">
      <strong>{ability.name}</strong><small class="aqua">{ability.cost}</small>
      <p>{ability.text}</p>
    </div>
  {/each}
  <h3 class="gold">Privilèges et Suprématie</h3>
  {#if crown}<Card id="SUP" /><small
      >{v.supremacy?.spent
        ? 'Célébration utilisée'
        : 'Acquise au tour ' + v.supremacy?.sinceTurn}</small
    >{/if}
  {#each p.privileges as id (id)}<Card {id} />{:else}{#if !crown}<p
        class="muted"
      >
        Aucun pour le moment.
      </p>{/if}{/each}
</div>

<style>
  h3 {
    margin-top: 5px;
    overflow-wrap: anywhere;
  }
  .numbers {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    text-align: center;
    gap: 14px 6px;
  }
  strong {
    display: block;
    color: var(--tone);
    font-size: 1.13rem;
  }
  b {
    padding: 5px 10px;
    border: 1px solid var(--tone);
    border-radius: 8px;
  }
</style>
