<script lang="ts">
  import { ArrowRight, FileInput, Play } from "@lucide/svelte";

  import type { FormId, Gender, Respondent, SessionSummary } from "../types";

  export let summary: SessionSummary | null;
  export let onResume: () => void;
  export let onStart: (formId: FormId, respondent: Respondent) => void;

  let formId: FormId = "399";
  let age = "";
  let gender: Gender | null = null;
  let validationMessage = "";
  $: savedAt = summary
    ? new Date(summary.updatedAt).toLocaleString("zh-CN", { hour12: false })
    : "";

  function submit() {
    const parsedAge = Number(age);
    if (!Number.isInteger(parsedAge) || parsedAge < 16 || parsedAge > 55) {
      validationMessage = "请输入 16 至 55 之间的整数年龄。";
      return;
    }
    if (!gender) {
      validationMessage = "请选择性别。";
      return;
    }
    validationMessage = "";
    onStart(formId, { age: parsedAge, gender });
  }
</script>

<main class="setup-shell">
  <section class="setup-panel" aria-labelledby="setup-title">
    <h1 id="setup-title">MMPI 测查</h1>

    <form
      class="setup-form"
      onsubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div class="setup-field" role="group" aria-labelledby="form-label">
        <span id="form-label">题量</span>
        <div class="segmented" aria-label="题量">
          <button
            type="button"
            class:active={formId === "399"}
            aria-pressed={formId === "399"}
            onclick={() => (formId = "399")}>399</button
          >
          <button
            type="button"
            class:active={formId === "566"}
            aria-pressed={formId === "566"}
            onclick={() => (formId = "566")}>566</button
          >
        </div>
      </div>

      <section class="personal-fields" aria-labelledby="personal-title">
        <h2 id="personal-title">个人信息</h2>
        <div class="setup-field">
          <label for="age">年龄</label>
          <input
            id="age"
            type="number"
            min="16"
            max="55"
            step="1"
            inputmode="numeric"
            placeholder="请准确填写"
            bind:value={age}
          />
        </div>
        <div class="setup-field" role="group" aria-labelledby="gender-label">
          <span id="gender-label">性别</span>
          <div class="segmented" aria-label="性别">
            <button
              type="button"
              class:active={gender === "male"}
              aria-pressed={gender === "male"}
              onclick={() => (gender = "male")}>男</button
            >
            <button
              type="button"
              class:active={gender === "female"}
              aria-pressed={gender === "female"}
              onclick={() => (gender = "female")}>女</button
            >
          </div>
        </div>
      </section>

      {#if validationMessage}
        <p class="form-error" role="alert">{validationMessage}</p>
      {/if}

      <div class="setup-actions">
        {#if summary}
          <button
            class="button secondary resume-action"
            type="button"
            onclick={onResume}
            data-saved-at={`上次保存：${savedAt}`}
            aria-label={`继续上次测查，上次保存于 ${savedAt}`}
          >
            <Play size={18} fill="currentColor" /> 继续
          </button>
        {/if}
        <a class="button secondary" href="#/data"
          ><FileInput size={18} /> 导入进度</a
        >
        <button class="button primary" type="submit">
          开始 <ArrowRight size={18} />
        </button>
      </div>
    </form>
  </section>
</main>
