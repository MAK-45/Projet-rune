<script lang="ts">
  import { labels, type Role } from './session';
  let { role = $bindable(), position }: { role: Role; position: number } =
    $props();
</script>

<label class="line">
  <span class="muted">Siège {position}</span>
  <select
    class="fill"
    aria-label={'Type et difficulté du joueur ' + position}
    bind:value={role}
  >
    {#each Object.entries(labels) as [id, label] (id)}
      <option value={id}>{label}</option>
    {/each}
  </select>
</label>

<style>
  label {
    margin-top: 8px;
  }
  span {
    white-space: nowrap;
  }
</style>
