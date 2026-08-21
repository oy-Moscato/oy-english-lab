"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type VocabularyItem = {
  id: string;
  word: string;
  phonetic: string;
  meaning: string;
  example: string;
  partOfSpeech: string;
  notes: string;
  reviewStage: number;
  nextReviewAt: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
};

type SpeakingSession = {
  id: string;
  sessionDate: string;
  prompt: string;
  reflection: string;
  completedAt: string | null;
  updatedAt: string;
};

type DailyNote = {
  id: string;
  noteDate: string;
  content: string;
  updatedAt: string;
};

type DashboardSnapshot = {
  user: { displayName: string; email: string };
  timezone: string;
  today: string;
  vocabulary: VocabularyItem[];
  speaking: SpeakingSession | null;
  note: DailyNote | null;
  stats: {
    totalVocabulary: number;
    dueCount: number;
    reviewedToday: number;
    speakingCompleted: boolean;
    noteCompleted: boolean;
    completedBlocks: number;
    progressPercent: number;
  };
};

type VocabularyForm = {
  word: string;
  phonetic: string;
  meaning: string;
  example: string;
  partOfSpeech: string;
  notes: string;
};

type Rating = "again" | "hard" | "good" | "easy";
type Status = "idle" | "saving" | "saved" | "error";

const EMPTY_FORM: VocabularyForm = {
  word: "",
  phonetic: "",
  meaning: "",
  example: "",
  partOfSpeech: "word",
  notes: "",
};

const phrases = [
  {
    phrase: "I’m still finding my feet, but I’m getting there.",
    meaning: "我还在适应，不过我正在慢慢上手。",
    note: "A natural way to describe progress in a new situation.",
  },
  {
    phrase: "Let me think that through for a second.",
    meaning: "让我想一下这件事。",
    note: "A calm, useful pause when you want more time to answer.",
  },
  {
    phrase: "That’s a fair point — I hadn’t considered it that way.",
    meaning: "这个观点很有道理——我之前没从这个角度想过。",
    note: "A thoughtful way to acknowledge another perspective.",
  },
];

const navItems = [
  { label: "Today", icon: "⌂", target: "dashboard" },
  { label: "Vocabulary", icon: "Aa", target: "vocabulary" },
  { label: "Review", icon: "◒", target: "review" },
  { label: "Speaking", icon: "◌", target: "speaking" },
  { label: "Notes", icon: "▤", target: "notes" },
];

class ApiRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(
  path: string,
  timezone: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("x-user-timezone", timezone);
  if (options.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  const response = await fetch(path, { ...options, headers });
  const raw = await response.text();
  let payload: unknown = {};
  if (raw) {
    try {
      payload = JSON.parse(raw) as unknown;
    } catch {
      payload = {};
    }
  }

  if (!response.ok) {
    const message =
      typeof payload === "object" && payload !== null && "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : "The request could not be completed.";
    throw new ApiRequestError(message, response.status);
  }

  return payload as T;
}

function getGreeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function formatDateLabel(dateKey: string) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  })
    .format(new Date(`${dateKey}T12:00:00`))
    .toUpperCase();
}

function formatDueDate(value: string, now: number) {
  const date = new Date(value);
  if (date.getTime() <= now) return "Due now";
  return `Due ${new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date)}`;
}

function initials(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length > 1) return `${parts[0][0]}${parts[1][0]}`.toLowerCase();
  return (parts[0]?.slice(0, 2) || "oy").toLowerCase();
}

function firstName(value: string) {
  if (value.includes("@")) return value.split("@")[0];
  return value.trim().split(/\s+/)[0] || "there";
}

export default function Home() {
  const timezone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    } catch {
      return "UTC";
    }
  }, []);

  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [signedOut, setSignedOut] = useState(false);
  const [error, setError] = useState("");
  const [activeNav, setActiveNav] = useState("Today");
  const [greeting] = useState(() => getGreeting(new Date().getHours()));
  const [cardIndex, setCardIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [ratingPending, setRatingPending] = useState<Rating | null>(null);
  const [reviewedIds, setReviewedIds] = useState<Set<string>>(() => new Set());
  const [search, setSearch] = useState("");
  const [vocabForm, setVocabForm] = useState<VocabularyForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [vocabStatus, setVocabStatus] = useState<Status>("idle");
  const [note, setNote] = useState("");
  const [noteStatus, setNoteStatus] = useState<Status>("idle");
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [phraseRevealed, setPhraseRevealed] = useState(false);
  const [speakingReflection, setSpeakingReflection] = useState("");
  const [speakingStatus, setSpeakingStatus] = useState<Status>("idle");
  const [isPlaying, setIsPlaying] = useState(false);
  const [toast, setToast] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const noteDirtyRef = useRef(false);
  const speakingDirtyRef = useRef(false);

  const fetchDashboard = useCallback(
    async (showLoading = false) => {
      if (showLoading) setLoading(true);
      try {
        const data = await requestJson<DashboardSnapshot>("/api/dashboard", timezone);
        setSnapshot(data);
        setNow(Date.now());
        if (!noteDirtyRef.current) setNote(data.note?.content ?? "");
        if (!speakingDirtyRef.current) setSpeakingReflection(data.speaking?.reflection ?? "");
        const storedPrompt = data.speaking?.prompt;
        const storedIndex = storedPrompt
          ? phrases.findIndex((item) => item.phrase === storedPrompt)
          : -1;
        if (!speakingDirtyRef.current && storedIndex >= 0) setPhraseIndex(storedIndex);
        setSignedOut(false);
        setError("");
      } catch (requestError) {
        if (requestError instanceof ApiRequestError && requestError.status === 401) {
          setSignedOut(true);
          setSnapshot(null);
          setError("");
        } else {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "The learning workspace could not be loaded.",
          );
        }
      } finally {
        if (showLoading) setLoading(false);
      }
    },
    [timezone],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => void fetchDashboard(true), 0);
    return () => window.clearTimeout(timer);
  }, [fetchDashboard]);

  useEffect(
    () => () => {
      window.speechSynthesis?.cancel();
    },
    [],
  );

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2400);
  }, []);

  const dueItems = useMemo(
    () =>
      snapshot?.vocabulary.filter(
        (item) => new Date(item.nextReviewAt).getTime() <= now,
      ) ?? [],
    [now, snapshot],
  );

  const safeCardIndex = dueItems.length > 0 ? Math.min(cardIndex, dueItems.length - 1) : 0;
  const currentWord = dueItems[safeCardIndex] ?? null;
  const filteredVocabulary = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    if (!snapshot) return [];
    if (!normalized) return snapshot.vocabulary;
    return snapshot.vocabulary.filter((item) =>
      [item.word, item.meaning, item.example, item.notes]
        .join(" ")
        .toLowerCase()
        .includes(normalized),
    );
  }, [search, snapshot]);

  const currentPhrase = phrases[phraseIndex];
  const speakingDone = Boolean(snapshot?.speaking?.completedAt);
  const progress = snapshot?.stats.progressPercent ?? 0;

  function navigate(label: string, target: string) {
    setActiveNav(label);
    document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function nextWord() {
    if (dueItems.length === 0) return;
    setCardIndex((safeCardIndex + 1) % dueItems.length);
    setIsRevealed(false);
  }

  async function rateWord(rating: Rating) {
    if (!currentWord || ratingPending) return;
    setRatingPending(rating);
    try {
      await requestJson("/api/review", timezone, {
        method: "POST",
        body: JSON.stringify({ id: currentWord.id, rating }),
      });
      setReviewedIds((ids) => new Set(ids).add(currentWord.id));
      setCardIndex(0);
      setIsRevealed(false);
      notify(
        rating === "again"
          ? "Kept it in the short loop — that is how memory grows."
          : "Review saved to your personal schedule.",
      );
      await fetchDashboard();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Review could not be saved.");
    } finally {
      setRatingPending(null);
    }
  }

  function beginEdit(item: VocabularyItem) {
    setEditingId(item.id);
    setVocabForm({
      word: item.word,
      phonetic: item.phonetic,
      meaning: item.meaning,
      example: item.example,
      partOfSpeech: item.partOfSpeech,
      notes: item.notes,
    });
    document.getElementById("vocabulary")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function cancelEdit() {
    setEditingId(null);
    setVocabForm({ ...EMPTY_FORM });
    setVocabStatus("idle");
  }

  async function saveVocabulary(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (vocabStatus === "saving") return;
    if (!vocabForm.word.trim() || !vocabForm.meaning.trim()) {
      setVocabStatus("error");
      setError("Add a word and its meaning before saving.");
      return;
    }

    setVocabStatus("saving");
    const wasEditing = Boolean(editingId);
    try {
      await requestJson("/api/vocabulary", timezone, {
        method: wasEditing ? "PATCH" : "POST",
        body: JSON.stringify(wasEditing ? { id: editingId, ...vocabForm } : vocabForm),
      });
      cancelEdit();
      setVocabStatus("saved");
      notify(wasEditing ? "Word updated in your library." : "Word added to your library.");
      await fetchDashboard();
    } catch (requestError) {
      setVocabStatus("error");
      setError(requestError instanceof Error ? requestError.message : "Word could not be saved.");
    }
  }

  async function archiveWord(id: string) {
    if (vocabStatus === "saving") return;
    setVocabStatus("saving");
    try {
      await requestJson("/api/vocabulary", timezone, {
        method: "DELETE",
        body: JSON.stringify({ id }),
      });
      if (editingId === id) cancelEdit();
      setVocabStatus("saved");
      notify("Word archived. Its review history is preserved.");
      await fetchDashboard();
    } catch (requestError) {
      setVocabStatus("error");
      setError(requestError instanceof Error ? requestError.message : "Word could not be archived.");
    }
  }

  async function saveNote() {
    if (noteStatus === "saving") return;
    setNoteStatus("saving");
    try {
      await requestJson("/api/notes", timezone, {
        method: "PUT",
        body: JSON.stringify({ content: note }),
      });
      noteDirtyRef.current = false;
      setNoteStatus("saved");
      notify("Reflection saved to your cloud workspace.");
      await fetchDashboard();
    } catch (requestError) {
      setNoteStatus("error");
      setError(requestError instanceof Error ? requestError.message : "Reflection could not be saved.");
    }
  }

  async function completeSpeaking() {
    if (speakingStatus === "saving") return;
    setSpeakingStatus("saving");
    try {
      await requestJson("/api/speaking", timezone, {
        method: "POST",
        body: JSON.stringify({ prompt: currentPhrase.phrase, reflection: speakingReflection }),
      });
      speakingDirtyRef.current = false;
      setSpeakingStatus("saved");
      notify("Speaking practice saved for today.");
      await fetchDashboard();
    } catch (requestError) {
      setSpeakingStatus("error");
      setError(requestError instanceof Error ? requestError.message : "Speaking practice could not be saved.");
    }
  }

  function playPhrase() {
    if (!("speechSynthesis" in window)) {
      notify("Your browser does not provide text-to-speech here.");
      return;
    }
    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(currentPhrase.phrase);
    utterance.lang = "en-US";
    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);
    window.speechSynthesis.speak(utterance);
    setIsPlaying(true);
  }

  if (loading) {
    return (
      <main className="loading-state">
        <div className="loading-mark">O</div>
        <p>Opening your English space…</p>
      </main>
    );
  }

  if (signedOut) {
    return (
      <main className="signed-out-page">
        <div className="signed-out-card">
          <div className="brand-mark signed-out-mark">O</div>
          <p className="card-kicker">OY ENGLISH LAB</p>
          <h1>Your English, kept in one place.</h1>
          <p>Sign in with ChatGPT to save vocabulary, review history, speaking practice, and daily notes across devices.</p>
          <a className="primary-button" href="/signin-with-chatgpt?return_to=/">Sign in with ChatGPT <span>↗</span></a>
        </div>
      </main>
    );
  }

  if (!snapshot) {
    return (
      <main className="loading-state error-state">
        <div className="loading-mark">!</div>
        <h1>We could not open your workspace.</h1>
        <p>{error || "Try loading it again."}</p>
        <button className="primary-button" onClick={() => void fetchDashboard(true)} type="button">Try again <span>↗</span></button>
      </main>
    );
  }

  const displayName = firstName(snapshot.user.displayName);
  const userInitials = initials(snapshot.user.displayName);
  const reviewComplete = snapshot.stats.totalVocabulary > 0 && snapshot.stats.dueCount === 0;

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup">
          <div className="brand-mark">O</div>
          <div>
            <p className="brand-name">Oy English Lab</p>
            <p className="brand-caption">a small place to grow</p>
          </div>
        </div>

        <div className="sidebar-label">Study space</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              className={`nav-item ${activeNav === item.label ? "active" : ""}`}
              key={item.label}
              onClick={() => navigate(item.label, item.target)}
              type="button"
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
              {item.label === "Review" && snapshot.stats.dueCount > 0 && <span className="nav-count">{snapshot.stats.dueCount}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-spacer" />

        <div className="side-quote">
          <span className="quote-mark">“</span>
          <p>Small, deliberate steps become a language you can trust.</p>
          <span className="quote-author">— today’s reminder</span>
        </div>

        <div className="profile-chip">
          <div className="avatar">{userInitials}</div>
          <div>
            <p className="profile-name">{displayName}</p>
            <p className="profile-level">Cloud workspace</p>
          </div>
          <span className="more-dots" aria-hidden="true">•••</span>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="mobile-brand">
            <div className="brand-mark small">O</div>
            <span>Oy English Lab</span>
          </div>
          <div className="breadcrumb"><span>My space</span><span className="breadcrumb-slash">/</span><strong>{activeNav}</strong></div>
          <div className="top-actions">
            <button className="top-action" onClick={() => navigate("Vocabulary", "vocabulary")} type="button" title="Search vocabulary">⌕<span className="top-action-label">Search</span></button>
            <span className="sync-status"><i /> synced</span>
            <div className="top-avatar">{userInitials}</div>
          </div>
        </header>

        <div className="content-wrap">
          <section className="hero-section" id="dashboard">
            <div className="hero-copy">
              <p className="eyebrow">{formatDateLabel(snapshot.today)}</p>
              <h1>{greeting}, <span>{displayName}.</span></h1>
              <p className="hero-subtitle">Make one small, deliberate step toward the English you want to think in.</p>
              <button className="primary-button hero-button" onClick={() => navigate(snapshot.stats.dueCount > 0 ? "Review" : "Vocabulary", snapshot.stats.dueCount > 0 ? "review" : "vocabulary")} type="button">
                {snapshot.stats.dueCount > 0 ? "Start today's review" : "Open your library"} <span aria-hidden="true">↗</span>
              </button>
            </div>

            <div className="focus-card">
              <div className="focus-card-top">
                <div>
                  <p className="card-kicker">TODAY&apos;S FOCUS</p>
                  <h2>Useful language</h2>
                </div>
                <div className="focus-icon" aria-hidden="true">✦</div>
              </div>
              <p className="focus-description">Words, phrases, and reflections you can actually carry into a conversation.</p>
              <div className="focus-progress-row">
                <span>{snapshot.stats.completedBlocks}/3 blocks complete</span>
                <strong>{progress}%</strong>
              </div>
              <div className="progress-track"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
              <div className="focus-footer"><span>{snapshot.stats.dueCount} words due now</span><span className="green-status"><i /> cloud saved</span></div>
            </div>
          </section>

          {error && <div className="error-banner" role="alert"><span>!</span><p>{error}</p><button onClick={() => setError("")} type="button" aria-label="Dismiss error">×</button></div>}

          <section className="stats-row" aria-label="Your learning stats">
            <article className="stat-card coral"><div className="stat-symbol" aria-hidden="true">Aa</div><div><strong>{snapshot.stats.totalVocabulary}</strong><span>active words</span></div></article>
            <article className="stat-card blue"><div className="stat-symbol" aria-hidden="true">◒</div><div><strong>{snapshot.stats.dueCount}</strong><span>due now</span></div></article>
            <article className="stat-card gold"><div className="stat-symbol" aria-hidden="true">✓</div><div><strong>{snapshot.stats.reviewedToday}</strong><span>reviews today</span></div></article>
            <article className="stat-card green"><div className="stat-symbol" aria-hidden="true">✦</div><div><strong>{progress}%</strong><span>today complete</span></div></article>
          </section>

          <section className="section-grid plan-grid">
            <div className="panel plan-panel">
              <div className="section-heading">
                <div><p className="card-kicker">YOUR ROUTINE</p><h2>Today&apos;s learning plan</h2></div>
                <span className="muted-meta">saved to your account</span>
              </div>
              <div className="plan-list">
                <button className={`plan-row ${reviewComplete || snapshot.stats.reviewedToday > 0 ? "done" : "active-row"}`} onClick={() => navigate("Review", "review")} type="button">
                  <span className="plan-number">01</span>
                  <span className="plan-main"><strong>Review useful words</strong><small>{snapshot.stats.dueCount} due · explainable schedule</small></span>
                  <span className="plan-time">Review</span>
                  <span className="plan-state">{reviewComplete || snapshot.stats.reviewedToday > 0 ? "✓" : "→"}</span>
                </button>
                <button className={`plan-row ${speakingDone ? "done" : ""}`} onClick={() => navigate("Speaking", "speaking")} type="button">
                  <span className="plan-number">02</span>
                  <span className="plan-main"><strong>Speak one useful phrase</strong><small>English · 中文 · browser voice cue</small></span>
                  <span className="plan-time">Speak</span>
                  <span className="plan-state">{speakingDone ? "✓" : "→"}</span>
                </button>
                <button className={`plan-row ${snapshot.stats.noteCompleted ? "done" : ""}`} onClick={() => navigate("Notes", "notes")} type="button">
                  <span className="plan-number">03</span>
                  <span className="plan-main"><strong>Write a tiny reflection</strong><small>Private daily note · cloud saved</small></span>
                  <span className="plan-time">Write</span>
                  <span className="plan-state">{snapshot.stats.noteCompleted ? "✓" : "→"}</span>
                </button>
              </div>
            </div>

            <div className="panel week-panel">
              <div className="section-heading"><div><p className="card-kicker">TODAY AT A GLANCE</p><h2>Keep it gentle</h2></div><span className="streak-badge">{snapshot.timezone}</span></div>
              <div className="activity-list">
                <div className="activity-row"><span className="activity-icon">◒</span><span><strong>Review queue</strong><small>{snapshot.stats.dueCount ? `${snapshot.stats.dueCount} waiting for you` : "Nothing due right now"}</small></span><b className={snapshot.stats.dueCount === 0 ? "complete" : "pending"}>{snapshot.stats.dueCount === 0 ? "done" : "open"}</b></div>
                <div className="activity-row"><span className="activity-icon">◌</span><span><strong>Speaking practice</strong><small>{speakingDone ? "Saved for today" : "One phrase is ready"}</small></span><b className={speakingDone ? "complete" : "pending"}>{speakingDone ? "done" : "open"}</b></div>
                <div className="activity-row"><span className="activity-icon">▤</span><span><strong>Daily reflection</strong><small>{snapshot.stats.noteCompleted ? "Saved for today" : "A sentence is enough"}</small></span><b className={snapshot.stats.noteCompleted ? "complete" : "pending"}>{snapshot.stats.noteCompleted ? "done" : "open"}</b></div>
              </div>
              <div className="week-progress"><span style={{ width: `${progress}%` }} /></div>
            </div>
          </section>

          <section className="section-heading section-heading-wide" id="review">
            <div><p className="card-kicker">FOCUS BLOCK 01</p><h2>Review words</h2></div>
            <span className="muted-meta">Again · Hard · Good · Easy</span>
          </section>

          <section className="review-layout">
            <div className="word-card-wrap">
              {currentWord ? (
                <>
                  <button className={`word-card ${isRevealed ? "revealed" : ""}`} onClick={() => setIsRevealed((value) => !value)} type="button" aria-label="Reveal word meaning">
                    <div className="word-card-top"><span className="word-index">{String(safeCardIndex + 1).padStart(2, "0")} / {String(dueItems.length).padStart(2, "0")}</span><span className="word-tag">{currentWord.partOfSpeech}</span></div>
                    <div className="word-face">
                      <span className="word-ornament" aria-hidden="true">~</span>
                      <h3>{currentWord.word}</h3>
                      <p className="phonetic">{currentWord.phonetic || "Add a pronunciation cue in your library"}</p>
                      {isRevealed ? (
                        <div className="word-answer"><p>{currentWord.meaning}</p>{currentWord.example && <blockquote>“{currentWord.example}”</blockquote>}</div>
                      ) : <p className="tap-hint">Tap to reveal meaning <span>↗</span></p>}
                    </div>
                    <div className="word-card-bottom"><span>{isRevealed ? `Stage ${currentWord.reviewStage} · ${formatDueDate(currentWord.nextReviewAt, now)}` : "Think of your own example"}</span><span className="card-arrow">↗</span></div>
                  </button>
                  <div className="word-controls"><button className="secondary-button" onClick={nextWord} type="button">Skip for now <span>→</span></button><button className="primary-button" disabled={Boolean(ratingPending)} onClick={() => void rateWord("good")} type="button">Good <span>✓</span></button></div>
                  <div className="rating-controls" aria-label="Rate this review">
                    {(["again", "hard", "good", "easy"] as Rating[]).map((rating) => <button className={`rating-button ${rating}`} disabled={Boolean(ratingPending)} key={rating} onClick={() => void rateWord(rating)} type="button">{ratingPending === rating ? "Saving…" : rating}</button>)}
                  </div>
                </>
              ) : (
                <div className="panel empty-state review-empty"><span className="empty-icon">✓</span><p className="card-kicker">QUEUE CLEAR</p><h3>No words are due right now.</h3><p>Your next review will appear here automatically. Add a word whenever a new idea is worth keeping.</p><button className="primary-button" onClick={() => navigate("Vocabulary", "vocabulary")} type="button">Open vocabulary <span>↗</span></button></div>
              )}
            </div>

            <aside className="panel queue-panel">
              <div className="queue-heading"><div><p className="card-kicker">UP NEXT</p><h3>Today&apos;s queue</h3></div><span className="queue-count">{dueItems.length}</span></div>
              <div className="queue-list">
                {dueItems.length > 0 ? dueItems.map((word, index) => <button className={`queue-row ${index === safeCardIndex ? "current" : ""} ${reviewedIds.has(word.id) ? "known" : ""}`} key={word.id} onClick={() => { setCardIndex(index); setIsRevealed(false); }} type="button"><span className="queue-status">{reviewedIds.has(word.id) ? "✓" : index === safeCardIndex ? "•" : "○"}</span><span>{word.word}</span><small>{reviewedIds.has(word.id) ? "saved" : index === safeCardIndex ? "now" : formatDueDate(word.nextReviewAt, now)}</small></button>) : <div className="queue-empty">Your queue is clear. The scheduler will bring words back when they are due.</div>}
              </div>
              <div className="queue-tip"><span aria-hidden="true">✧</span><p><strong>Memory cue</strong> Put the word into a sentence about your own life before you rate it.</p></div>
            </aside>
          </section>

          <section className="section-heading section-heading-wide" id="vocabulary">
            <div><p className="card-kicker">YOUR LIBRARY</p><h2>Vocabulary</h2></div>
            <span className="muted-meta">Edit, search, and archive your own words</span>
          </section>

          <section className="library-layout">
            <form className="panel library-form" id="vocab-form" onSubmit={(event) => void saveVocabulary(event)}>
              <div className="section-heading"><div><p className="card-kicker">{editingId ? "EDIT WORD" : "ADD A WORD"}</p><h3>{editingId ? "Shape the cue" : "Keep what matters"}</h3></div>{editingId && <button className="text-button" onClick={cancelEdit} type="button">Cancel <span>×</span></button>}</div>
              <div className="field-grid">
                <label className="field"><span>Word *</span><input value={vocabForm.word} onChange={(event) => setVocabForm({ ...vocabForm, word: event.target.value })} placeholder="e.g. thoughtful" required /></label>
                <label className="field"><span>Part of speech</span><input value={vocabForm.partOfSpeech} onChange={(event) => setVocabForm({ ...vocabForm, partOfSpeech: event.target.value })} placeholder="adjective" /></label>
                <label className="field"><span>Pronunciation</span><input value={vocabForm.phonetic} onChange={(event) => setVocabForm({ ...vocabForm, phonetic: event.target.value })} placeholder="/ˈθɔːt.fəl/" /></label>
                <label className="field field-wide"><span>Meaning *</span><textarea value={vocabForm.meaning} onChange={(event) => setVocabForm({ ...vocabForm, meaning: event.target.value })} placeholder="What does it mean in your own words?" required /></label>
                <label className="field field-wide"><span>Example sentence</span><textarea value={vocabForm.example} onChange={(event) => setVocabForm({ ...vocabForm, example: event.target.value })} placeholder="Put it into a sentence you might actually say." /></label>
                <label className="field field-wide"><span>Private cue</span><textarea value={vocabForm.notes} onChange={(event) => setVocabForm({ ...vocabForm, notes: event.target.value })} placeholder="A memory cue, synonym, or context." /></label>
              </div>
              <div className="form-footer"><span className={`status-text ${vocabStatus}`}>{vocabStatus === "saving" ? "Saving…" : vocabStatus === "saved" ? "Saved" : vocabStatus === "error" ? "Check the fields" : "Your word starts a new review schedule."}</span><button className="primary-button" disabled={vocabStatus === "saving"} type="submit">{editingId ? "Save changes" : "Add to library"} <span>↗</span></button></div>
            </form>

            <div className="panel library-panel">
              <div className="library-toolbar"><div><p className="card-kicker">ACTIVE WORDS</p><h3>{filteredVocabulary.length} in view</h3></div><label className="search-field"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search library" aria-label="Search vocabulary" /></label></div>
              <div className="library-list">
                {filteredVocabulary.length > 0 ? filteredVocabulary.map((item) => <article className="vocab-row" key={item.id}><div className="vocab-word"><strong>{item.word}</strong><span>{item.partOfSpeech}{item.phonetic ? ` · ${item.phonetic}` : ""}</span></div><p>{item.meaning}</p><span className="vocab-due">{formatDueDate(item.nextReviewAt, now)}</span><div className="vocab-row-actions"><button className="text-button" onClick={() => beginEdit(item)} type="button">Edit</button><button className="archive-button" onClick={() => void archiveWord(item.id)} type="button">Archive</button></div></article>) : <div className="empty-library"><span className="empty-icon">Aa</span><h3>{search ? "No matching words." : "Your library is ready for its first word."}</h3><p>{search ? "Try a different search or add a new cue." : "Add the word, meaning, and context you want to carry with you."}</p></div>}
              </div>
            </div>
          </section>

          <section className="section-heading section-heading-wide" id="speaking">
            <div><p className="card-kicker">FOCUS BLOCK 02</p><h2>Make it sound like you</h2></div>
            <span className="muted-meta">A phrase worth keeping</span>
          </section>

          <section className="practice-grid">
            <article className="panel phrase-panel">
              <div className="phrase-top"><span className="phrase-label"><i /> EVERYDAY PHRASE</span><span className="phrase-count">0{phraseIndex + 1} / 03</span></div>
              <p className="phrase-text">{currentPhrase.phrase}</p>
              {phraseRevealed ? <div className="phrase-translation"><strong>{currentPhrase.meaning}</strong><span>{currentPhrase.note}</span></div> : <button className="reveal-button" onClick={() => setPhraseRevealed(true)} type="button">Reveal translation <span>↗</span></button>}
              <div className="phrase-bottom"><button className="text-button" onClick={() => { setPhraseIndex((index) => (index + 1) % phrases.length); setPhraseRevealed(false); }} type="button">Another phrase <span>→</span></button><button className={`small-complete ${speakingDone ? "done" : ""}`} disabled={speakingStatus === "saving"} onClick={() => void completeSpeaking()} type="button">{speakingStatus === "saving" ? "Saving…" : speakingDone ? "Practiced ✓" : "Mark practiced"}</button></div>
              <label className="field speaking-reflection"><span>What did you notice?</span><textarea value={speakingReflection} onChange={(event) => { setSpeakingReflection(event.target.value); speakingDirtyRef.current = true; }} placeholder="A word, rhythm, or feeling to remember." /></label>
              <span className={`status-text ${speakingStatus}`}>{speakingStatus === "saved" ? "Speaking reflection saved." : speakingStatus === "error" ? "Could not save yet — your text is still here." : "Completion and reflection are saved for today."}</span>
            </article>

            <article className="panel shadow-panel">
              <div className="shadow-header"><div><p className="card-kicker">BROWSER VOICE</p><h3>Find the rhythm</h3></div><span className="sound-wave" aria-hidden="true"><i /><i /><i /><i /><i /></span></div>
              <p>Read the phrase once slowly, then again at a natural speed. You do not need perfect pronunciation to build momentum.</p>
              <button className={`listen-button ${isPlaying ? "playing" : ""}`} onClick={playPhrase} type="button"><span className="play-icon">{isPlaying ? "Ⅱ" : "▶"}</span><span>{isPlaying ? "Stop the voice cue" : "Listen in English"}</span><small>optional TTS</small></button>
              <div className="confidence-row"><span>Keep the cue small</span><button className="good" onClick={() => notify("A clear, comfortable rhythm is the goal.")} type="button">Got it</button></div>
            </article>
          </section>

          <section className="section-heading section-heading-wide" id="notes">
            <div><p className="card-kicker">FOCUS BLOCK 03</p><h2>One sentence is enough</h2></div>
            <span className="muted-meta">Make today&apos;s English yours</span>
          </section>

          <section className="panel notes-panel">
            <div className="notes-prompt"><span className="prompt-number">03</span><div><p className="card-kicker">TINY REFLECTION</p><h3>What is one idea you want to be able to express more clearly?</h3><p>Write in English, even if it feels unfinished. This is a private practice space.</p></div></div>
            <div className="notes-editor"><textarea value={note} onChange={(event) => { setNote(event.target.value); noteDirtyRef.current = true; setNoteStatus("idle"); }} placeholder="Today I want to say..." aria-label="Your English reflection" /><div className="notes-actions"><span>{note.length > 0 ? `${note.length} characters` : "Start with a few words"}</span><button className="primary-button" disabled={noteStatus === "saving"} onClick={() => void saveNote()} type="button">{noteStatus === "saving" ? "Saving…" : noteStatus === "saved" ? "Saved ✓" : "Save reflection"}</button></div><span className={`status-text ${noteStatus}`}>{noteStatus === "error" ? "Could not save yet — your draft is still here." : noteStatus === "saved" ? "Saved to your cloud workspace." : "Your note is private to your account."}</span></div>
          </section>

          <footer className="page-footer"><span>Oy English Lab</span><span>{snapshot.user.email}</span><span>cloud sync · v2</span></footer>
        </div>
      </div>

      {toast && <div className="toast" role="status"><span>✦</span>{toast}</div>}
    </main>
  );
}
