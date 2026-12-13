<script lang="ts">
  import { cardInfo } from './library';
  import Moon from '@lucide/svelte/icons/moon';
  let { id, reason = '' }: { id: string; reason?: string } = $props();
  let c = $derived(cardInfo(id));
</script>

<article
  class={{ intrigue: c.kind === 'Intrigue', miracle: c.kind === 'Miracle' }}
>
  <div class="scene">
    <img src={c.art} alt="" loading="lazy" />
    <div class="line between">
      <span>{c.kind}</span>{#if c.sealed}<span
          ><Moon size={14} /> Sceau noir</span
        >{/if}
    </div>
  </div>
  <div class="copy">
    <h3>{c.title}</h3>
    <p>{c.text}</p>
    <strong>{c.note}</strong>
    {#if reason}<small>{reason}</small>{/if}
  </div>
</article>

<style>
  article {
    --tint: var(--gold);
    width: 100%;
    overflow: hidden;
    border: 1px solid color-mix(in srgb, var(--tint) 75%, black);
    border-radius: 10px;
    background: #191b2a;
    text-align: left;
    color: var(--text);
    line-height: 1.3;
  }
  .miracle {
    --tint: #81efda;
  }
  .intrigue {
    --tint: #d7adff;
  }
  .scene {
    position: relative;
    background: var(--surface);
    height: clamp(110px, 22svh, 200px);
    overflow: hidden;
  }
  .scene:after {
    content: '';
    position: absolute;
    inset: 0;
    box-shadow: inset 0 -18px 22px -12px #191b2a;
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 36%;
  }
  .scene div {
    position: absolute;
    inset: 8px 8px auto;
    flex-wrap: wrap;
    z-index: 1;
  }
  span {
    border: 1px solid var(--tint);
    color: var(--tint);
    background: #0d0e19f5;
    font-weight: bold;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 0.81rem;
  }
  .copy {
    display: grid;
    gap: 8px;
    padding: 14px;
  }
  strong,
  h3 {
    color: var(--tint);
  }
  strong {
    padding-top: 7px;
    border-top: 1px solid var(--line);
    font-size: 0.92rem;
  }
</style>
