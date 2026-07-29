<script lang="ts">
  import { ArrowLeft, BarChart3, ChevronRight } from "@lucide/svelte";

  import type { TestSession } from "../types";

  export let session: TestSession;
  export let onGoTo: (questionId: number) => void;
  export let onBack: () => void;
  export let onSubmit: () => void;

  $: unansweredIds = session.answers
    .map((answer, index) => (answer === null ? index + 1 : null))
    .filter((id): id is number => id !== null);
  $: answered = session.answers.length - unansweredIds.length;
  $: percent = (answered / session.answers.length) * 100;
</script>

<main class="review-shell">
  <header class="page-heading">
    <p class="eyebrow">提交前检查</p>
    <h1>答题情况</h1>
    <p>确认已回答项目，或返回任意题目修改。未回答项目会计入 Q 量表。</p>
  </header>

  <section class="review-summary" aria-label="完成情况">
    <div>
      <strong>{answered}</strong>
      <span>已回答</span>
    </div>
    <div>
      <strong>{unansweredIds.length}</strong>
      <span>未回答</span>
    </div>
    <div>
      <strong>{session.answers.length}</strong>
      <span>总题数</span>
    </div>
  </section>

  <div
    class="progress-track large"
    aria-label={`完成度 ${Math.round(percent)}%`}
  >
    <span style={`width: ${percent}%`}></span>
  </div>

  <section class="review-section" aria-labelledby="missing-title">
    <div class="review-section-heading">
      <div>
        <p class="section-kicker">缺答定位</p>
        <h2 id="missing-title">
          {unansweredIds.length === 0
            ? "没有未回答题目"
            : `${unansweredIds.length} 道题未回答`}
        </h2>
      </div>
      {#if unansweredIds.length > 0}
        <button
          class="button secondary"
          type="button"
          onclick={() => onGoTo(unansweredIds[0])}
        >
          从第一道缺答开始 <ChevronRight size={18} />
        </button>
      {/if}
    </div>

    {#if unansweredIds.length > 0}
      <div class="review-grid" aria-label="未回答题号">
        {#each unansweredIds as questionId}
          <button type="button" onclick={() => onGoTo(questionId)}
            >{questionId}</button
          >
        {/each}
      </div>
    {:else}
      <p class="complete-message">所有题目均已作答，可以生成结果。</p>
    {/if}
  </section>

  <div class="page-actions split">
    <button class="button secondary" type="button" onclick={onBack}>
      <ArrowLeft size={18} /> 返回答题
    </button>
    <button class="button primary" type="button" onclick={onSubmit}>
      <BarChart3 size={18} /> 生成结果
    </button>
  </div>
</main>
