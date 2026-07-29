<script lang="ts">
  import {
    ArrowLeft,
    Check,
    Clipboard,
    Download,
    FileInput,
    ShieldAlert,
    Trash2,
  } from "@lucide/svelte";

  import type { DecodeResult } from "../progress-codec";
  import type { SessionSummary, TestSession } from "../types";

  export let session: TestSession | null;
  export let summary: SessionSummary | null;
  export let exportCode: string | null;
  export let onInspectImport: (code: string) => DecodeResult;
  export let onCommitImport: (session: TestSession) => void;
  export let onClear: () => void;

  let importCode = "";
  let importResult: DecodeResult | null = null;
  let copied = false;

  const errors: Record<string, string> = {
    "invalid-prefix": "不是受支持的 MMPI 进度码。",
    "invalid-base64url": "进度码包含无效字符。",
    "invalid-magic": "进度码标识损坏。",
    "unsupported-version": "进度码版本不受支持。",
    "data-version-mismatch": "进度码来自不同的问卷数据版本。",
    "length-mismatch": "进度码长度与题版不一致。",
    "checksum-mismatch": "校验和不一致，进度码可能被截断或损坏。",
    "invalid-field": "进度码包含无效的题版、年龄、性别或答案。",
  };

  async function copyCode() {
    if (!exportCode) return;
    await navigator.clipboard.writeText(exportCode);
    copied = true;
    window.setTimeout(() => (copied = false), 1600);
  }

  function downloadCode() {
    if (!exportCode) return;
    const blob = new Blob([exportCode + "\n"], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `mmpi-${session?.formId ?? "progress"}-progress.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  }
</script>

<main class="data-shell">
  <header class="page-heading">
    <p class="eyebrow">仅存于当前设备</p>
    <h1>本地数据管理</h1>
    <p>导出进度码可在其他设备或稍后恢复；导入前会先检查版本和完整性。</p>
  </header>

  <section class="privacy-warning">
    <ShieldAlert size={22} />
    <p>
      <strong>进度码不是加密文本。</strong
      >其中包含年龄、性别和完整答案，请勿公开分享。
    </p>
  </section>

  <section class="data-section" aria-labelledby="export-title">
    <div class="data-section-heading">
      <div>
        <p class="section-kicker">导出</p>
        <h2 id="export-title">当前测查进度</h2>
      </div>
      {#if summary}
        <span
          >{summary.formId} 题版 · 已答 {summary.answered}/{summary.total}</span
        >
      {/if}
    </div>
    {#if exportCode}
      <textarea
        class="code-field"
        readonly
        value={exportCode}
        aria-label="进度码"></textarea>
      <div class="inline-actions">
        <button class="button secondary" type="button" onclick={copyCode}>
          {#if copied}<Check size={18} /> 已复制{:else}<Clipboard size={18} /> 复制进度码{/if}
        </button>
        <button class="button secondary" type="button" onclick={downloadCode}>
          <Download size={18} /> 下载文本
        </button>
      </div>
    {:else}
      <p class="empty-state">当前没有可导出的测查进度。</p>
    {/if}
  </section>

  <section class="data-section" aria-labelledby="import-title">
    <div class="data-section-heading">
      <div>
        <p class="section-kicker">导入</p>
        <h2 id="import-title">恢复进度码</h2>
      </div>
    </div>
    <textarea
      class="code-field input"
      bind:value={importCode}
      oninput={() => (importResult = null)}
      placeholder="粘贴以 MMPI1. 开头的进度码"
      aria-label="待导入进度码"></textarea>
    <button
      class="button primary"
      type="button"
      disabled={!importCode.trim()}
      onclick={() => (importResult = onInspectImport(importCode))}
    >
      <FileInput size={18} /> 检查进度码
    </button>

    {#if importResult && !importResult.ok}
      <p class="import-error" role="alert">{errors[importResult.reason]}</p>
    {:else if importResult?.ok}
      {@const imported = importResult.session}
      <div class="import-preview">
        <div><span>题版</span><strong>{imported.formId} 题</strong></div>
        <div>
          <span>年龄 / 性别</span><strong
            >{imported.respondent.age} 岁 · {imported.respondent.gender ===
            "male"
              ? "男"
              : "女"}</strong
          >
        </div>
        <div>
          <span>已回答</span><strong
            >{imported.answers.filter((answer) => answer !== null).length} / {imported
              .answers.length}</strong
          >
        </div>
        <div>
          <span>恢复位置</span><strong
            >第 {imported.currentQuestionId} 题</strong
          >
        </div>
        <button
          class="button primary"
          type="button"
          onclick={() => onCommitImport(imported)}
        >
          确认导入并替换本机进度
        </button>
      </div>
    {/if}
  </section>

  <section class="data-section danger-zone" aria-labelledby="clear-title">
    <div>
      <p class="section-kicker">清除</p>
      <h2 id="clear-title">删除本机进度</h2>
      <p>删除当前浏览器保存的年龄、性别和所有答案。此操作无法撤销。</p>
    </div>
    <button
      class="button danger"
      type="button"
      disabled={!session}
      onclick={onClear}
    >
      <Trash2 size={18} /> 清除本地数据
    </button>
  </section>

  <a class="back-link" href="#/"><ArrowLeft size={17} /> 返回首页</a>
</main>
