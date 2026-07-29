<script lang="ts">
  import { onMount } from "svelte";

  export let title: string;
  export let message: string;
  export let confirmLabel: string;
  export let danger = false;
  export let onConfirm: () => void;
  export let onCancel: () => void;

  let confirmButton: HTMLButtonElement;
  onMount(() => confirmButton.focus());
</script>

<svelte:window onkeydown={(event) => event.key === "Escape" && onCancel()} />

<div class="dialog-backdrop" role="presentation" onclick={onCancel}>
  <dialog
    open
    class="dialog"
    aria-modal="true"
    aria-labelledby="dialog-title"
    onclick={(event) => event.stopPropagation()}
  >
    <h2 id="dialog-title">{title}</h2>
    <p>{message}</p>
    <div class="dialog-actions">
      <button type="button" class="button secondary" onclick={onCancel}
        >取消</button
      >
      <button
        bind:this={confirmButton}
        type="button"
        class:danger
        class="button primary"
        onclick={onConfirm}
      >
        {confirmLabel}
      </button>
    </div>
  </dialog>
</div>
