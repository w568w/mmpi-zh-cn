import rawInstrument from "../../data/generated/mmpi.zh-CN.v1.json";

import type { FormId, MmpiData } from "./types";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`问卷数据无效：${message}`);
}

export function validateInstrument(value: unknown): MmpiData {
  assert(typeof value === "object" && value !== null, "根节点不是对象");
  const data = value as MmpiData;
  assert(data.schema_version === 1, "不支持的结构版本");
  assert(/^\d{4}-\d{2}-\d{2}$/.test(data.data_version), "数据版本格式错误");
  assert(data.instrument?.id === "mmpi", "测查标识错误");
  assert(data.questions?.length === 566, "题目数量不是 566");
  assert(data.scales?.length === 19, "量表数量不是 19");
  assert(data.norms?.length === 8, "常模组数量不是 8");
  assert(data.standard_score?.method === "t_score", "标准分方法错误");
  assert(data.standard_score.center === 50, "T 分中心值错误");
  assert(data.standard_score.scale === 10, "T 分缩放值错误");

  data.questions.forEach((question, index) => {
    assert(question.id === index + 1, `第 ${index + 1} 道题编号错误`);
    assert(
      typeof question.text === "string" && question.text.length > 0,
      `第 ${index + 1} 道题为空`,
    );
  });

  for (const formId of ["399", "566"] as FormId[]) {
    const form = data.forms.find((candidate) => candidate.id === formId);
    assert(form, `缺少 ${formId} 题版`);
    assert(form.question_count === Number(formId), `${formId} 题版题数错误`);
  }

  const scaleIds = new Set(data.scales.map((scale) => scale.id));
  assert(scaleIds.size === data.scales.length, "量表标识重复");
  for (const scale of data.scales) {
    assert(scale.scoring, `量表 ${scale.id} 缺少计分规则`);
    const hasDirection =
      scale.standard_score_direction !== undefined ||
      scale.standard_score_direction_by_gender !== undefined;
    assert(hasDirection, `量表 ${scale.id} 缺少标准分方向`);
  }

  return data;
}

export const instrument = validateInstrument(rawInstrument);

export function getForm(data: MmpiData, formId: FormId) {
  const form = data.forms.find((candidate) => candidate.id === formId);
  if (!form) throw new Error(`未知题版：${formId}`);
  return form;
}
