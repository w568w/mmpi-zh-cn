<script lang="ts">
  import { RefreshCw, X } from "@lucide/svelte";
  import { onMount } from "svelte";
  import { registerSW } from "virtual:pwa-register";

  import AppHeader from "./lib/components/AppHeader.svelte";
  import ConfirmDialog from "./lib/components/ConfirmDialog.svelte";
  import DataScreen from "./lib/components/DataScreen.svelte";
  import QuestionScreen from "./lib/components/QuestionScreen.svelte";
  import ResultsScreen from "./lib/components/ResultsScreen.svelte";
  import ReviewScreen from "./lib/components/ReviewScreen.svelte";
  import SetupScreen from "./lib/components/SetupScreen.svelte";
  import { createTestController } from "./lib/controller";
  import { instrument } from "./lib/instrument";
  import { navigate, route } from "./lib/router";
  import { calculateScores } from "./lib/scoring";
  import type { FormId, Respondent, TestSession } from "./lib/types";

  interface BeforeInstallPromptEvent extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
  }

  type DialogState =
    | { kind: "overwrite"; formId: FormId; respondent: Respondent }
    | { kind: "incomplete"; count: number }
    | { kind: "clear" }
    | { kind: "new" }
    | null;

  const controller = createTestController(instrument);
  const controllerState = controller.state;

  let initialized = false;
  let online = navigator.onLine;
  let installPrompt: BeforeInstallPromptEvent | null = null;
  let updateAvailable = false;
  let dialog: DialogState = null;
  let updateServiceWorker: (
    reloadPage?: boolean,
  ) => Promise<void> = async () => {};

  $: state = $controllerState;
  $: session = state.session;
  $: currentQuestion =
    $route.page === "test" && session
      ? instrument.questions[$route.questionId - 1]
      : null;
  $: report =
    $route.page === "result" && session
      ? calculateScores(instrument, session)
      : null;

  $: if (
    initialized &&
    !session &&
    ["test", "review", "result"].includes($route.page)
  ) {
    navigate({ page: "home" });
  }
  $: if (
    initialized &&
    session &&
    $route.page === "test" &&
    ($route.questionId < 1 || $route.questionId > session.answers.length)
  ) {
    navigate({ page: "test", questionId: session.currentQuestionId });
  }
  $: if (
    initialized &&
    session &&
    $route.page === "result" &&
    session.status !== "completed"
  ) {
    navigate({ page: "review" });
  }

  onMount(() => {
    controller.initialize();
    initialized = true;

    const handleOnline = () => (online = true);
    const handleOffline = () => (online = false);
    const handleInstall = (event: Event) => {
      event.preventDefault();
      installPrompt = event as BeforeInstallPromptEvent;
    };
    addEventListener("online", handleOnline);
    addEventListener("offline", handleOffline);
    addEventListener("beforeinstallprompt", handleInstall);

    updateServiceWorker = registerSW({
      onNeedRefresh: () => (updateAvailable = true),
    });

    return () => {
      removeEventListener("online", handleOnline);
      removeEventListener("offline", handleOffline);
      removeEventListener("beforeinstallprompt", handleInstall);
    };
  });

  function start(formId: FormId, respondent: Respondent) {
    if (session) {
      dialog = { kind: "overwrite", formId, respondent };
      return;
    }
    controller.start(formId, respondent);
    navigate({ page: "test", questionId: 1 });
  }

  function resume() {
    if (!session) return;
    navigate(
      session.status === "completed"
        ? { page: "result" }
        : { page: "test", questionId: session.currentQuestionId },
    );
  }

  function moveTo(questionId: number) {
    controller.moveTo(questionId);
    navigate({ page: "test", questionId });
  }

  function answer(value: 0 | 1 | null) {
    if (!session || $route.page !== "test") return;
    const questionId = $route.questionId;
    controller.answer(questionId, value);
    if (questionId === session.answers.length) {
      navigate({ page: "review" });
    } else {
      navigate({ page: "test", questionId: questionId + 1 });
    }
  }

  function requestSubmit() {
    if (!session) return;
    const count = session.answers.filter((value) => value === null).length;
    if (count > 0) {
      dialog = { kind: "incomplete", count };
    } else {
      controller.complete();
      navigate({ page: "result" });
    }
  }

  function confirmDialog() {
    if (!dialog) return;
    if (dialog.kind === "overwrite") {
      const { formId, respondent } = dialog;
      controller.discard();
      controller.start(formId, respondent);
      navigate({ page: "test", questionId: 1 });
    } else if (dialog.kind === "incomplete") {
      controller.complete();
      navigate({ page: "result" });
    } else {
      controller.discard();
      navigate({ page: "home" });
    }
    dialog = null;
  }

  function dialogCopy() {
    if (dialog?.kind === "overwrite") {
      return {
        title: "替换当前进度？",
        message: "开始新的测查会删除当前浏览器中的作答进度。建议先导出进度码。",
        confirmLabel: "删除并开始",
        danger: true,
      };
    }
    if (dialog?.kind === "incomplete") {
      return {
        title: "仍有未回答题目",
        message: `共有 ${dialog.count} 道题未回答。继续后，这些题目将计入 Q 量表。`,
        confirmLabel: `仍以 ${dialog.count} 道缺答生成结果`,
        danger: false,
      };
    }
    if (dialog?.kind === "clear") {
      return {
        title: "清除本地数据？",
        message: "当前年龄、性别和所有答案将从此浏览器删除，且无法撤销。",
        confirmLabel: "确认清除",
        danger: true,
      };
    }
    return {
      title: "开始新的测查？",
      message: "当前结果和作答进度将从此浏览器删除。建议先导出进度码。",
      confirmLabel: "删除并返回首页",
      danger: true,
    };
  }

  function commitImport(imported: TestSession) {
    controller.commitImport(imported);
    navigate({ page: "test", questionId: imported.currentQuestionId });
  }

  async function installApp() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
  }
</script>

<div>
  <AppHeader
    {online}
    canInstall={installPrompt !== null}
    onInstall={installApp}
  />

  {#if state.storageError}
    <div class="storage-error" role="alert">{state.storageError}</div>
  {/if}

  {#if updateAvailable}
    <div class="update-banner" role="status">
      <span>
        <RefreshCw size={17} />
        {session
          ? "新版本已准备好。清除或导出当前进度后再更新。"
          : "新版本已准备好。"}
      </span>
      <div>
        {#if !session}
          <button type="button" onclick={() => updateServiceWorker(true)}
            >立即更新</button
          >
        {/if}
        <button
          class="icon-button"
          type="button"
          onclick={() => (updateAvailable = false)}
          title="稍后更新"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  {/if}

  {#if initialized}
    {#if $route.page === "home"}
      <SetupScreen summary={state.summary} onResume={resume} onStart={start} />
    {:else if $route.page === "test" && session && currentQuestion}
      <QuestionScreen
        {session}
        question={currentQuestion}
        onAnswer={answer}
        onMove={moveTo}
        onReview={() => navigate({ page: "review" })}
      />
    {:else if $route.page === "review" && session}
      <ReviewScreen
        {session}
        onGoTo={moveTo}
        onBack={() => moveTo(session.currentQuestionId)}
        onSubmit={requestSubmit}
      />
    {:else if $route.page === "result" && session && report}
      <ResultsScreen
        {report}
        onReopen={() => {
          controller.reopen();
          moveTo(session.currentQuestionId);
        }}
        onNew={() => (dialog = { kind: "new" })}
      />
    {:else if $route.page === "data"}
      <DataScreen
        {session}
        summary={state.summary}
        exportCode={controller.exportProgress()}
        onInspectImport={controller.inspectImport}
        onCommitImport={commitImport}
        onClear={() => (dialog = { kind: "clear" })}
      />
    {/if}
  {:else}
    <main class="loading-state" aria-live="polite">正在加载测查数据…</main>
  {/if}

  {#if dialog}
    {@const copy = dialogCopy()}
    <ConfirmDialog
      title={copy.title}
      message={copy.message}
      confirmLabel={copy.confirmLabel}
      danger={copy.danger}
      onConfirm={confirmDialog}
      onCancel={() => (dialog = null)}
    />
  {/if}
</div>
