<script lang="ts">
  import type { Snippet } from 'svelte';
  import X from '@lucide/svelte/icons/x';
  let {
    title,
    close,
    compact = false,
    children,
  }: {
    compact?: boolean;
    title: string;
    close: () => void;
    children: Snippet;
  } = $props();
  function open(dialog: HTMLDialogElement) {
    const previous = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }
</script>

<dialog
  class={{ compact }}
  {@attach open}
  aria-label={title}
  oncancel={(e) => {
    e.preventDefault();
    close();
  }}
>
  <header class="line between">
    <h2>{title}</h2>
    <button class="icon" aria-label="Fermer" onclick={close}><X /></button>
  </header>
  {#key title}<div class="content scroll">{@render children()}</div>{/key}
</dialog>

<style>
  dialog {
    margin: auto;
    padding: 0;
    border: 1px solid var(--border);
    border-radius: 14px;
    background: linear-gradient(160deg, #282b3c, #141722 65%);
    color: var(--text);
    width: min(580px, 96vw);
    max-width: 100%;
    max-height: 92dvh;
    overflow: hidden;
    box-shadow: 0 28px 80px #000b;
  }
  dialog[open] {
    display: flex;
    flex-direction: column;
    animation: arrive 0.18s ease-out;
  }
  dialog::backdrop {
    background: #050715ce;
    backdrop-filter: blur(4px);
  }
  header {
    padding: 4px 8px 4px 18px;
    border-bottom: 1px solid var(--line);
  }
  header h2 {
    overflow-wrap: anywhere;
    font-size: 1.18rem;
  }
  .content {
    padding: 16px 16px max(20px, env(safe-area-inset-bottom));
  }
  @media (max-width: 600px) {
    dialog {
      margin: auto 0 0;
      width: 100%;
      border-radius: 18px 18px 0 0;
    }
  }
  dialog.compact {
    margin: auto;
    width: min(348px, calc(100vw - 32px));
    border-radius: 14px;
    border-color: var(--target);
  }
  dialog.compact::backdrop {
    background: #07081194;
    backdrop-filter: none;
  }
  .compact .content {
    padding: 12px 14px 14px;
  }
</style>
