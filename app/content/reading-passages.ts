export const readingErrorTags = [
  "vocabulary_access",
  "syntax_parsing",
  "reference_resolution",
  "discourse_logic",
  "evidence_location",
  "inference",
  "reading_speed",
] as const;

export type ReadingErrorTag = (typeof readingErrorTags)[number];

export const readingErrorTagLabels: Record<ReadingErrorTag, string> = {
  vocabulary_access: "词义提取困难",
  syntax_parsing: "句法解析困难",
  reference_resolution: "指代关系困难",
  discourse_logic: "篇章逻辑困难",
  evidence_location: "证据定位困难",
  inference: "推断困难",
  reading_speed: "阅读速度困难",
};

export type ReadingTask = {
  id: string;
  title: string;
  level: string;
  estimatedMinutes: number;
  sentences: Array<{ id: string; text: string }>;
  mainIdea: {
    promptZh: string;
    options: Array<{ id: string; textZh: string }>;
    correctId: string;
    hintZh: string;
  };
  evidence: {
    promptZh: string;
    correctSentenceId: string;
    hintZh: string;
  };
  sentence: {
    sentenceId: string;
    focus: "主干" | "从句" | "修饰关系" | "代词指代" | "转折" | "因果" | "条件关系";
    promptZh: string;
    options: Array<{ id: string; textZh: string }>;
    correctId: string;
    errorTag: ReadingErrorTag;
    explanationZh: string;
    naturalZh: string;
  };
  vocabulary: Array<{
    id: string;
    itemType: "word" | "phrase";
    word: string;
    meaningZh: string;
    definitionEn: string;
    example: string;
    exampleZh: string;
    usageNoteZh: string;
  }>;
};

export const readingTasks: ReadingTask[] = [
  {
    id: "micro-library-signs",
    title: "A quieter library without more rules",
    level: "CET-4 bridge",
    estimatedMinutes: 5,
    sentences: [
      {
        id: "s1",
        text: "A university library used to receive frequent complaints about noise near its group-study rooms.",
      },
      {
        id: "s2",
        text: "Staff first considered adding more warning signs, but students said the existing signs were easy to ignore.",
      },
      {
        id: "s3",
        text: "Instead, the library placed small floor markers that showed where quiet zones began and moved several chairs away from the doors.",
      },
      {
        id: "s4",
        text: "Complaints fell during the following month, even though the library had introduced no new penalties.",
      },
      {
        id: "s5",
        text: "The change suggests that making a boundary visible can sometimes guide behavior better than repeating a rule.",
      },
    ],
    mainIdea: {
      promptZh: "这段话主要在讲什么？",
      options: [
        { id: "a", textZh: "图书馆通过更清晰的空间提示改善了安静区域的使用。" },
        { id: "b", textZh: "学生要求图书馆取消所有关于噪音的规定。" },
        { id: "c", textZh: "图书馆因为处罚不足而关闭了小组学习室。" },
      ],
      correctId: "a",
      hintZh: "注意 but、instead 和最后一句，它们共同说明“原方案”和“真正有效的改变”。",
    },
    evidence: {
      promptZh: "点击一句最能证明“空间提示确实改善了情况”的英文证据。",
      correctSentenceId: "s4",
      hintZh: "寻找结果，而不是措施本身。哪一句写了改变之后发生了什么？",
    },
    sentence: {
      sentenceId: "s2",
      focus: "转折",
      promptZh: "这句话中，but 之后的信息在论证中起什么作用？",
      options: [
        { id: "a", textZh: "补充了更多警告牌的具体样式。" },
        { id: "b", textZh: "说明原本考虑的办法可能无效，为后面的新办法做铺垫。" },
        { id: "c", textZh: "证明学生完全反对安静区域。" },
      ],
      correctId: "b",
      errorTag: "discourse_logic",
      explanationZh: "主干是 Staff considered...，but 后面转向 students said...。后半句否定了原方案的效果，推动文章进入 instead 所引出的替代方案。",
      naturalZh: "工作人员最初考虑增加警示牌，但学生认为现有标识很容易被忽略。",
    },
    vocabulary: [
      {
        id: "visible-boundary",
        itemType: "phrase",
        word: "make a boundary visible",
        meaningZh: "让边界变得清晰可见",
        definitionEn: "to show clearly where one area or rule begins and another ends",
        example: "The floor markers make the quiet-zone boundary visible.",
        exampleZh: "地面标记让安静区域的边界清晰可见。",
        usageNoteZh: "这里的 visible 不只是“看得见”，还强调规则被具体呈现出来。",
      },
      {
        id: "introduce-penalty",
        itemType: "phrase",
        word: "introduce a penalty",
        meaningZh: "引入一项处罚措施",
        definitionEn: "to begin using a punishment for breaking a rule",
        example: "The library improved behavior without introducing a new penalty.",
        exampleZh: "图书馆没有引入新处罚，也改善了行为。",
        usageNoteZh: "introduce 可表示“开始采用制度或措施”，不只表示介绍某人。",
      },
    ],
  },
  {
    id: "micro-walking-meetings",
    title: "When a walk helps a meeting",
    level: "CET-4 bridge",
    estimatedMinutes: 5,
    sentences: [
      {
        id: "s1",
        text: "A small design team replaced one weekly office meeting with a twenty-minute walk around the block.",
      },
      {
        id: "s2",
        text: "The change was not intended to make decisions faster; its purpose was to help team members raise unfinished ideas without feeling that every comment had to be formal.",
      },
      {
        id: "s3",
        text: "Because no one used a laptop during the walk, the team recorded decisions only after returning to the office.",
      },
      {
        id: "s4",
        text: "This meant that the walking meeting worked best for exploring a problem, while detailed planning still required a table, a screen, and written notes.",
      },
      {
        id: "s5",
        text: "The team kept both formats and chose between them according to the kind of thinking each meeting required.",
      },
    ],
    mainIdea: {
      promptZh: "这段话主要在讲什么？",
      options: [
        { id: "a", textZh: "步行会议应该替代所有正式会议。" },
        { id: "b", textZh: "不同会议形式适合不同类型的思考任务。" },
        { id: "c", textZh: "团队使用电脑后，决策速度明显变快。" },
      ],
      correctId: "b",
      hintZh: "不要只看“走路”这个细节；留意 worked best for、while 和最后一句。",
    },
    evidence: {
      promptZh: "点击一句最能支持“团队根据任务选择会议形式”的英文证据。",
      correctSentenceId: "s5",
      hintZh: "寻找直接概括最终做法的一句，而不是过程中的局部现象。",
    },
    sentence: {
      sentenceId: "s2",
      focus: "主干",
      promptZh: "这句话最核心的对比是什么？",
      options: [
        { id: "a", textZh: "不是为了更快决策，而是为了更自由地提出未完成的想法。" },
        { id: "b", textZh: "不是为了散步，而是为了让每句话更正式。" },
        { id: "c", textZh: "不是每周开会，而是每天正式汇报。" },
      ],
      correctId: "a",
      errorTag: "syntax_parsing",
      explanationZh: "主干由 not intended to...; its purpose was to... 组成。后面的 without feeling... 修饰 raise unfinished ideas，说明为什么表达会更轻松。",
      naturalZh: "这个改变不是为了更快做决定，而是为了让成员能更自在地提出尚未成熟的想法。",
    },
    vocabulary: [
      {
        id: "unfinished-idea",
        itemType: "phrase",
        word: "an unfinished idea",
        meaningZh: "一个尚未成熟的想法",
        definitionEn: "an idea that is still being developed and is not ready as a final proposal",
        example: "The walk made it easier to share an unfinished idea.",
        exampleZh: "散步让分享尚未成熟的想法变得更容易。",
        usageNoteZh: "unfinished 在这里不是“没做完的作业”，而是想法仍在形成。",
      },
      {
        id: "according-to-kind",
        itemType: "phrase",
        word: "according to the kind of thinking required",
        meaningZh: "根据所需的思考类型",
        definitionEn: "based on the type of mental work a task needs",
        example: "Choose the format according to the kind of thinking required.",
        exampleZh: "根据所需的思考类型选择形式。",
        usageNoteZh: "according to 后面接判断依据；required 是过去分词，修饰 thinking。",
      },
    ],
  },
  {
    id: "micro-repair-cafe",
    title: "Repairing more than an object",
    level: "CET-4 bridge",
    estimatedMinutes: 5,
    sentences: [
      {
        id: "s1",
        text: "At a monthly repair café, volunteers help visitors fix small household objects instead of throwing them away.",
      },
      {
        id: "s2",
        text: "Visitors often arrive expecting an expert to repair an item for them, yet the volunteers usually ask the owner to take part in each step.",
      },
      {
        id: "s3",
        text: "This approach may take longer, but it gives people enough confidence to attempt simple repairs at home.",
      },
      {
        id: "s4",
        text: "One organizer says the café measures success not only by the number of objects saved, but also by whether visitors leave with a better understanding of how those objects work.",
      },
      {
        id: "s5",
        text: "In that sense, the event reduces waste while also passing practical knowledge from one person to another.",
      },
    ],
    mainIdea: {
      promptZh: "这段话主要在讲什么？",
      options: [
        { id: "a", textZh: "维修活动同时减少浪费并帮助参与者学会简单维修。" },
        { id: "b", textZh: "维修活动只看修好了多少物品。" },
        { id: "c", textZh: "志愿者认为所有家居物品都应该由专家维修。" },
      ],
      correctId: "a",
      hintZh: "最后两句在重新定义“成功”，注意 not only...but also... 和 while also...。",
    },
    evidence: {
      promptZh: "点击一句最能证明“活动也在传递知识”的英文证据。",
      correctSentenceId: "s5",
      hintZh: "寻找直接出现 knowledge 的结果句。",
    },
    sentence: {
      sentenceId: "s4",
      focus: "修饰关系",
      promptZh: "whether visitors leave with... 这一部分在说明什么？",
      options: [
        { id: "a", textZh: "说明成功的第二个判断标准。" },
        { id: "b", textZh: "说明访客是否必须立刻离开。" },
        { id: "c", textZh: "说明志愿者修理物品的数量。" },
      ],
      correctId: "a",
      errorTag: "syntax_parsing",
      explanationZh: "主干是 One organizer says...；success 后面由 not only...but also... 并列两个衡量标准。whether 从句是第二个标准的具体内容。",
      naturalZh: "组织者认为，成功不仅看挽救了多少物品，也看访客离开时是否更理解这些物品的工作原理。",
    },
    vocabulary: [
      {
        id: "take-part-in-step",
        itemType: "phrase",
        word: "take part in each step",
        meaningZh: "参与每一个步骤",
        definitionEn: "to be actively involved throughout a process",
        example: "The owner takes part in each step of the repair.",
        exampleZh: "物品主人参与维修的每一个步骤。",
        usageNoteZh: "take part in 强调参与过程，不等于只在旁边观看。",
      },
      {
        id: "in-that-sense",
        itemType: "phrase",
        word: "in that sense",
        meaningZh: "从那个意义上说",
        definitionEn: "when understood in the way just described",
        example: "In that sense, the event is also a practical class.",
        exampleZh: "从这个意义上说，这个活动也是一堂实践课。",
        usageNoteZh: "用于承接前文的解释，再给出一个基于该解释的结论。",
      },
    ],
  },
];

export function getReadingTask(taskId: string) {
  return readingTasks.find((task) => task.id === taskId) ?? null;
}

export function serializeReadingTask(task: ReadingTask) {
  return {
    id: task.id,
    title: task.title,
    level: task.level,
    estimatedMinutes: task.estimatedMinutes,
    sentences: task.sentences,
    mainIdea: {
      promptZh: task.mainIdea.promptZh,
      options: task.mainIdea.options,
      hintZh: task.mainIdea.hintZh,
    },
    evidence: {
      promptZh: task.evidence.promptZh,
      hintZh: task.evidence.hintZh,
    },
    sentence: {
      text: task.sentences.find((sentence) => sentence.id === task.sentence.sentenceId)?.text ?? "",
      focus: task.sentence.focus,
      promptZh: task.sentence.promptZh,
      options: task.sentence.options,
    },
    vocabulary: task.vocabulary.map(({ id, itemType, word, meaningZh, definitionEn }) => ({
      id,
      itemType,
      word,
      meaningZh,
      definitionEn,
    })),
  };
}
