import CRC32 from "crc-32";

import { getForm } from "./instrument";
import type { Answer, MmpiData, TestSession } from "./types";

const PREFIX = "MMPI1.";
const MAGIC = [0x4d, 0x4d, 0x50, 0x49];
const CODEC_VERSION = 1;
const HEADER_LENGTH = 18;
const CHECKSUM_LENGTH = 4;
const FORM_IDS = ["399", "566"] as const;
const GENDERS = ["male", "female"] as const;
const ANSWERS = [null, 0, 1] as const;

export type DecodeErrorCode =
  | "invalid-prefix"
  | "invalid-base64url"
  | "invalid-magic"
  | "unsupported-version"
  | "data-version-mismatch"
  | "length-mismatch"
  | "checksum-mismatch"
  | "invalid-field";

export type DecodeResult =
  { ok: true; session: TestSession } | { ok: false; reason: DecodeErrorCode };

function dataVersionNumber(dataVersion: string): number {
  const compact = dataVersion.replaceAll("-", "");
  if (!/^\d{8}$/.test(compact)) throw new Error("数据版本无法编码");
  return Number(compact);
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/u, "");
}

function decodeBase64Url(value: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/u.test(value)) return null;
  const base64 = value.replaceAll("-", "+").replaceAll("_", "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  try {
    return Uint8Array.from(atob(padded), (character) =>
      character.charCodeAt(0),
    );
  } catch {
    return null;
  }
}

function answerCode(answer: Answer): number {
  return answer === null ? 0 : answer + 1;
}

export function encodeProgress(data: MmpiData, session: TestSession): string {
  const form = getForm(data, session.formId);
  if (session.answers.length !== form.question_count)
    throw new Error("答案数量与题版不一致");
  const answerBytes = Math.ceil(form.question_count / 4);
  const bytes = new Uint8Array(HEADER_LENGTH + answerBytes + CHECKSUM_LENGTH);
  bytes.set(MAGIC, 0);
  bytes[4] = CODEC_VERSION;
  const view = new DataView(bytes.buffer);
  view.setUint32(5, dataVersionNumber(data.data_version));
  bytes[9] = session.formId === "399" ? 0 : 1;
  bytes[10] = session.respondent.gender === "male" ? 0 : 1;
  bytes[11] = session.respondent.age;
  view.setUint16(12, session.currentQuestionId);
  view.setUint32(14, Math.floor(session.updatedAt / 1000));

  session.answers.forEach((answer, index) => {
    const byteIndex = HEADER_LENGTH + Math.floor(index / 4);
    const shift = (index % 4) * 2;
    bytes[byteIndex] |= answerCode(answer) << shift;
  });

  const checksumOffset = bytes.length - CHECKSUM_LENGTH;
  const checksum = CRC32.buf(bytes.subarray(0, checksumOffset)) >>> 0;
  view.setUint32(checksumOffset, checksum);
  return PREFIX + encodeBase64Url(bytes);
}

export function decodeProgress(data: MmpiData, input: string): DecodeResult {
  const normalized = input.trim();
  if (!normalized.startsWith(PREFIX))
    return { ok: false, reason: "invalid-prefix" };
  const bytes = decodeBase64Url(normalized.slice(PREFIX.length));
  if (!bytes) return { ok: false, reason: "invalid-base64url" };
  if (bytes.length < HEADER_LENGTH + CHECKSUM_LENGTH)
    return { ok: false, reason: "length-mismatch" };
  if (!MAGIC.every((byte, index) => bytes[index] === byte))
    return { ok: false, reason: "invalid-magic" };
  if (bytes[4] !== CODEC_VERSION)
    return { ok: false, reason: "unsupported-version" };

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(5) !== dataVersionNumber(data.data_version))
    return { ok: false, reason: "data-version-mismatch" };

  const formId = FORM_IDS[bytes[9]];
  const gender = GENDERS[bytes[10]];
  if (!formId || !gender) return { ok: false, reason: "invalid-field" };
  const form = getForm(data, formId);
  const expectedLength =
    HEADER_LENGTH + Math.ceil(form.question_count / 4) + CHECKSUM_LENGTH;
  if (bytes.length !== expectedLength)
    return { ok: false, reason: "length-mismatch" };

  const checksumOffset = bytes.length - CHECKSUM_LENGTH;
  const actualChecksum = CRC32.buf(bytes.subarray(0, checksumOffset)) >>> 0;
  if (view.getUint32(checksumOffset) !== actualChecksum)
    return { ok: false, reason: "checksum-mismatch" };

  const age = bytes[11];
  const currentQuestionId = view.getUint16(12);
  if (
    age < 16 ||
    age > 55 ||
    currentQuestionId < 1 ||
    currentQuestionId > form.question_count
  )
    return { ok: false, reason: "invalid-field" };

  const answers: Answer[] = [];
  for (let index = 0; index < form.question_count; index += 1) {
    const byte = bytes[HEADER_LENGTH + Math.floor(index / 4)];
    const answer = ANSWERS[(byte >> ((index % 4) * 2)) & 0b11];
    if (answer === undefined) return { ok: false, reason: "invalid-field" };
    answers.push(answer);
  }

  const updatedAt = view.getUint32(14) * 1000;
  return {
    ok: true,
    session: {
      storageVersion: 1,
      dataVersion: data.data_version,
      status: "active",
      formId,
      respondent: { age, gender },
      answers,
      currentQuestionId,
      updatedAt,
    },
  };
}
