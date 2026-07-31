<script lang="ts">
  import { ArrowLeft, Database, Info, RotateCcw } from "@lucide/svelte";

  import { getScaleExplanation } from "../scale-explanations";
  import type { ScaleCategory, ScaleScore, ScoreReport } from "../types";
  import ScoreChart from "./ScoreChart.svelte";

  export let report: ScoreReport;
  export let onReopen: () => void;
  export let onNew: () => void;

  const categories: Array<{ id: ScaleCategory; title: string }> = [
    { id: "validity", title: "效度量表" },
    { id: "clinical", title: "临床量表" },
    { id: "supplemental", title: "附加量表" },
  ];

  let activeScale: string | null = null;
  let tooltipStyle = "";

  function showExplanation(event: MouseEvent | FocusEvent, label: string) {
    const trigger = event.currentTarget as HTMLElement;
    const rect = trigger.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 24);
    const left = Math.min(
      Math.max(12, rect.left),
      window.innerWidth - width - 12,
    );
    const above = rect.bottom + 150 > window.innerHeight && rect.top > 150;
    tooltipStyle = [
      `--tooltip-left: ${left}px`,
      `--tooltip-top: ${above ? rect.top - 8 : rect.bottom + 8}px`,
      `--tooltip-width: ${width}px`,
      `--tooltip-transform: ${above ? "translateY(-100%)" : "none"}`,
    ].join(";");
    activeScale = label;
  }

  function formatScore(value: number): string {
    return Number.isInteger(value) ? String(value) : value.toFixed(2);
  }

  function adjustmentText(score: ScaleScore): string {
    if (score.adjustmentAmount === 0) return "—";
    return `+${formatScore(score.adjustmentAmount)}`;
  }
</script>

<main class="results-shell">
  <header class="page-heading results-heading">
    <p class="eyebrow">测查结果 · {report.formId} 题版</p>
    <h1>量表分数</h1>
    <p>
      {report.respondent.gender === "male" ? "男" : "女"} · {report.respondent
        .age} 岁 · 常模 {report.normGroup.minimumAge}–{report.normGroup
        .maximumAge} 岁
    </p>
  </header>

  <section class="result-boundary" aria-label="结果使用边界">
    <strong>本页仅按给定规则计算分数，不构成心理或医学诊断。</strong>
    <span>未回答 {report.unansweredCount} 题，已计入 Q 量表。</span>
  </section>

  {#each categories as category}
    {@const scores = report.scales.filter(
      (score) => score.category === category.id,
    )}
    {#if scores.length > 0}
      <section class="score-section" aria-labelledby={`${category.id}-title`}>
        <div class="score-heading">
          <h2 id={`${category.id}-title`}>{category.title}</h2>
          <span>{scores.length} 个量表</span>
        </div>
        <ScoreChart {scores} title={category.title} />
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">量表</th>
                <th scope="col">原始分</th>
                <th scope="col">K 修正</th>
                <th scope="col">修正分</th>
                <th scope="col">T 分</th>
              </tr>
            </thead>
            <tbody>
              {#each scores as score}
                {@const explanation = getScaleExplanation(score.label)}
                <tr>
                  <th scope="row">
                    <button
                      class="scale-name-button"
                      type="button"
                      aria-label={`${score.label}，${explanation.name}，查看量表说明`}
                      aria-describedby={activeScale === score.label
                        ? "scale-explanation"
                        : undefined}
                      onmouseenter={(event) =>
                        showExplanation(event, score.label)}
                      onmouseleave={() => (activeScale = null)}
                      onfocus={(event) => showExplanation(event, score.label)}
                      onblur={() => (activeScale = null)}
                      onclick={(event) => showExplanation(event, score.label)}
                      onkeydown={(event) => {
                        if (event.key === "Escape") activeScale = null;
                      }}
                    >
                      {score.label}<Info size={14} aria-hidden="true" />
                    </button>
                  </th>
                  <td>{formatScore(score.rawScore)}</td>
                  <td>{adjustmentText(score)}</td>
                  <td>{formatScore(score.adjustedRawScore)}</td>
                  <td><strong>{score.tScore.toFixed(2)}</strong></td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </section>
    {/if}
  {/each}

  <footer class="results-footer">
    <span>数据版本 {report.dataVersion}</span>
    <div class="page-actions">
      <button class="button secondary" type="button" onclick={onReopen}>
        <ArrowLeft size={18} /> 返回修改
      </button>
      <a class="button secondary" href="#/data"
        ><Database size={18} /> 数据管理</a
      >
      <button class="button primary" type="button" onclick={onNew}>
        <RotateCcw size={18} /> 新建测查
      </button>
    </div>
  </footer>

  {#if activeScale}
    {@const explanation = getScaleExplanation(activeScale)}
    <div
      id="scale-explanation"
      class="scale-tooltip"
      role="tooltip"
      style={tooltipStyle}
    >
      <strong>{activeScale} · {explanation.name}</strong>
      <span>{explanation.description}</span>
    </div>
  {/if}
</main>
