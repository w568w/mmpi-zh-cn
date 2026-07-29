import { getForm } from "./instrument";
import type {
  Answer,
  FormId,
  MmpiData,
  Respondent,
  SessionSummary,
  TestSession,
} from "./types";

const STORAGE_KEY = "mmpi-test/session/v1";

export function createSession(
  data: MmpiData,
  formId: FormId,
  respondent: Respondent,
): TestSession {
  const form = getForm(data, formId);
  const now = Date.now();
  return {
    storageVersion: 1,
    dataVersion: data.data_version,
    status: "active",
    formId,
    respondent,
    answers: Array<Answer>(form.question_count).fill(null),
    currentQuestionId: 1,
    updatedAt: now,
  };
}

export function validateSession(
  value: unknown,
  data: MmpiData,
): TestSession | null {
  if (typeof value !== "object" || value === null) return null;
  const session = value as TestSession;
  if (session.storageVersion !== 1 || session.dataVersion !== data.data_version)
    return null;
  if (session.formId !== "399" && session.formId !== "566") return null;
  const form = getForm(data, session.formId);
  if (
    !Array.isArray(session.answers) ||
    session.answers.length !== form.question_count
  )
    return null;
  if (
    !session.answers.every(
      (answer) => answer === null || answer === 0 || answer === 1,
    )
  )
    return null;
  if (
    !Number.isInteger(session.respondent?.age) ||
    session.respondent.age < 16 ||
    session.respondent.age > 55
  )
    return null;
  if (
    session.respondent.gender !== "male" &&
    session.respondent.gender !== "female"
  )
    return null;
  if (
    !Number.isInteger(session.currentQuestionId) ||
    session.currentQuestionId < 1 ||
    session.currentQuestionId > form.question_count
  )
    return null;
  return session;
}

export function loadSession(data: MmpiData): TestSession | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return validateSession(JSON.parse(raw), data);
  } catch {
    return null;
  }
}

export function saveSession(session: TestSession): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function summarizeSession(session: TestSession): SessionSummary {
  return {
    formId: session.formId,
    answered: session.answers.filter((answer) => answer !== null).length,
    total: session.answers.length,
    updatedAt: session.updatedAt,
  };
}
