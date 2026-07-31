export interface ScaleExplanation {
  name: string;
  description: string;
}

const explanations: Record<string, ScaleExplanation> = {
  Q: {
    name: "无法回答（Questions）",
    description:
      "未作答题目数量，用于判断结果是否可能因缺答过多而受影响。\n\n过高分数表明该问卷是随意填写的，或受试者存在阅读理解困难。",
  },
  L: {
    name: "说谎（Lie）",
    description:
      "反映以过度理想化、符合社会期待的方式呈现自己的倾向。\n\n过高表示受试者可能在问卷中有意隐瞒或美化自己的行为、态度和经历。",
  },
  F: {
    name: "诈病（或译作稀有回答，Infrequency）",
    description:
      "反映对一般人较少选择的项目的认可程度。\n\n过高表示受试者可能刻意夸大自己的痛苦（装病）或者正在随意作答，表现出不合作的态度。",
  },
  K: {
    name: "校正（Correction）",
    description:
      "反映较隐性的防御或低报困难倾向。\n\n过高表示受试者潜在地倾向于掩盖自己的困难或问题。与 L 量表不同，K 量表反映的自发的防御心理，而非故意撒谎。",
  },
  Hs: {
    name: "疑病（Hypochondriasis）",
    description:
      "反映对身体功能、健康状况和躯体不适的关注。\n\n过高表示受试者可能过度关注身体健康，且容易出现躯体化症状。",
  },
  D: {
    name: "抑郁（Depression）",
    description:
      "反映低落情绪、悲观、动力不足和生活不满等相关体验。\n\n过高表示受试者可能存在抑郁情绪或抑郁症状，极高的分数提示可能存在严重的临床抑郁症。",
  },
  Hy: {
    name: "癔症（Hysteria）",
    description:
      "反映在压力下以躯体不适表达困扰，以及回避承认心理或人际问题的倾向。\n\n过高表示受试者可能倾向于将心理困扰转化为躯体症状，或在面对压力和挫折时表现出回避和否认。",
  },
  Pd: {
    name: "精神病态偏离（Psychopathic Deviate）",
    description:
      "反映与社会规范、权威及亲密关系冲突相关的回答模式。\n\n较高的分数可能反映受试者在社会适应方面存在困难，例如反社会或明显的社会关系紧张。",
  },
  Mf: {
    name: "男子气—女子气（Masculinity-Femininity）",
    description:
      "反映与传统性别角色兴趣和态度相关的回答模式。\n\n该值取决于问卷开头选择的性别选项，越高的值代表越偏离传统观念下的性别角色期待。不代表性别认同或性取向。",
  },
  Pa: {
    name: "偏执（Paranoia）",
    description:
      "反映人际敏感、不信任、被针对感和僵化观念相关的回答模式。\n\n高分提示极度多疑、敌意、过度敏感、被害妄想等偏执倾向。",
  },
  Pt: {
    name: "精神衰弱（Psychasthenia）",
    description:
      "反映焦虑、反复担忧、强迫性思考、自我怀疑和紧张等相关体验。\n\n高分提示正在经历焦虑、紧张、烦躁和反复思考，出现强迫症状或精神衰弱倾向。",
  },
  Sc: {
    name: "精神分裂（Schizophrenia）",
    description:
      "反映思维或知觉异常感、疏离和现实感困扰相关的回答模式。\n\n较高的分数提示存在幻觉、妄想、思维混乱、现实脱离等症状。",
  },
  Ma: {
    name: "躁狂（Hypomania）",
    description:
      "反映精力或活动水平升高、兴奋、冲动和情绪高涨相关的回答模式。\n\n高分提示可能存在躁狂或轻躁狂症状，表现为冲突、思维奔逸、易怒等。",
  },
  Si: {
    name: "社会内向（Social Introversion）",
    description:
      "反映社交退缩、害羞、过度自我关注及独处偏好。\n\n较高的值提示社交回避，极高的值提示社交恐惧症的可能性。",
  },
  MAS: {
    name: "显性焦虑（Manifest Anxiety Scale）",
    description:
      "反映自述的焦虑、紧张、不安及相关躯体感受。\n\n高分者可能将自身所处环境视为威胁，在压力下难以调控情绪，且出现明显的焦虑体验。",
  },
  Dy: {
    name: "依赖性（Dependency）",
    description:
      "反映对支持与认可的需要、犹豫、自信不足和人际依赖相关的回答。\n\n高分者在独自面对生活挑战时感到力不从心、无助或不知所措，常常寻求他人的指导、认可和帮助做决定，并且可能难以忍受分离之苦，或内心深处怀有被拒绝/被抛弃的恐惧。",
  },
  Do: {
    name: "支配性（Dominance）",
    description:
      "反映在人际情境中的自信、主动性、影响力和承担领导角色的倾向。\n\n高分者通常乐于在群体中承担领导角色，勇于发言，并能克服人际交往或环境方面的障碍。但极高的分数有时也可能反映出傲慢、攻击性或支配他人的倾向。",
  },
  Re: {
    name: "社会责任（Responsibility）",
    description:
      "反映责任感、可靠性、对行为后果负责及遵守社会规范的倾向。\n\n高分者通常勇于承担自身行为的责任，重视社会规范和义务。",
  },
  Cn: {
    name: "控制力（Control）",
    description:
      "反映对困扰和冲动外在表现的控制能力。\n\n该项需结合临床量表结果查看。若临床得分高，则本项高分意味着受试者有能力将内心的冲突、焦虑或冲动压抑并隐蔽起来，不轻易在表面或行为上表现出来；若临床得分低，则本项高分意味着受试者可能沉默寡言、内向、不易动感情，对天真或固执己见的人缺乏耐心。",
  },
};

export function getScaleExplanation(label: string): ScaleExplanation {
  const explanation = explanations[label];
  if (!explanation) throw new Error(`缺少 ${label} 量表说明`);
  return explanation;
}
