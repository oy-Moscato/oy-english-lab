"use client";

import { useEffect, useMemo, useState } from "react";

type Word = {
  word: string;
  phonetic: string;
  meaning: string;
  example: string;
  tag: string;
};

const words: Word[] = [
  {
    word: "deliberate",
    phonetic: "/dɪˈlɪbərət/",
    meaning: "done with intention and careful thought",
    example: "She took a deliberate pause before answering.",
    tag: "adjective",
  },
  {
    word: "nuance",
    phonetic: "/ˈnuːɑːns/",
    meaning: "a small detail that creates a subtle difference",
    example: "The translation misses the nuance of the original phrase.",
    tag: "noun",
  },
  {
    word: "resilient",
    phonetic: "/rɪˈzɪliənt/",
    meaning: "able to recover quickly after difficulty",
    example: "A resilient learner keeps returning to the work.",
    tag: "adjective",
  },
  {
    word: "articulate",
    phonetic: "/ɑːrˈtɪkjələt/",
    meaning: "able to express an idea clearly and effectively",
    example: "He can articulate complex ideas in simple language.",
    tag: "adjective",
  },
  {
    word: "immerse",
    phonetic: "/ɪˈmɜːrs/",
    meaning: "to become deeply involved in an activity or environment",
    example: "Try to immerse yourself in English for ten minutes today.",
    tag: "verb",
  },
];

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
  { label: "Dashboard", icon: "⌂", target: "dashboard" },
  { label: "Review words", icon: "◒", target: "review" },
  { label: "Speaking", icon: "◌", target: "speaking" },
  { label: "My notes", icon: "▤", target: "notes" },
];

const week = [
  { day: "M", level: "soft" },
  { day: "T", level: "medium" },
  { day: "W", level: "strong" },
  { day: "T", level: "strong" },
  { day: "F", level: "medium" },
  { day: "S", level: "empty" },
  { day: "S", level: "empty" },
];

function getGreeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function Home() {
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [cardIndex, setCardIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [knownCount, setKnownCount] = useState(0);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [phraseRevealed, setPhraseRevealed] = useState(false);
  const [phraseDone, setPhraseDone] = useState(false);
  const [checkedIn, setCheckedIn] = useState(false);
  const [note, setNote] = useState("");
  const [noteSaved, setNoteSaved] = useState(false);
  const [toast, setToast] = useState("");
  const [greeting, setGreeting] = useState("Good evening");
  const [isPlaying, setIsPlaying] = useState(false);

  const currentWord = words[cardIndex];
  const currentPhrase = phrases[phraseIndex];
  const completedBlocks = Number(knownCount > 0) + Number(phraseDone) + Number(checkedIn);
  const progress = Math.min(100, Math.round((completedBlocks / 3) * 100));

  const stats = useMemo(
    () => [
      { value: "12", label: "day streak", accent: "coral", symbol: "↗" },
      { value: knownCount > 0 ? "31" : "24", label: "min this week", accent: "blue", symbol: "◷" },
      { value: `${Math.max(68, progress)}%`, label: "weekly goal", accent: "gold", symbol: "✦" },
    ],
    [knownCount, progress],
  );

  useEffect(() => {
    setGreeting(getGreeting(new Date().getHours()));
    const storedNote = window.localStorage.getItem("oy-english-note");
    const storedKnown = Number(window.localStorage.getItem("oy-english-known") ?? 0);
    const storedCheckin = window.localStorage.getItem("oy-english-checkin") === "done";
    const storedPhrase = window.localStorage.getItem("oy-english-phrase") === "done";
    if (storedNote) setNote(storedNote);
    if (storedKnown) setKnownCount(storedKnown);
    if (storedCheckin) setCheckedIn(true);
    if (storedPhrase) setPhraseDone(true);
  }, []);

  useEffect(() => {
    if (knownCount) window.localStorage.setItem("oy-english-known", String(knownCount));
  }, [knownCount]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2400);
  }

  function navigate(label: string, target: string) {
    setActiveNav(label);
    document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function nextWord() {
    setCardIndex((index) => (index + 1) % words.length);
    setIsRevealed(false);
  }

  function markKnown() {
    setKnownCount((count) => Math.min(count + 1, 5));
    notify("Nice — added to today’s progress");
    nextWord();
  }

  function saveNote() {
    window.localStorage.setItem("oy-english-note", note);
    setNoteSaved(true);
    notify("Reflection saved on this device");
    window.setTimeout(() => setNoteSaved(false), 1800);
  }

  function markPhraseDone() {
    setPhraseDone(true);
    window.localStorage.setItem("oy-english-phrase", "done");
    notify("Speaking practice complete");
  }

  function checkIn() {
    setCheckedIn(true);
    window.localStorage.setItem("oy-english-checkin", "done");
    notify("You showed up today — that counts");
  }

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
              {item.label === "Review words" && <span className="nav-count">5</span>}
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
          <div className="avatar">oy</div>
          <div>
            <p className="profile-name">oy</p>
            <p className="profile-level">Building fluency</p>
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
            <button className="top-action" type="button" title="Search">⌕<span className="top-action-label">Search</span></button>
            <button className="top-action notification" type="button" title="Notifications">◌<span className="notification-dot" /></button>
            <div className="top-avatar">oy</div>
          </div>
        </header>

        <div className="content-wrap">
          <section className="hero-section" id="dashboard">
            <div className="hero-copy">
              <p className="eyebrow">THURSDAY · 21 AUGUST 2026</p>
              <h1>{greeting}, <span>oy.</span></h1>
              <p className="hero-subtitle">Make one small, deliberate step toward the English you want to think in.</p>
              <button className="primary-button hero-button" onClick={() => navigate("Review words", "review")} type="button">
                Start today&apos;s review <span aria-hidden="true">↗</span>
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
              <p className="focus-description">Words and phrases you can actually carry into a conversation.</p>
              <div className="focus-progress-row">
                <span>{completedBlocks}/3 blocks complete</span>
                <strong>{progress}%</strong>
              </div>
              <div className="progress-track"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
              <div className="focus-footer"><span>24 min plan</span><span className="green-status"><i /> on track</span></div>
            </div>
          </section>

          <section className="stats-row" aria-label="Your learning stats">
            {stats.map((stat) => (
              <article className={`stat-card ${stat.accent}`} key={stat.label}>
                <div className="stat-symbol" aria-hidden="true">{stat.symbol}</div>
                <div><strong>{stat.value}</strong><span>{stat.label}</span></div>
              </article>
            ))}
            <button className={`checkin-card ${checkedIn ? "completed" : ""}`} onClick={checkIn} type="button">
              <span className="checkin-circle">{checkedIn ? "✓" : "＋"}</span>
              <span><strong>{checkedIn ? "Checked in" : "Check in"}</strong><small>{checkedIn ? "You showed up today" : "Mark today as a win"}</small></span>
            </button>
          </section>

          <section className="section-grid plan-grid">
            <div className="panel plan-panel">
              <div className="section-heading">
                <div><p className="card-kicker">YOUR ROUTINE</p><h2>Today&apos;s learning plan</h2></div>
                <span className="muted-meta">3 blocks · 24 min</span>
              </div>
              <div className="plan-list">
                <button className={`plan-row ${knownCount > 0 ? "done" : "active-row"}`} onClick={() => navigate("Review words", "review")} type="button">
                  <span className="plan-number">01</span>
                  <span className="plan-main"><strong>Review useful words</strong><small>5 words · spaced repetition</small></span>
                  <span className="plan-time">10 min</span>
                  <span className="plan-state">{knownCount > 0 ? "✓" : "→"}</span>
                </button>
                <button className={`plan-row ${phraseDone ? "done" : ""}`} onClick={() => navigate("Speaking", "speaking")} type="button">
                  <span className="plan-number">02</span>
                  <span className="plan-main"><strong>Speak one useful phrase</strong><small>Shadowing · natural rhythm</small></span>
                  <span className="plan-time">8 min</span>
                  <span className="plan-state">{phraseDone ? "✓" : "→"}</span>
                </button>
                <button className={`plan-row ${checkedIn ? "done" : ""}`} onClick={() => navigate("My notes", "notes")} type="button">
                  <span className="plan-number">03</span>
                  <span className="plan-main"><strong>Write a tiny reflection</strong><small>One sentence · make it yours</small></span>
                  <span className="plan-time">6 min</span>
                  <span className="plan-state">{checkedIn ? "✓" : "→"}</span>
                </button>
              </div>
            </div>

            <div className="panel week-panel">
              <div className="section-heading"><div><p className="card-kicker">CONSISTENCY</p><h2>This week</h2></div><span className="streak-badge">12 day streak</span></div>
              <div className="week-chart" aria-label="Weekly activity">
                {week.map((item, index) => <div className="day-column" key={`${item.day}-${index}`}><span className={`day-dot ${item.level}`} /><small>{item.day}</small></div>)}
              </div>
              <div className="week-summary"><strong>4 of 7 days</strong><span>Keep the chain gentle, not perfect.</span></div>
              <div className="week-progress"><span style={{ width: "57%" }} /></div>
            </div>
          </section>

          <section className="section-heading section-heading-wide" id="review">
            <div><p className="card-kicker">FOCUS BLOCK 01</p><h2>Review words</h2></div>
            <span className="muted-meta">Tap a card to reveal the idea</span>
          </section>

          <section className="review-layout">
            <div className="word-card-wrap">
              <button className={`word-card ${isRevealed ? "revealed" : ""}`} onClick={() => setIsRevealed((value) => !value)} type="button" aria-label="Reveal word meaning">
                <div className="word-card-top"><span className="word-index">0{cardIndex + 1} / 05</span><span className="word-tag">{currentWord.tag}</span></div>
                <div className="word-face">
                  <span className="word-ornament" aria-hidden="true">~</span>
                  <h3>{currentWord.word}</h3>
                  <p className="phonetic">{currentWord.phonetic}</p>
                  {isRevealed ? (
                    <div className="word-answer"><p>{currentWord.meaning}</p><blockquote>“{currentWord.example}”</blockquote></div>
                  ) : <p className="tap-hint">Tap to reveal meaning <span>↗</span></p>}
                </div>
                <div className="word-card-bottom"><span>{isRevealed ? "Read it aloud once" : "Think of your own example"}</span><span className="card-arrow">↗</span></div>
              </button>
              <div className="word-controls"><button className="secondary-button" onClick={nextWord} type="button">Skip for now <span>→</span></button><button className="primary-button" onClick={markKnown} type="button">I know it <span>✓</span></button></div>
            </div>

            <aside className="panel queue-panel">
              <div className="queue-heading"><div><p className="card-kicker">UP NEXT</p><h3>Today&apos;s queue</h3></div><span className="queue-count">{knownCount}/5</span></div>
              <div className="queue-list">
                {words.map((word, index) => <button className={`queue-row ${index === cardIndex ? "current" : ""} ${index < knownCount ? "known" : ""}`} key={word.word} onClick={() => { setCardIndex(index); setIsRevealed(false); }} type="button"><span className="queue-status">{index < knownCount ? "✓" : index === cardIndex ? "•" : "○"}</span><span>{word.word}</span><small>{index < knownCount ? "reviewed" : index === cardIndex ? "now" : "queued"}</small></button>)}
              </div>
              <div className="queue-tip"><span aria-hidden="true">✧</span><p><strong>Memory cue</strong> Put the word into a sentence about your own life.</p></div>
            </aside>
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
              <div className="phrase-bottom"><button className="text-button" onClick={() => { setPhraseIndex((index) => (index + 1) % phrases.length); setPhraseRevealed(false); }} type="button">Another phrase <span>→</span></button><button className={`small-complete ${phraseDone ? "done" : ""}`} onClick={markPhraseDone} type="button">{phraseDone ? "Practiced ✓" : "Mark practiced"}</button></div>
            </article>

            <article className="panel shadow-panel">
              <div className="shadow-header"><div><p className="card-kicker">SHADOWING</p><h3>Find the rhythm</h3></div><span className="sound-wave" aria-hidden="true"><i /><i /><i /><i /><i /></span></div>
              <p>Read the phrase once slowly, then again at a natural speed. You do not need perfect pronunciation to build momentum.</p>
              <button className={`listen-button ${isPlaying ? "playing" : ""}`} onClick={() => { setIsPlaying((value) => !value); if (!isPlaying) notify("Use the phrase as your speaking cue"); }} type="button"><span className="play-icon">{isPlaying ? "Ⅱ" : "▶"}</span><span>{isPlaying ? "Speaking cue on" : "Start a 30-second cue"}</span><small>no audio yet</small></button>
              <div className="confidence-row"><span>How did it feel?</span><button type="button" onClick={() => notify("Noted — ease comes with repetition")}>Needs work</button><button className="good" type="button" onClick={() => notify("Good energy — keep going")}>Good</button></div>
            </article>
          </section>

          <section className="section-heading section-heading-wide" id="notes">
            <div><p className="card-kicker">FOCUS BLOCK 03</p><h2>One sentence is enough</h2></div>
            <span className="muted-meta">Make today&apos;s English yours</span>
          </section>

          <section className="panel notes-panel">
            <div className="notes-prompt"><span className="prompt-number">03</span><div><p className="card-kicker">TINY REFLECTION</p><h3>What is one idea you want to be able to express more clearly?</h3><p>Write in English, even if it feels unfinished. This is a private practice space.</p></div></div>
            <div className="notes-editor"><textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Today I want to say..." aria-label="Your English reflection" /><div className="notes-actions"><span>{note.length > 0 ? `${note.length} characters` : "Start with a few words"}</span><button className="primary-button" onClick={saveNote} type="button">{noteSaved ? "Saved ✓" : "Save reflection"}</button></div></div>
          </section>

          <footer className="page-footer"><span>Oy English Lab</span><span>Designed for a little progress, every day.</span><span>local-first · v1</span></footer>
        </div>
      </div>

      {toast && <div className="toast" role="status"><span>✦</span>{toast}</div>}
    </main>
  );
}
