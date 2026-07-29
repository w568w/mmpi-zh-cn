import { writable } from "svelte/store";

import {
  decodeProgress,
  encodeProgress,
  type DecodeResult,
} from "./progress-codec";
import {
  clearSession,
  createSession,
  loadSession,
  saveSession,
  summarizeSession,
} from "./session";
import type {
  Answer,
  FormId,
  MmpiData,
  Respondent,
  SessionSummary,
  TestSession,
} from "./types";

export interface ControllerState {
  session: TestSession | null;
  summary: SessionSummary | null;
  storageError: string | null;
}

export function createTestController(data: MmpiData) {
  const state = writable<ControllerState>({
    session: null,
    summary: null,
    storageError: null,
  });
  let current: TestSession | null = null;

  function publish(
    session: TestSession | null,
    storageError: string | null = null,
  ) {
    current = session;
    state.set({
      session,
      summary: session ? summarizeSession(session) : null,
      storageError,
    });
  }

  function persist(session: TestSession) {
    try {
      saveSession(session);
      publish(session);
    } catch {
      publish(session, "无法写入浏览器存储，请立即导出进度码。");
    }
  }

  function update(changes: Partial<TestSession>) {
    if (!current) return;
    persist({ ...current, updatedAt: Date.now(), ...changes });
  }

  return {
    state,
    initialize() {
      publish(loadSession(data));
    },
    start(formId: FormId, respondent: Respondent) {
      persist(createSession(data, formId, respondent));
    },
    answer(questionId: number, answer: Answer) {
      if (!current) return;
      const answers = [...current.answers];
      answers[questionId - 1] = answer;
      const nextQuestionId = Math.min(questionId + 1, answers.length);
      update({
        answers,
        currentQuestionId: nextQuestionId,
        status: "active",
      });
    },
    moveTo(questionId: number) {
      if (!current || questionId < 1 || questionId > current.answers.length)
        return;
      update({ currentQuestionId: questionId });
    },
    complete() {
      update({ status: "completed" });
    },
    reopen() {
      update({ status: "active" });
    },
    discard() {
      clearSession();
      publish(null);
    },
    exportProgress(): string | null {
      return current ? encodeProgress(data, current) : null;
    },
    inspectImport(code: string): DecodeResult {
      return decodeProgress(data, code);
    },
    commitImport(session: TestSession) {
      persist(session);
    },
  };
}
