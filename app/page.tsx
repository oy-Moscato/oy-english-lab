"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  DiagnosticSnapshotPanel,
  LearningFocusCard,
  ReadingMicroLoop,
} from "./p2-learning-loop";

type ReviewMode = "recognition" | "production";
type ReviewRating = "again" | "hard" | "good" | "easy";
type ScaffoldMode = "zh-heavy" | "bilingual" | "english-first";

type VocabularyItem = {
  id: string;
  itemType: "word" | "phrase";
  word: string;
  phonetic: string;
  meaning: string | null;
  meaningZh: string;
  definitionEn: string;
  example: string;
  exampleZh: string;
  partOfSpeech: string;
  usageNoteZh: string;
  cnPitfallZh: string | null;
  pronunciationTipZh: string | null;
  collocations: string[];
  notes: string;
  recognitionStage: number;
  recognitionNextReviewAt: string;
  productionStage: number;
  productionNextReviewAt: string;
};

type Metrics = {
  recognitionDue: number | null;
  productionDue: number | null;
  reviewedToday: number | null;
  speakingComplete: boolean;
  reflectionComplete: boolean;
  activityDays: string[];
};

type DashboardData = {
  authenticated: boolean;
  user: { displayName: string; email: string } | null;
  preferences: { scaffoldMode: ScaffoldMode; speechLocale: string };
  items: VocabularyItem[];
  metrics: Metrics;
  focus: {
    domain: "reading";
    title: string;
    reason: string;
    nextAction: string;
    statuses: { reading: string; listening: string; writingTranslation: string };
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
  latestSnapshot: {
    id: string;
    examType: string;
    examDate: string | null;
    totalScore: number;
    listeningScore: number;
    readingScore: number;
    writingTranslationScore: number;
    createdAt: string;
  } | null;
};

type SpeakingPrompt = {
  id: string;
  scenarioZh: string;
  taskZh: string;
  targetEnglish: string;
  referenceAnswer: string;
  alternativeAnswers: string[];
  usageNoteZh: string;
  commonMistakeZh?: string;
};

type SpeakingData = {
  authenticated: boolean;
  prompt: SpeakingPrompt;
  completedToday?: boolean;
};

const emptyMetrics: Metrics = {
  recognitionDue: null,
  productionDue: null,
  reviewedToday: null,
  speakingComplete: false,
  reflectionComplete: false,
  activityDays: [],
};

const EMPTY_ITEMS: VocabularyItem[] = [];

const navItems = [
  { label: "今日 Today", target: "today", icon: "⌂" },
  { label: "短阅读 Reading", target: "reading", icon: "R" },
  { label: "词库 Vocabulary", target: "vocabulary", icon: "◈" },
  { label: "双向复习 Review", target: "review", icon: "◒" },
  { label: "开口 Speaking", target: "speaking", icon: "◌" },
  { label: "笔记 Notes", target: "notes", icon: "▤" },
];

const scaffoldOptions: Array<{ value: ScaffoldMode; label: string; short: string; description: string }> = [
  { value: "zh-heavy", label: "中文辅助较多", short: "中文多", description: "先用中文抓住重点，再回到英语。" },
  { value: "bilingual", label: "双语", short: "双语", description: "中文提示和英语输入保持平衡。" },
  { value: "english-first", label: "English-first", short: "English", description: "尽量先用英语理解，必要时再看中文。" },
];

function getGreeting(hour: number) {
  if (hour < 12) return "早上好";
  if (hour < 18) return "下午好";
  return "晚上好";
}

function isDue(item: VocabularyItem, mode: ReviewMode) {
  const next = mode === "recognition" ? item.recognitionNextReviewAt : item.productionNextReviewAt;
  return next <= new Date().toISOString();
}

function signInPath() {
  return "/signin-with-chatgpt?return_to=%2F";
}

async function readJson<T>(response: Response): Promise<T> {
  const body = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(body.error ?? "请求没有完成");
  return body;
}

export default function Home() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [speaking, setSpeaking] = useState<SpeakingData | null>(null);
  const [note, setNote] = useState("");
  const [activeNav, setActiveNav] = useState("今日 Today");
  const [reviewMode, setReviewMode] = useState<ReviewMode>("recognition");
  const [reviewIndex, setReviewIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [productionAttempt, setProductionAttempt] = useState("");
  const [speakingAttempt, setSpeakingAttempt] = useState("");
  const [speakingReflection, setSpeakingReflection] = useState("");
  const [speakingRating, setSpeakingRating] = useState<number | null>(null);
  const [speakingRevealed, setSpeakingRevealed] = useState(false);
  const [speakingStarted, setSpeakingStarted] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);
  const [vocabularyFormOpen, setVocabularyFormOpen] = useState(false);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [greeting, setGreeting] = useState("你好");

  const items = dashboard?.items ?? EMPTY_ITEMS;
  const metrics = dashboard?.metrics ?? emptyMetrics;
  const scaffoldMode = dashboard?.preferences.scaffoldMode ?? "bilingual";
  const showChinese = scaffoldMode !== "english-first";
  const showExtraScaffold = scaffoldMode === "zh-heavy" || scaffoldMode === "bilingual";
  const dueItems = useMemo(() => items.filter((item) => isDue(item, reviewMode)), [items, reviewMode]);
  const reviewItem = dueItems[reviewIndex % Math.max(dueItems.length, 1)] ?? items[reviewIndex % Math.max(items.length, 1)];

  useEffect(() => {
    const greetingTimer = window.setTimeout(() => setGreeting(getGreeting(new Date().getHours())), 0);
    void loadWorkspace();
    return () => window.clearTimeout(greetingTimer);
  }, []);

  async function loadWorkspace() {
    setLoading(true);
    setError("");
    try {
      const [dashboardResponse, speakingResponse] = await Promise.all([
        fetch("/api/dashboard", { cache: "no-store" }),
        fetch("/api/speaking", { cache: "no-store" }),
      ]);
      const nextDashboard = await readJson<DashboardData>(dashboardResponse);
      const nextSpeaking = await readJson<SpeakingData>(speakingResponse);
      setDashboard(nextDashboard);
      setSpeaking(nextSpeaking);
      if (nextDashboard.authenticated) {
        const reflectionResponse = await fetch("/api/reflections", { cache: "no-store" });
        if (reflectionResponse.ok) {
          const reflectionBody = (await reflectionResponse.json()) as { reflections?: Array<{ dateKey: string; content: string }> };
          const current = reflectionBody.reflections?.find((entry) => entry.dateKey === new Date().toISOString().slice(0, 10));
          if (current) setNote(current.content);
        }
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "暂时无法加载学习空间");
    } finally {
      setLoading(false);
    }
  }

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  }

  function navigate(label: string, target: string) {
    setActiveNav(label);
    document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function selectReviewMode(nextMode: ReviewMode) {
    setReviewMode(nextMode);
    setReviewIndex(0);
    setRevealed(false);
    setProductionAttempt("");
  }

  async function updateScaffoldMode(nextMode: ScaffoldMode) {
    if (!dashboard?.authenticated) {
      notify("登录后才能跨设备保存辅助模式");
      return;
    }
    setDashboard((current) => current ? { ...current, preferences: { ...current.preferences, scaffoldMode: nextMode } } : current);
    try {
      const response = await fetch("/api/preferences", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ scaffoldMode: nextMode }) });
      await readJson(response);
      notify("辅助模式已同步到你的学习空间");
    } catch (updateError) {
      notify(updateError instanceof Error ? updateError.message : "偏好保存失败");
      await loadWorkspace();
    }
  }

  async function updateSpeechLocale(nextLocale: string) {
    if (!dashboard?.authenticated) {
      notify("登录后才能跨设备保存朗读口音");
      return;
    }
    setDashboard((current) => current ? { ...current, preferences: { ...current.preferences, speechLocale: nextLocale } } : current);
    try {
      const response = await fetch("/api/preferences", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ speechLocale: nextLocale }) });
      await readJson(response);
      notify("朗读口音已同步");
    } catch (updateError) {
      notify(updateError instanceof Error ? updateError.message : "朗读口音保存失败");
      await loadWorkspace();
    }
  }

  async function rateReview(rating: ReviewRating) {
    if (!dashboard?.authenticated) {
      notify("请先登录，复习记录才会跨设备保存");
      return;
    }
    if (!reviewItem) return;
    setBusy(true);
    try {
      const response = await fetch("/api/review", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ itemId: reviewItem.id, mode: reviewMode, rating }) });
      await readJson(response);
      setRevealed(false);
      setProductionAttempt("");
      setReviewIndex((index) => index + 1);
      await loadWorkspace();
      notify(reviewMode === "recognition" ? "理解轨已记录，继续下一张" : "输出轨已记录，继续下一张");
    } catch (reviewError) {
      notify(reviewError instanceof Error ? reviewError.message : "复习记录失败");
    } finally {
      setBusy(false);
    }
  }

  function revealProduction() {
    if (!productionAttempt.trim()) {
      notify("先写下你的英语表达，再查看目标答案");
      return;
    }
    setRevealed(true);
  }

  function speakText(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      notify("当前设备没有可用的朗读功能");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = dashboard?.preferences.speechLocale ?? "en-US";
    window.speechSynthesis.speak(utterance);
  }

  async function saveSpeaking() {
    if (!dashboard?.authenticated) {
      notify("请先登录，口语练习才会跨设备保存");
      return;
    }
    if (!speaking?.prompt || !speakingAttempt.trim() || !speakingRating) {
      notify("先完成一次英语尝试，并给自己一个难度评分");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/speaking", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ promptId: speaking.prompt.id, attempt: speakingAttempt, reflection: speakingReflection, selfRating: speakingRating }) });
      await readJson(response);
      setSpeaking((current) => current ? { ...current, completedToday: true } : current);
      await loadWorkspace();
      notify("今天的开口练习已保存");
    } catch (speakingError) {
      notify(speakingError instanceof Error ? speakingError.message : "口语练习保存失败");
    } finally {
      setBusy(false);
    }
  }

  async function saveNote() {
    if (!dashboard?.authenticated) {
      notify("请先登录，笔记才会跨设备保存");
      return;
    }
    if (!note.trim()) {
      notify("先写下一句你今天想表达的话");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/reflections", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ content: note }) });
      await readJson(response);
      setNoteSaved(true);
      await loadWorkspace();
      notify("今日复盘已保存");
      window.setTimeout(() => setNoteSaved(false), 1800);
    } catch (noteError) {
      notify(noteError instanceof Error ? noteError.message : "复盘保存失败");
    } finally {
      setBusy(false);
    }
  }

  async function addVocabulary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dashboard?.authenticated) {
      setFormError("登录后才能把新词汇加入你的个人词库。");
      return;
    }
    setFormError("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    setBusy(true);
    try {
      const response = await fetch("/api/vocabulary", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      await readJson(response);
      event.currentTarget.reset();
      setVocabularyFormOpen(false);
      await loadWorkspace();
      notify("新的词汇/表达已加入词库");
    } catch (addError) {
      setFormError(addError instanceof Error ? addError.message : "添加失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup"><div className="brand-mark">O</div><div><p className="brand-name">Oy English Lab</p><p className="brand-caption">给中文母语者的英语工作台</p></div></div>
        <div className="sidebar-label">学习空间 · Study space</div>
        <nav className="side-nav" aria-label="学习导航">
          {navItems.map((item) => <button className={`nav-item ${activeNav === item.label ? "active" : ""}`} key={item.target} onClick={() => navigate(item.label, item.target)} type="button"><span className="nav-icon" aria-hidden="true">{item.icon}</span><span>{item.label}</span>{item.target === "review" && <span className="nav-count">{metrics.recognitionDue === null ? "—" : (metrics.recognitionDue + (metrics.productionDue ?? 0))}</span>}</button>)}
        </nav>
        <div className="sidebar-spacer" />
        <div className="side-quote"><span className="quote-mark">“</span><p>先把想说的话说出来，再让英语慢慢变得顺手。</p><span className="quote-author">— your small, deliberate step</span></div>
        <div className="profile-chip"><div className="avatar">{dashboard?.user?.displayName?.slice(0, 2) ?? "oy"}</div><div><p className="profile-name">{dashboard?.user?.displayName ?? "Guest learner"}</p><p className="profile-level">{dashboard?.authenticated ? "已同步 · synced" : "登录后同步学习数据"}</p></div>{!dashboard?.authenticated && <a className="profile-link" href={signInPath()}>登录</a>}</div>
      </aside>

      <div className="main-column">
        <header className="topbar"><div className="mobile-brand"><div className="brand-mark small">O</div><span>Oy English Lab</span></div><div className="breadcrumb"><span>学习空间</span><span className="breadcrumb-slash">/</span><strong>{activeNav}</strong></div><div className="top-actions"><div className="scaffold-control" aria-label="中文辅助模式"><span className="mode-label">中文辅助</span><select value={scaffoldMode} onChange={(event) => void updateScaffoldMode(event.target.value as ScaffoldMode)} aria-label="选择中文辅助模式">{scaffoldOptions.map((option) => <option key={option.value} value={option.value}>{option.short}</option>)}</select></div><select className="locale-control" value={dashboard?.preferences.speechLocale ?? "en-US"} onChange={(event) => void updateSpeechLocale(event.target.value)} aria-label="选择朗读口音"><option value="en-US">US</option><option value="en-GB">UK</option></select>{dashboard?.authenticated ? <span className="sync-badge">● 已同步</span> : <a className="sign-in-link" href={signInPath()}>Sign in with ChatGPT ↗</a>}<div className="top-avatar">{dashboard?.user?.displayName?.slice(0, 2) ?? "oy"}</div></div></header>

        <div className="content-wrap">
          {loading && <div className="loading-banner">正在加载你的学习空间 · Loading your learning workspace…</div>}
          {error && <div className="error-banner" role="alert">{error}<button type="button" onClick={() => void loadWorkspace()}>重新加载</button></div>}

          <section className="hero-section" id="today"><div className="hero-copy"><p className="eyebrow">TODAY · PERSONAL ENGLISH LOOP</p><h1>{greeting}, <span>{dashboard?.user?.displayName?.split(/[ @]/)[0] ?? "oy"}.</span></h1><p className="hero-subtitle">今天先做最值得验证的一小步：一段短阅读、一次证据定位，再回到理解与输出复习。</p><div className="hero-actions"><button className="primary-button hero-button" onClick={() => navigate("短阅读 Reading", "reading")} type="button">开始短阅读 <span>↗</span></button><span className="hero-note">English is the target · 中文是脚手架</span></div></div><LearningFocusCard authenticated={Boolean(dashboard?.authenticated)} focus={dashboard?.focus ?? null} onStart={() => navigate("短阅读 Reading", "reading")} /></section>

          <section className="metrics-grid" aria-label="真实学习指标"><MetricCard icon="↔" value={metrics.recognitionDue === null ? "—" : String(metrics.recognitionDue)} label="理解待复习 · Recognition due" accent="coral" helper={dashboard?.authenticated ? "English → meaning / usage" : "登录后同步"} /><MetricCard icon="→" value={metrics.productionDue === null ? "—" : String(metrics.productionDue)} label="输出待复习 · Production due" accent="blue" helper={dashboard?.authenticated ? "中文意图 → English" : "登录后同步"} /><MetricCard icon="◌" value={metrics.speakingComplete ? "✓" : "—"} label="今日开口 · Speaking" accent="green" helper={metrics.speakingComplete ? "已完成一次情景练习" : "还没有完成记录"} /><MetricCard icon="✎" value={metrics.reflectionComplete ? "✓" : "—"} label="今日复盘 · Reflection" accent="gold" helper={metrics.reflectionComplete ? "今日笔记已保存" : "写一句就够"} /></section>

          <DiagnosticSnapshotPanel authenticated={Boolean(dashboard?.authenticated)} latestSnapshot={dashboard?.latestSnapshot ?? null} onSaved={loadWorkspace} />
          <ReadingMicroLoop authenticated={Boolean(dashboard?.authenticated)} onCompleted={loadWorkspace} />

          <section className="section-grid plan-grid"><div className="panel plan-panel"><div className="section-heading"><div><p className="card-kicker">THE LOOP · 学习闭环</p><h2>今天的四个入口</h2></div><span className="muted-meta">real activity only</span></div><div className="plan-list"><button className="plan-row" onClick={() => { selectReviewMode("recognition"); navigate("双向复习 Review", "review"); }} type="button"><span className="plan-number">01</span><span className="plan-main"><strong>理解 · Recognition</strong><small>先看英语，再抓住中文义和使用场景</small></span><span className="plan-time">English → meaning</span><span className="plan-state">→</span></button><button className="plan-row" onClick={() => { selectReviewMode("production"); navigate("双向复习 Review", "review"); }} type="button"><span className="plan-number">02</span><span className="plan-main"><strong>输出 · Production</strong><small>先根据中文意图说英语，答案之后再看</small></span><span className="plan-time">intent → English</span><span className="plan-state">→</span></button><button className="plan-row" onClick={() => navigate("开口 Speaking", "speaking")} type="button"><span className="plan-number">03</span><span className="plan-main"><strong>开口 · Speaking</strong><small>在一个小情景里完成真实英语表达</small></span><span className="plan-time">scenario</span><span className="plan-state">→</span></button><button className="plan-row" onClick={() => navigate("笔记 Notes", "notes")} type="button"><span className="plan-number">04</span><span className="plan-main"><strong>复盘 · Reflection</strong><small>记录今天真正想表达的一句话</small></span><span className="plan-time">one sentence</span><span className="plan-state">→</span></button></div></div><div className="panel week-panel"><div className="section-heading"><div><p className="card-kicker">CONSISTENCY · 连续性</p><h2>这周的真实活动</h2></div><span className="streak-badge">不制造 streak</span></div><div className="week-chart" aria-label="过去七天的学习活动"><WeekDots activityDays={metrics.activityDays} /></div><div className="week-summary"><strong>{dashboard?.authenticated ? `${metrics.activityDays.length} / 7 天有记录` : "— / 7 天"}</strong><span>{dashboard?.authenticated ? "记录行为，不猜测状态" : "登录后显示"}</span></div><div className="week-progress"><span style={{ width: dashboard?.authenticated ? `${Math.min(100, (metrics.activityDays.length / 7) * 100)}%` : "0%" }} /></div></div></section>

          <section className="section-heading section-heading-wide" id="review"><div><p className="card-kicker">FOCUS · 双向复习</p><h2>同一个表达，练两种能力</h2></div><span className="muted-meta">理解不等于输出 · recognition ≠ production</span></section><section className="review-layout"><div className="panel review-panel"><div className="track-switch" role="tablist" aria-label="选择复习轨道"><button className={reviewMode === "recognition" ? "selected" : ""} onClick={() => selectReviewMode("recognition")} type="button"><span>理解 Recognition</span><small>English → meaning</small></button><button className={reviewMode === "production" ? "selected" : ""} onClick={() => selectReviewMode("production")} type="button"><span>输出 Production</span><small>中文意图 → English</small></button></div>{reviewItem ? <div className={`review-card ${revealed ? "revealed" : ""}`}><div className="review-card-top"><span className="word-index">{reviewMode === "recognition" ? "UNDERSTAND · 理解" : "PRODUCE · 输出"}</span><span className="word-tag">{reviewItem.itemType === "phrase" ? "表达 / phrase" : reviewItem.partOfSpeech || "词汇 / word"}</span></div>{reviewMode === "recognition" ? <><h3>{reviewItem.word}</h3><p className="phonetic">{reviewItem.phonetic}</p><p className="prompt-line">先在脑中想：它在真实对话里会怎么用？</p></> : <><p className="intent-label">中文意图 · Chinese intent</p><h3 className="intent-text">{showChinese ? reviewItem.meaningZh : reviewItem.definitionEn}</h3><p className="prompt-line">不要逐字翻译；先写出你真正想说的英语。</p><textarea className="attempt-box" value={productionAttempt} onChange={(event) => setProductionAttempt(event.target.value)} placeholder="Type your English attempt…" aria-label="你的英语输出尝试" /></>}{!revealed && <button className="reveal-button large" onClick={reviewMode === "production" ? revealProduction : () => setRevealed(true)} type="button">{reviewMode === "production" ? "查看目标表达 · Reveal target" : showChinese ? "查看中文脚手架 · Reveal support" : "查看使用说明 · Reveal support"}<span>↗</span></button>}{revealed && <div className="answer-stack"><div className="target-answer"><span className="answer-label">TARGET · 目标表达</span><strong>{reviewItem.word}</strong></div>{showChinese && <div className="bilingual-answer"><strong>{reviewItem.meaningZh}</strong><span>{reviewItem.definitionEn}</span></div>}<div className="example-answer"><span>Example · 例句</span><p>{reviewItem.example}</p>{showExtraScaffold && <small>{reviewItem.exampleZh}</small>}</div>{showExtraScaffold && reviewItem.usageNoteZh && <div className="transfer-note"><strong>中文迁移提醒</strong><p>{reviewItem.usageNoteZh}</p>{reviewItem.cnPitfallZh && <small>{reviewItem.cnPitfallZh}</small>}</div>}{reviewItem.collocations.length > 0 && <div className="collocations"><span>Chunks / 搭配</span>{reviewItem.collocations.map((collocation) => <em key={collocation}>{collocation}</em>)}</div>}<div className="rating-row"><span>How did it feel? 这条掌握得怎样？</span>{(["again", "hard", "good", "easy"] as ReviewRating[]).map((rating) => <button disabled={busy} key={rating} onClick={() => void rateReview(rating)} type="button">{rating === "again" ? "再来 Again" : rating === "hard" ? "困难 Hard" : rating === "good" ? "可以 Good" : "轻松 Easy"}</button>)}</div></div>}</div> : <EmptyState authenticated={Boolean(dashboard?.authenticated)} title="这条轨道暂时没有待复习内容" description="你可以切换另一条轨道，或者向词库添加新的词汇/表达。" />}</div><aside className="panel queue-panel"><div className="queue-heading"><div><p className="card-kicker">QUEUE · 队列</p><h3>{reviewMode === "recognition" ? "理解队列" : "输出队列"}</h3></div><span className="queue-count">{dashboard?.authenticated ? dueItems.length : "—"}</span></div><div className="queue-list">{items.slice(0, 8).map((item) => <button className={`queue-row ${reviewItem?.id === item.id ? "current" : ""}`} key={item.id} onClick={() => { const nextIndex = dueItems.findIndex((dueItem) => dueItem.id === item.id); if (nextIndex >= 0) setReviewIndex(nextIndex); setRevealed(false); }} type="button"><span className="queue-status">{isDue(item, reviewMode) ? "•" : "○"}</span><span>{item.word}</span><small>{item.itemType === "phrase" ? "表达" : item.partOfSpeech || "词汇"}</small></button>)}</div><div className="queue-tip"><span aria-hidden="true">✧</span><p><strong>复习原则 · review rule</strong>理解和输出是两条不同的记忆路径；今天只练一条也算真实进展。</p></div></aside></section>

          <section className="section-heading section-heading-wide" id="vocabulary"><div><p className="card-kicker">LIBRARY · 词库</p><h2>词汇与表达 Vocabulary / Expressions</h2></div><button className="secondary-button" onClick={() => setVocabularyFormOpen((open) => !open)} type="button">{vocabularyFormOpen ? "关闭添加" : "＋ 添加表达"}</button></section>{vocabularyFormOpen && <form className="panel vocabulary-form" onSubmit={addVocabulary}><div><p className="card-kicker">YOUR ITEM · 你的词条</p><h3>添加一个你真正想用的表达</h3><p>不自动翻译，不猜测你的意思；中文义、英文定义和例句由你确认。</p></div><div className="form-grid"><label>类型<select name="itemType" defaultValue="word"><option value="word">词汇 · word</option><option value="phrase">表达 · phrase</option></select></label><label>English word / phrase<input name="word" required placeholder="e.g. set a boundary" /></label><label>中文核心义<input name="meaningZh" required placeholder="你想表达的中文意图" /></label><label>English definition<input name="definitionEn" required placeholder="A short definition in English" /></label><label>English example<input name="example" placeholder="Use it in a sentence." /></label><label>中文例句<input name="exampleZh" placeholder="这句话在中文里是什么意思？" /></label><label className="wide-field">中文使用说明<textarea name="usageNoteZh" placeholder="它和中文直觉有什么差异？" /></label></div>{formError && <p className="form-error">{formError}</p>}<div className="form-actions"><span>登录后才会保存到你的个人词库</span><button className="primary-button" disabled={busy} type="submit">保存词条 · Save</button></div></form>}<section className="library-grid">{items.map((item) => <article className="panel library-card" key={item.id}><div className="library-card-top"><span className="word-tag">{item.itemType === "phrase" ? "表达 / phrase" : "词汇 / word"}</span><span className="stage-pill">R{item.recognitionStage} · P{item.productionStage}</span></div><h3>{item.word}</h3><p className="phonetic">{item.phonetic}</p><strong className="meaning-zh">{item.meaningZh}</strong><p className="definition-en">{item.definitionEn}</p><div className="library-example"><p>{item.example}</p>{showChinese && <small>{item.exampleZh}</small>}</div>{showExtraScaffold && item.usageNoteZh && <p className="library-note">{item.usageNoteZh}</p>}</article>)}</section>

          <section className="section-heading section-heading-wide" id="speaking"><div><p className="card-kicker">FOCUS · 情景开口</p><h2>先说出来，再看参考答案</h2></div><span className="muted-meta">No speech scoring · 不做虚假的口语分数</span></section><section className="practice-grid"><article className="panel speaking-panel">{speaking?.prompt ? <><div className="phrase-top"><span className="phrase-label"><i /> DAILY SCENARIO · 今日情景</span><span className="phrase-count">{speaking.completedToday ? "COMPLETED · 已完成" : "OPEN · 待完成"}</span></div><p className="scenario-title">{speaking.prompt.scenarioZh}</p><p className="scenario-task">{speaking.prompt.taskZh}</p><div className="speaking-instruction"><span>01</span><strong>先开口 · Speak first</strong><small>可以先录音/朗读，也可以直接在下面写出你说过的版本。</small></div><textarea className="attempt-box speaking-attempt" value={speakingAttempt} onChange={(event) => { setSpeakingAttempt(event.target.value); setSpeakingStarted(true); }} placeholder="Write the English you tried to say…" aria-label="你的口语尝试" />{!speakingRevealed && <button className="reveal-button large" disabled={!speakingAttempt.trim()} onClick={() => setSpeakingRevealed(true)} type="button">查看参考答案 · Reveal reference <span>↗</span></button>}{speakingRevealed && <div className="speaking-answer"><div className="target-answer"><span className="answer-label">REFERENCE · 参考表达</span><strong>{speaking.prompt.referenceAnswer}</strong></div><button className="listen-button" onClick={() => speakText(speaking.prompt.referenceAnswer)} type="button"><span className="play-icon">▶</span><span>听一遍参考答案 · Listen once</span><small>{dashboard?.preferences.speechLocale ?? "en-US"}</small></button><p>{speaking.prompt.usageNoteZh}</p><div className="alternative-list"><span>Other natural options · 其他自然说法</span>{speaking.prompt.alternativeAnswers.map((answer) => <em key={answer}>{answer}</em>)}</div>{speaking.prompt.commonMistakeZh && <div className="transfer-note"><strong>中文迁移提醒</strong><p>{speaking.prompt.commonMistakeZh}</p></div>}<label className="reflection-field">这次开口后，你注意到什么？<textarea value={speakingReflection} onChange={(event) => setSpeakingReflection(event.target.value)} placeholder="I noticed that…" /></label><div className="self-rating"><span>难度自评 · How difficult?</span>{[1, 2, 3, 4, 5].map((value) => <button className={speakingRating === value ? "selected" : ""} key={value} onClick={() => setSpeakingRating(value)} type="button">{value}</button>)}</div><button className="primary-button" disabled={busy || !speakingRating} onClick={() => void saveSpeaking()} type="button">保存开口记录 · Save session</button></div>}<div className="speaking-footer"><button className="text-button" onClick={() => speakText(speaking.prompt.targetEnglish)} type="button">先听目标短语 · Listen to target <span>↗</span></button>{speakingStarted && <span>已开始 · started</span>}</div></> : <EmptyState authenticated={Boolean(dashboard?.authenticated)} title="今天的情景还没有加载" description="重新加载后会出现一个小而具体的英语输出任务。" />}</article><article className="panel speaking-side"><p className="card-kicker">WHY THIS LOOP · 为什么这样练</p><h3>把“知道”推向“能说”</h3><p>中文提示负责降低进入门槛，但答案必须回到英语。你不需要一个虚假的流利度分数，只需要留下真实的尝试。</p><div className="mini-rule"><span>理解</span><i>→</i><span>意图</span><i>→</i><span>输出</span></div></article></section>

          <section className="section-heading section-heading-wide" id="notes"><div><p className="card-kicker">FOCUS · 复盘</p><h2>写一句今天真正想表达的话</h2></div><span className="muted-meta">Private learner note · 私人学习记录</span></section><section className="panel notes-panel"><div className="notes-prompt"><span className="prompt-number">04</span><div><p className="card-kicker">TINY REFLECTION · 一句话复盘</p><h3>What do you want to be able to express more clearly?</h3><p>可以先写不完整的英语，再把它变成下一次复习的材料。</p></div></div><div className="notes-editor"><textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Today I want to say…" aria-label="Today&apos;s English reflection" /><div className="notes-actions"><span>{dashboard?.authenticated ? `${note.length} characters · 今日会保存到云端` : "登录后跨设备保存"}</span><button className="primary-button" disabled={busy} onClick={() => void saveNote()} type="button">{noteSaved ? "Saved ✓" : "保存复盘 · Save"}</button></div></div></section>

          <footer className="page-footer"><span>Oy English Lab · P2 reading-first loop</span><span>英文负责学习目标 · 中文负责理解脚手架</span><span>{dashboard?.authenticated ? "cloud-synced" : "sign in to sync"}</span></footer>
        </div>
      </div>
      {toast && <div className="toast" role="status"><span>✦</span>{toast}</div>}
    </main>
  );
}

function MetricCard({ icon, value, label, helper, accent }: { icon: string; value: string; label: string; helper: string; accent: string }) {
  return <article className={`stat-card ${accent}`}><div className="stat-symbol" aria-hidden="true">{icon}</div><div><strong>{value}</strong><span>{label}</span><small>{helper}</small></div></article>;
}

function WeekDots({ activityDays }: { activityDays: string[] }) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() - (6 - index));
    return date.toISOString().slice(0, 10);
  });
  return <>{days.map((day) => <div className="day-column" key={day}><span className={`day-dot ${activityDays.includes(day) ? "active" : "empty"}`} /><small>{new Intl.DateTimeFormat("en-US", { weekday: "narrow", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`))}</small></div>)}</>;
}

function EmptyState({ authenticated, title, description }: { authenticated: boolean; title: string; description: string }) {
  return <div className="empty-state"><span className="empty-icon">◌</span><h3>{title}</h3><p>{description}</p>{!authenticated && <a className="primary-button" href={signInPath()}>登录后开始同步 ↗</a>}</div>;
}
