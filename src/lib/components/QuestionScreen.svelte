<script lang="ts">
  import {
    ArrowLeft,
    ArrowRight,
    Check,
    CircleOff,
    ListChecks,
    Menu,
    X,
  } from "@lucide/svelte";

  import type { Answer, Question, TestSession } from "../types";
  import QuestionNavigator from "./QuestionNavigator.svelte";

  export let session: TestSession;
  export let question: Question;
  export let onAnswer: (answer: Answer) => void;
  export let onMove: (questionId: number) => void;
  export let onReview: () => void;

  let navigatorOpen = false;

  $: answered = session.answers.filter((answer) => answer !== null).length;
  $: progress = (question.id / session.answers.length) * 100;
  $: currentAnswer = session.answers[question.id - 1];

  function selectQuestion(questionId: number) {
    navigatorOpen = false;
    onMove(questionId);
  }
</script>

<main class="question-layout">
  <QuestionNavigator
    answers={session.answers}
    currentQuestionId={question.id}
    mobileOpen={navigatorOpen}
    onSelect={selectQuestion}
    onClose={() => (navigatorOpen = false)}
  />

  <section class="question-workspace" aria-labelledby="question-text">
    <div class="question-progress">
      <div class="progress-copy">
        <button
          class="icon-button mobile-only"
          type="button"
          onclick={() => (navigatorOpen = true)}
          title="打开题号导航"
        >
          <Menu size={20} />
        </button>
        <strong>第 {question.id} / {session.answers.length} 题</strong>
        <span>{answered} 题已回答</span>
      </div>
      <div
        class="progress-track"
        aria-label={`答题位置 ${Math.round(progress)}%`}
      >
        <span style={`width: ${progress}%`}></span>
      </div>
    </div>

    <div class="question-stage">
      <p class="question-index">{String(question.id).padStart(3, "0")}</p>
      <h1 id="question-text" tabindex="-1">{question.text}</h1>
    </div>

    <div class="answer-dock" aria-label="选择答案">
      <div class="answer-options">
        <button
          type="button"
          class="answer-button"
          class:selected={currentAnswer === 0}
          aria-pressed={currentAnswer === 0}
          onclick={() => onAnswer(0)}
        >
          <X size={22} />
          <span>不符合</span>
        </button>
        <button
          class="answer-button skip"
          type="button"
          onclick={() => onAnswer(null)}
        >
          <CircleOff size={21} />
          <span>无法回答</span>
        </button>
        <button
          type="button"
          class="answer-button"
          class:selected={currentAnswer === 1}
          aria-pressed={currentAnswer === 1}
          onclick={() => onAnswer(1)}
        >
          <Check size={22} />
          <span>符合</span>
        </button>
      </div>

      <div class="question-commands">
        <button
          class="icon-command"
          type="button"
          disabled={question.id === 1}
          onclick={() => onMove(question.id - 1)}
          title="上一题"
        >
          <ArrowLeft size={19} /> <span>上一题</span>
        </button>
        <button
          class="button secondary review-button"
          type="button"
          onclick={onReview}
        >
          <ListChecks size={18} /> 检查答题
        </button>
        <button
          class="icon-command"
          type="button"
          disabled={question.id === session.answers.length}
          onclick={() => onMove(question.id + 1)}
          title="下一题"
        >
          <span>下一题</span>
          <ArrowRight size={19} />
        </button>
      </div>
    </div>
  </section>
</main>
