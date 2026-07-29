export type FormId = "399" | "566";
export type Gender = "male" | "female";
export type Answer = 0 | 1 | null;
export type ScaleCategory = "validity" | "clinical" | "supplemental";
export type ScoreDirection = "ascending" | "descending";

export interface Question {
  id: number;
  text: string;
}

export interface FormDefinition {
  id: FormId;
  question_count: number;
  question_id_range: { minimum: number; maximum: number };
  scale_ids: string[];
}

export interface KeyedAnswer {
  question_id: number;
  answer: 0 | 1;
}

export type ScoringRule =
  | { method: "unanswered_count"; question_scope: "selected_form" }
  | { method: "keyed_answers"; keys: KeyedAnswer[] }
  | {
      method: "gender_keyed_answers";
      keys_by_gender: Record<Gender, KeyedAnswer[]>;
    };

export interface RawScoreAdjustment {
  method: "add_scaled_score";
  source_scale_id: string;
  factor: number;
  rounding_decimal_places?: number;
}

export interface ScaleDefinition {
  id: string;
  label: string;
  category: ScaleCategory;
  applicable_forms: FormId[];
  scoring: ScoringRule;
  standard_score_direction?: ScoreDirection;
  standard_score_direction_by_gender?: Record<Gender, ScoreDirection>;
  raw_score_adjustment?: RawScoreAdjustment;
}

export interface NormStatistics {
  mean: number;
  standard_deviation: number;
}

export interface NormGroup {
  gender: Gender;
  age_range: { minimum: number; maximum: number };
  statistics: Record<string, NormStatistics>;
}

export interface MmpiData {
  schema_version: number;
  data_version: string;
  instrument: {
    id: string;
    title: string;
    locale: string;
    supported_age_range: { minimum: number; maximum: number };
    respondent_fields: unknown[];
  };
  forms: FormDefinition[];
  questions: Question[];
  scales: ScaleDefinition[];
  standard_score: {
    method: "t_score";
    center: number;
    scale: number;
    calculation: Array<Record<string, unknown>>;
  };
  norms: NormGroup[];
}

export interface Respondent {
  age: number;
  gender: Gender;
}

export interface TestSession {
  storageVersion: 1;
  dataVersion: string;
  status: "active" | "completed";
  formId: FormId;
  respondent: Respondent;
  answers: Answer[];
  currentQuestionId: number;
  updatedAt: number;
}

export interface ScaleScore {
  label: string;
  category: ScaleCategory;
  rawScore: number;
  adjustedRawScore: number;
  adjustmentAmount: number;
  tScore: number;
}

export interface ScoreReport {
  formId: FormId;
  respondent: Respondent;
  unansweredCount: number;
  normGroup: { minimumAge: number; maximumAge: number };
  scales: ScaleScore[];
  dataVersion: string;
}

export interface SessionSummary {
  formId: FormId;
  answered: number;
  total: number;
  updatedAt: number;
}
