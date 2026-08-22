export type SpeakingPrompt = {
  id: string;
  scenarioZh: string;
  taskZh: string;
  targetEnglish: string;
  referenceAnswer: string;
  alternativeAnswers: string[];
  usageNoteZh: string;
  commonMistakeZh?: string;
};

export const speakingPrompts: SpeakingPrompt[] = [
  {
    id: "buying-time-in-a-meeting",
    scenarioZh: "你在会议中需要一点时间组织观点。",
    taskZh: "先用英语自然地争取几秒钟，再说出你的观点。不要逐字翻译中文。",
    targetEnglish: "Let me think that through for a second.",
    referenceAnswer: "Let me think that through for a second. I see two ways we could approach it.",
    alternativeAnswers: ["Give me a moment to put my thoughts together.", "Let me take a second to think about that."],
    usageNoteZh: "这是争取思考时间的自然表达，比直接说“I don't know”更有掌控感。",
    commonMistakeZh: "避免说成“Let me think it for a second”；这里通常用 think something through。",
  },
  {
    id: "acknowledge-a-different-view",
    scenarioZh: "同事提出了一个你之前没想到的角度。",
    taskZh: "先承认这个观点有道理，再说明它改变了你的思路。",
    targetEnglish: "That’s a fair point.",
    referenceAnswer: "That’s a fair point. I hadn’t considered it that way before.",
    alternativeAnswers: ["That’s a good point—I hadn’t looked at it that way.", "I see what you mean. That changes how I’m thinking about it."],
    usageNoteZh: "fair point 不是勉强同意，而是礼貌地承认对方的理由值得认真考虑。",
    commonMistakeZh: "不要只说“Yes, yes”；英语里需要把承认和你的反应连接起来。",
  },
  {
    id: "describe-adapting-to-new-work",
    scenarioZh: "朋友问你新项目进行得怎么样。",
    taskZh: "表达“还在适应，但正在变好”，语气要真实、积极而不过度夸张。",
    targetEnglish: "I’m still finding my feet, but I’m getting there.",
    referenceAnswer: "I’m still finding my feet, but I’m getting there. The workflow is starting to feel more natural.",
    alternativeAnswers: ["I’m still getting used to it, but I’m making progress.", "It’s a learning curve, but I’m starting to find my rhythm."],
    usageNoteZh: "find your feet 表示在新环境中逐渐适应并找到节奏。",
    commonMistakeZh: "不要把它直译成“find my foot”；这里是固定表达，feet 要用复数。",
  },
];

export function getDailySpeakingPrompt(date = new Date()) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const day = Math.floor((date.getTime() - start) / 86400000);
  return speakingPrompts[day % speakingPrompts.length];
}
