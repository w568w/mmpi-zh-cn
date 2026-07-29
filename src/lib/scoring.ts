import Decimal from "decimal.js";

import { getForm } from "./instrument";
import type {
  Gender,
  KeyedAnswer,
  MmpiData,
  NormGroup,
  ScaleDefinition,
  ScaleScore,
  ScoreDirection,
  ScoreReport,
  TestSession,
} from "./types";

function countKeys(
  keys: KeyedAnswer[],
  answers: TestSession["answers"],
): number {
  return keys.reduce((score, key) => {
    return score + (answers[key.question_id - 1] === key.answer ? 1 : 0);
  }, 0);
}

function rawScore(scale: ScaleDefinition, session: TestSession): number {
  const rule = scale.scoring;
  if (rule.method === "unanswered_count")
    return session.answers.filter((answer) => answer === null).length;
  if (rule.method === "gender_keyed_answers")
    return countKeys(
      rule.keys_by_gender[session.respondent.gender],
      session.answers,
    );
  return countKeys(rule.keys, session.answers);
}

function findNorm(data: MmpiData, gender: Gender, age: number): NormGroup {
  const norm = data.norms.find(
    (candidate) =>
      candidate.gender === gender &&
      age >= candidate.age_range.minimum &&
      age <= candidate.age_range.maximum,
  );
  if (!norm) throw new Error("年龄或性别没有对应常模");
  return norm;
}

function scoreDirection(
  scale: ScaleDefinition,
  gender: Gender,
): ScoreDirection {
  const direction =
    scale.standard_score_direction_by_gender?.[gender] ??
    scale.standard_score_direction;
  if (!direction) throw new Error(`量表 ${scale.id} 缺少标准分方向`);
  return direction;
}

function roundDecimal(value: Decimal, decimalPlaces: number): Decimal {
  return value.toDecimalPlaces(decimalPlaces, Decimal.ROUND_HALF_UP);
}

export function calculateScores(
  data: MmpiData,
  session: TestSession,
): ScoreReport {
  if (session.dataVersion !== data.data_version)
    throw new Error("测查进度与当前计分数据版本不一致");

  const form = getForm(data, session.formId);
  if (session.answers.length !== form.question_count)
    throw new Error("答案数量与题版不一致");

  const norm = findNorm(
    data,
    session.respondent.gender,
    session.respondent.age,
  );
  const scales = data.scales.filter((scale) =>
    form.scale_ids.includes(scale.id),
  );
  const rawScores = new Map(
    scales.map((scale) => [scale.id, rawScore(scale, session)]),
  );

  const results: ScaleScore[] = scales.map((scale) => {
    const raw = rawScores.get(scale.id);
    if (raw === undefined) throw new Error(`量表 ${scale.id} 缺少原始分`);

    let adjustment = new Decimal(0);
    if (scale.raw_score_adjustment) {
      const sourceScore = rawScores.get(
        scale.raw_score_adjustment.source_scale_id,
      );
      if (sourceScore === undefined)
        throw new Error(`量表 ${scale.id} 的修正来源不存在`);
      adjustment = new Decimal(sourceScore).times(
        scale.raw_score_adjustment.factor,
      );
      if (scale.raw_score_adjustment.rounding_decimal_places !== undefined) {
        adjustment = roundDecimal(
          adjustment,
          scale.raw_score_adjustment.rounding_decimal_places,
        );
      }
    }

    const adjusted = new Decimal(raw).plus(adjustment);
    const statistics = norm.statistics[scale.id];
    if (!statistics) throw new Error(`常模缺少量表 ${scale.id}`);

    const scaledDelta = roundDecimal(
      adjusted
        .minus(statistics.mean)
        .times(data.standard_score.scale)
        .dividedBy(statistics.standard_deviation),
      2,
    );
    const multiplier =
      scoreDirection(scale, session.respondent.gender) === "ascending" ? 1 : -1;
    const tScore = new Decimal(data.standard_score.center)
      .plus(scaledDelta.times(multiplier))
      .toNumber();

    return {
      label: scale.label,
      category: scale.category,
      rawScore: raw,
      adjustedRawScore: adjusted.toNumber(),
      adjustmentAmount: adjustment.toNumber(),
      tScore,
    };
  });

  return {
    formId: session.formId,
    respondent: session.respondent,
    unansweredCount: session.answers.filter((answer) => answer === null).length,
    normGroup: {
      minimumAge: norm.age_range.minimum,
      maximumAge: norm.age_range.maximum,
    },
    scales: results,
    dataVersion: data.data_version,
  };
}
