<script lang="ts">
  import { X } from "@lucide/svelte";

  import type { Answer } from "../types";

  type Filter = "all" | "unanswered" | "answered";
  const filters: Array<[Filter, string]> = [
    ["all", "全部"],
    ["unanswered", "缺答"],
    ["answered", "已答"],
  ];

  export let answers: Answer[];
  export let currentQuestionId: number;
  export let mobileOpen: boolean;
  export let onSelect: (questionId: number) => void;
  export let onClose: () => void;

  let filter: Filter = "all";

  $: answered = answers.filter((answer) => answer !== null).length;
  $: questionIds = answers
    .map((answer, index) => ({ id: index + 1, answer }))
    .filter((item) => {
      if (filter === "answered") return item.answer !== null;
      if (filter === "unanswered") return item.answer === null;
      return true;
    });
</script>

{#snippet navigatorContent()}
  <div class="navigator-heading">
    <div>
      <p class="section-kicker">题号导航</p>
      <strong>{answered} / {answers.length} 已回答</strong>
    </div>
    <button
      class="icon-button mobile-only"
      type="button"
      onclick={onClose}
      title="关闭题号导航"
    >
      <X size={20} />
    </button>
  </div>
  <div class="segmented compact" aria-label="筛选题号">
    {#each filters as [value, label]}
      <button
        type="button"
        class:active={filter === value}
        onclick={() => (filter = value)}>{label}</button
      >
    {/each}
  </div>
  <div class="question-grid">
    {#each questionIds as item (item.id)}
      <button
        type="button"
        class:current={item.id === currentQuestionId}
        class:answered={item.answer !== null}
        aria-current={item.id === currentQuestionId ? "step" : undefined}
        aria-label={`第 ${item.id} 题，${item.answer === null ? "未回答" : "已回答"}`}
        onclick={() => onSelect(item.id)}>{item.id}</button
      >
    {/each}
  </div>
{/snippet}

<aside class="question-navigator desktop-navigator" aria-label="题号导航">
  {@render navigatorContent()}
</aside>

{#if mobileOpen}
  <div class="drawer-backdrop" role="presentation" onclick={onClose}>
    <div role="presentation" onclick={(event) => event.stopPropagation()}>
      <aside class="question-navigator mobile-drawer" aria-label="题号导航">
        {@render navigatorContent()}
      </aside>
    </div>
  </div>
{/if}
