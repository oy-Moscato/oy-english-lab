"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import {
  readingErrorTagLabels,
  readingErrorTags,
  type ReadingErrorTag,
} from "./content/reading-passages";

type LearningFocus = {
  domain: "reading";
  title: string;
  reason: string;
  nextAction: string;
  statuses: {
    reading: string;
    listening: string;
    writingTranslation: string;
  };
  evidenceSummary: {
    sampleCount: number;
    mainIdeaCorrect: number;
    evidenceCorrect: number;
    sentenceCorrect: number;
    medianDurationMs: number | null;
    insufficient: boolean;
  };
  prior: {
    source: "saved_snapshot" | "provided_initial_prior";
    examType: string;
    listeningRate: number;
    readingRate: number;
    writingTranslationRate: number;
  };
};

type ExamSnapshot = {
  id: string;
  examType: string;
  examDate: string | null;
  totalScore: number;
  listeningScore: number;
  readingScore: number;
  writingTranslationScore: number;
  createdAt: string;
};

type ReadingTask = {
  id: string;
  title: string;
  level: string;
  estimatedMinutes: number;
  sentences: Array<{ id: string; text: string }>;
  mainIdea: {
    promptZh: string;
    options: Array<{ id: string; textZh: string }>;
    hintZh: string;
  };
  evidence: { promptZh: string; hintZh: string };
  sentence: {
    text: string;
    focus: string;
    promptZh: string;
    options: Array<{ id: string; textZh: string }>;
  };
  vocabulary: Array<{
    id: string;
    itemType: "word" | "phrase";
    word: string;
    meaningZh: string;
    definitionEn: string;
  }>;
};

type ReadingResult = {
  persisted: boolean;
  vocabularyAdded: string[];
  correctness: {
    mainIdea: boolean;
    evidence: boolean;
    sentenceAnalysis: boolean;
    secondPass: boolean;
  };
  errorTags: ReadingErrorTag[];
  feedback: {
    summary: string;
    interpretation: string;
    nextAction: string;
    sentenceExplanationZh: string;
    sentenceNaturalZh: string;
  };
};

async function readJson<T>(response: Response): Promise<T> {
  const body = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(body.error ?? "请求没有完成");
  return body;
}

function signInPath() {
  return "/signin-with-chatgpt?return_to=%2F%23reading";
}

export function LearningFocusCard({
  focus,
  authenticated,
  onStart,
}: {
  focus: LearningFocus | null;
  authenticated: boolean;
  onStart: () => void;
}) {
  const current = focus ?? {
    title: "阅读理解",
    reason: "正在读取你的真实学习证据…",
    nextAction: "完成 1 个短阅读闭环。",
    statuses: { reading: "重点提升", listening: "保持", writingTranslation: "保持" },
    evidenceSummary: { sampleCount: 0, insufficient: true },
    prior: { source: "provided_initial_prior" },
  };

  return (
    <article className="focus-card p2-focus-card">
      <div className="focus-card-top">
        <div>
          <p className="p2-kicker">当前学习重点</p>
          <h2>{current.title}</h2>
        </div>
        <div className="focus-icon" aria-hidden="true">R</div>
      </div>
      <p className="focus-description p2-focus-reason">{current.reason}</p>
      <div className="p2-domain-status" aria-label="各能力域当前安排">
        <span><b>阅读</b>{current.statuses.reading}</span>
        <span><b>听力</b>{current.statuses.listening}</span>
        <span><b>写译</b>{current.statuses.writingTranslation}</span>
      </div>
      <button className="primary-button p2-focus-action" onClick={onStart} type="button">
        开始 1 次短阅读 <span>↗</span>
      </button>
      <div className="focus-footer">
        <span>{current.prior.source === "saved_snapshot" ? "已保存的 CET-4 快照" : "当前提供的 CET-4 初始先验"}</span>
        <span className="green-status"><i />{authenticated ? "真实数据" : "登录后持续校准"}</span>
      </div>
    </article>
  );
}

export function DiagnosticSnapshotPanel({
  authenticated,
  latestSnapshot,
  onSaved,
}: {
  authenticated: boolean;
  latestSnapshot: ExamSnapshot | null;
  onSaved: () => Promise<void>;
}) {
  const [open, setOpen] = useState(!latestSnapshot);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function saveSnapshot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!authenticated) return;
    setBusy(true);
    setMessage("");
    try {
      const form = new FormData(event.currentTarget);
      const response = await fetch("/api/exam-snapshots", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          examType: form.get("examType"),
          examDate: form.get("examDate") || null,
          totalScore: Number(form.get("totalScore")),
          listeningScore: Number(form.get("listeningScore")),
          readingScore: Number(form.get("readingScore")),
          writingTranslationScore: Number(form.get("writingTranslationScore")),
        }),
      });
      await readJson(response);
      await onSaved();
      setMessage("成绩快照已保存；以后可以继续添加新的考试记录。");
      setOpen(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "成绩保存失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel p2-snapshot-panel" aria-labelledby="diagnostic-heading">
      <div className="p2-panel-heading">
        <div>
          <p className="p2-kicker">P2.0 · 诊断快照</p>
          <h3 id="diagnostic-heading">CET-4 只是初始先验，不是永久能力标签</h3>
        </div>
        {latestSnapshot && (
          <button className="secondary-button" onClick={() => setOpen((value) => !value)} type="button">
            {open ? "收起" : "添加新快照"}
          </button>
        )}
      </div>
      {latestSnapshot ? (
        <div className="p2-score-summary">
          <span><b>{latestSnapshot.totalScore}</b>总分</span>
          <span><b>{latestSnapshot.listeningScore}</b>听力 / 248.5</span>
          <span className="priority"><b>{latestSnapshot.readingScore}</b>阅读 / 248.5</span>
          <span><b>{latestSnapshot.writingTranslationScore}</b>写译 / 213</span>
        </div>
      ) : (
        <p className="p2-prior-note">当前待保存输入：总分 398；听力 163；阅读 96；写译 139。系统先提高阅读优先级，后续短阅读数据会修正这个判断。</p>
      )}
      {open && (
        authenticated ? (
          <form className="p2-snapshot-form" onSubmit={saveSnapshot}>
            <label>考试类型<select name="examType" defaultValue="cet4"><option value="cet4">CET-4</option><option value="cet6">CET-6</option><option value="toefl">TOEFL</option><option value="ielts">IELTS</option><option value="custom">其他</option></select></label>
            <label>考试日期（可不填）<input name="examDate" type="date" /></label>
            <label>总分<input name="totalScore" type="number" min="0" step="0.5" defaultValue="398" required /></label>
            <label>听力<input name="listeningScore" type="number" min="0" step="0.5" defaultValue="163" required /></label>
            <label>阅读<input name="readingScore" type="number" min="0" step="0.5" defaultValue="96" required /></label>
            <label>写作与翻译<input name="writingTranslationScore" type="number" min="0" step="0.5" defaultValue="139" required /></label>
            <button className="primary-button" disabled={busy} type="submit">{busy ? "正在保存…" : "保存成绩快照"}</button>
          </form>
        ) : (
          <div className="p2-signin-callout"><span>登录后可保存多次成绩，并跨设备校准学习重点。</span><a className="primary-button" href={signInPath()}>使用 ChatGPT 登录 ↗</a></div>
        )
      )}
      {message && <p className="p2-inline-message" role="status">{message}</p>}
    </section>
  );
}

type ReadingStep = "intro" | "main" | "evidence" | "sentence" | "attribution" | "feedback";

export function ReadingMicroLoop({
  authenticated,
  onCompleted,
}: {
  authenticated: boolean;
  onCompleted: () => Promise<void>;
}) {
  const [task, setTask] = useState<ReadingTask | null>(null);
  const [step, setStep] = useState<ReadingStep>("intro");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [mainAnswer, setMainAnswer] = useState("");
  const [evidenceAnswer, setEvidenceAnswer] = useState("");
  const [sentenceAnswer, setSentenceAnswer] = useState("");
  const [secondPassAnswer, setSecondPassAnswer] = useState("");
  const [selfTags, setSelfTags] = useState<ReadingErrorTag[]>([]);
  const [selectedVocabulary, setSelectedVocabulary] = useState<string[]>([]);
  const [hints, setHints] = useState({ mainIdea: false, evidence: false, sentence: false });
  const [durations, setDurations] = useState({ mainIdea: 0, evidence: 0, sentence: 0 });
  const [result, setResult] = useState<ReadingResult | null>(null);
  const startedAtRef = useRef(0);
  const stepStartedAtRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/reading/session", { cache: "no-store" });
        const body = await readJson<{ task: ReadingTask }>(response);
        if (!cancelled) setTask(body.task);
      } catch (loadError) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : "短阅读加载失败");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  function begin() {
    const now = Date.now();
    startedAtRef.current = now;
    stepStartedAtRef.current = now;
    setStep("main");
    setError("");
  }

  function moveFromMain() {
    if (!mainAnswer) return setError("先完成主旨判断。");
    const now = Date.now();
    setDurations((current) => ({ ...current, mainIdea: now - stepStartedAtRef.current }));
    stepStartedAtRef.current = now;
    setError("");
    setStep("evidence");
  }

  function moveFromEvidence() {
    if (!evidenceAnswer) return setError("请点击一句英文证据。");
    const now = Date.now();
    setDurations((current) => ({ ...current, evidence: now - stepStartedAtRef.current }));
    stepStartedAtRef.current = now;
    setError("");
    setStep("sentence");
  }

  function moveFromSentence() {
    if (!sentenceAnswer) return setError("先完成这一个句子重点。");
    const now = Date.now();
    setDurations((current) => ({ ...current, sentence: now - stepStartedAtRef.current }));
    stepStartedAtRef.current = now;
    setError("");
    setStep("attribution");
  }

  function toggleTag(tag: ReadingErrorTag) {
    setSelfTags((current) => current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag].slice(0, 4));
  }

  function toggleVocabulary(id: string) {
    setSelectedVocabulary((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= 2) return current;
      return [...current, id];
    });
  }

  async function finish() {
    if (!task || !secondPassAnswer) return setError("二次阅读后，再完成一次主旨判断。");
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/reading/attempt", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          passageId: task.id,
          mainIdeaOptionId: mainAnswer,
          evidenceSentenceId: evidenceAnswer,
          sentenceOptionId: sentenceAnswer,
          secondPassOptionId: secondPassAnswer,
          durationMs: Date.now() - startedAtRef.current,
          mainIdeaDurationMs: durations.mainIdea,
          evidenceDurationMs: durations.evidence,
          sentenceDurationMs: durations.sentence,
          hintUsage: hints,
          selfErrorTags: selfTags,
          vocabularySelected: selectedVocabulary,
        }),
      });
      const body = await readJson<ReadingResult>(response);
      setResult(body);
      setStep("feedback");
      if (body.persisted) await onCompleted();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "阅读记录保存失败");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <section className="panel p2-reading-shell" id="reading"><p>正在准备短阅读…</p></section>;
  if (!task) return <section className="panel p2-reading-shell" id="reading"><p role="alert">{error || "短阅读暂时不可用"}</p></section>;

  const stepIndex = { intro: 0, main: 1, evidence: 2, sentence: 3, attribution: 4, feedback: 5 }[step];

  return (
    <section className="p2-reading-section" id="reading" aria-labelledby="reading-heading">
      <div className="section-heading section-heading-wide p2-reading-heading">
        <div><p className="p2-kicker">P2.1 · READING MICRO-LOOP</p><h2 id="reading-heading">短阅读诊断闭环</h2></div>
        <span className="p2-step-count">{step === "intro" ? "准备" : `${Math.min(stepIndex, 5)} / 5`}</span>
      </div>
      <div className="p2-step-track" aria-label="阅读进度"><span style={{ width: `${(stepIndex / 5) * 100}%` }} /></div>

      {step === "intro" && (
        <article className="panel p2-reading-shell p2-intro">
          <div><span className="p2-task-level">{task.level} · 约 {task.estimatedMinutes} 分钟</span><h3>{task.title}</h3></div>
          <p>英文正文保持英文。先独立阅读，不显示全文翻译，也不会提前解释所有生词。</p>
          <ol><li>判断主旨</li><li>点击真正的英文证据</li><li>拆一条关键句</li><li>选择错因和最多 2 个高价值词块</li><li>二次阅读并查看中文诊断</li></ol>
          <button className="primary-button p2-large-button" onClick={begin} type="button">开始首次阅读 <span>↗</span></button>
        </article>
      )}

      {(step === "main" || step === "evidence" || step === "attribution") && (
        <article className="panel p2-passage-card">
          <div className="p2-passage-meta"><span>{task.title}</span><b>English target</b></div>
          <div className="p2-passage" lang="en">
            {task.sentences.map((sentence) => step === "evidence" ? (
              <button className={evidenceAnswer === sentence.id ? "selected" : ""} key={sentence.id} onClick={() => setEvidenceAnswer(sentence.id)} type="button">
                <span>{sentence.id.toUpperCase()}</span>{sentence.text}
              </button>
            ) : <p key={sentence.id}><span>{sentence.id.toUpperCase()}</span>{sentence.text}</p>)}
          </div>
        </article>
      )}

      {step === "main" && (
        <article className="panel p2-question-card">
          <p className="p2-step-label">STEP 1 · 首次阅读与主旨</p><h3>{task.mainIdea.promptZh}</h3>
          <div className="p2-option-list">{task.mainIdea.options.map((option) => <button className={mainAnswer === option.id ? "selected" : ""} key={option.id} onClick={() => setMainAnswer(option.id)} type="button"><b>{option.id.toUpperCase()}</b><span>{option.textZh}</span></button>)}</div>
          <button className="p2-hint-button" onClick={() => setHints((current) => ({ ...current, mainIdea: true }))} type="button">需要一点策略提示</button>
          {hints.mainIdea && <p className="p2-hint">{task.mainIdea.hintZh}</p>}
          <button className="primary-button p2-large-button" onClick={moveFromMain} type="button">提交主旨判断</button>
        </article>
      )}

      {step === "evidence" && (
        <article className="panel p2-question-card">
          <p className="p2-step-label">STEP 2 · 证据定位</p><h3>{task.evidence.promptZh}</h3><p>直接点击上方英文中的一句。猜对主旨不等于找到了证据。</p>
          <button className="p2-hint-button" onClick={() => setHints((current) => ({ ...current, evidence: true }))} type="button">提示我该找哪类信息</button>
          {hints.evidence && <p className="p2-hint">{task.evidence.hintZh}</p>}
          <button className="primary-button p2-large-button" onClick={moveFromEvidence} type="button">确认这句证据</button>
        </article>
      )}

      {step === "sentence" && (
        <article className="panel p2-question-card p2-sentence-card">
          <p className="p2-step-label">STEP 3 · 句子拆解：{task.sentence.focus}</p>
          <blockquote lang="en">{task.sentence.text}</blockquote>
          <h3>{task.sentence.promptZh}</h3>
          <div className="p2-option-list">{task.sentence.options.map((option) => <button className={sentenceAnswer === option.id ? "selected" : ""} key={option.id} onClick={() => setSentenceAnswer(option.id)} type="button"><b>{option.id.toUpperCase()}</b><span>{option.textZh}</span></button>)}</div>
          <button className="p2-hint-button" onClick={() => setHints((current) => ({ ...current, sentence: true }))} type="button">给我一个拆句方向</button>
          {hints.sentence && <p className="p2-hint">先找主干，再看连接词或修饰块如何改变主干；本次只判断“{task.sentence.focus}”。</p>}
          <button className="primary-button p2-large-button" onClick={moveFromSentence} type="button">完成句子判断</button>
        </article>
      )}

      {step === "attribution" && (
        <article className="panel p2-question-card p2-attribution-card">
          <p className="p2-step-label">STEP 4 · 错因归类与二次阅读</p>
          <h3>刚才哪里最费力？可以多选，也可以不选。</h3>
          <div className="p2-tag-grid">{readingErrorTags.map((tag) => <button className={selfTags.includes(tag) ? "selected" : ""} key={tag} onClick={() => toggleTag(tag)} type="button">{readingErrorTagLabels[tag]}</button>)}</div>
          <div className="p2-vocab-picks"><h4>最多加入 2 个高价值词 / chunk</h4>{task.vocabulary.map((item) => <button className={selectedVocabulary.includes(item.id) ? "selected" : ""} key={item.id} onClick={() => toggleVocabulary(item.id)} type="button"><span>{item.itemType === "phrase" ? "chunk" : "word"}</span><strong>{item.word}</strong><small>{item.meaningZh}</small></button>)}</div>
          <div className="p2-second-pass"><h4>快速再读后，再判断一次主旨</h4><p>这次不重新计分成“能力值”，只记录二次理解是否修正。</p><div className="p2-option-list">{task.mainIdea.options.map((option) => <button className={secondPassAnswer === option.id ? "selected" : ""} key={option.id} onClick={() => setSecondPassAnswer(option.id)} type="button"><b>{option.id.toUpperCase()}</b><span>{option.textZh}</span></button>)}</div></div>
          <button className="primary-button p2-large-button" disabled={busy} onClick={() => void finish()} type="button">{busy ? "正在生成诊断…" : "查看诊断反馈并保存"}</button>
        </article>
      )}

      {step === "feedback" && result && (
        <article className="panel p2-feedback-card">
          <p className="p2-step-label">STEP 5 · 本次中文诊断</p><h3>{result.feedback.summary}</h3><p className="p2-feedback-main">{result.feedback.interpretation}</p>
          <div className="p2-result-grid"><span className={result.correctness.mainIdea ? "pass" : "retry"}><b>{result.correctness.mainIdea ? "✓" : "→"}</b>主旨判断</span><span className={result.correctness.evidence ? "pass" : "retry"}><b>{result.correctness.evidence ? "✓" : "→"}</b>证据定位</span><span className={result.correctness.sentenceAnalysis ? "pass" : "retry"}><b>{result.correctness.sentenceAnalysis ? "✓" : "→"}</b>句子拆解</span><span className={result.correctness.secondPass ? "pass" : "retry"}><b>{result.correctness.secondPass ? "✓" : "→"}</b>二次阅读</span></div>
          <div className="p2-breakdown"><span>关键句怎么拆</span><p>{result.feedback.sentenceExplanationZh}</p><small>{result.feedback.sentenceNaturalZh}</small></div>
          {result.errorTags.length > 0 && <div className="p2-result-tags"><span>本次待观察证据</span>{result.errorTags.map((tag) => <em key={tag}>{readingErrorTagLabels[tag]}</em>)}</div>}
          <p className="p2-next-action"><b>下一步：</b>{result.feedback.nextAction}</p>
          {result.vocabularyAdded.length > 0 && <p className="p2-vocab-added">已进入现有词库与双轨复习：{result.vocabularyAdded.join("、")}</p>}
          {!result.persisted && <p className="p2-guest-note">本次访客体验已完整计分，但没有写入学习历史。登录后会跨设备保存，并用于调整 Dashboard 优先级。</p>}
          <div className="p2-feedback-actions"><button className="secondary-button" onClick={() => document.getElementById("review")?.scrollIntoView({ behavior: "smooth" })} type="button">去双向复习</button>{!authenticated && <a className="primary-button" href={signInPath()}>登录并保存后续证据 ↗</a>}</div>
        </article>
      )}

      {error && <p className="p2-error" role="alert">{error}</p>}
    </section>
  );
}
