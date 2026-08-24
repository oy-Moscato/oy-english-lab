"use client";

import { useEffect, useState } from "react";

const SECTION_IDS = ["today", "reading", "vocabulary", "review", "speaking", "notes"] as const;
type SectionId = (typeof SECTION_IDS)[number];

const FOCUS_SECTIONS = new Set<SectionId>(["reading", "review", "speaking"]);
const SESSION_NAV_KEY = "oy-english-p11-nav-mode";

function isSectionId(value: string): value is SectionId {
  return SECTION_IDS.includes(value as SectionId);
}

export default function P11ShellController() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [manualOverride, setManualOverride] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId>("today");

  useEffect(() => {
    document.body.classList.add("p11-zh80");

    const stored = window.sessionStorage.getItem(SESSION_NAV_KEY);
    const restoreTimer = window.setTimeout(() => {
      if (stored === "collapsed" || stored === "expanded") {
        setCollapsed(stored === "collapsed");
        setManualOverride(true);
      }
    }, 0);

    return () => {
      document.body.classList.remove(
        "p11-zh80",
        "p11-sidebar-collapsed",
        "p11-mobile-nav-open",
      );
      delete document.body.dataset.p11Section;
      window.clearTimeout(restoreTimer);
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle("p11-sidebar-collapsed", collapsed);
  }, [collapsed]);

  useEffect(() => {
    document.body.classList.toggle("p11-mobile-nav-open", mobileOpen);
  }, [mobileOpen]);

  useEffect(() => {
    document.body.dataset.p11Section = activeSection;
  }, [activeSection]);

  useEffect(() => {
    const navButtons = Array.from(
      document.querySelectorAll<HTMLButtonElement>(".side-nav .nav-item"),
    );

    const cleanups = navButtons.map((button, index) => {
      const section = SECTION_IDS[index];
      if (!section) return () => undefined;

      const handleClick = () => {
        setActiveSection(section);
        setMobileOpen(false);
        if (!manualOverride && window.matchMedia("(min-width: 801px)").matches) {
          setCollapsed(FOCUS_SECTIONS.has(section));
        }
      };

      button.addEventListener("click", handleClick);
      return () => button.removeEventListener("click", handleClick);
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, [manualOverride]);

  useEffect(() => {
    if (manualOverride || !("IntersectionObserver" in window)) return;

    const targets = SECTION_IDS
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => Boolean(element));

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const id = visible?.target.id;
        if (!id || !isSectionId(id)) return;

        setActiveSection(id);
        if (window.matchMedia("(min-width: 801px)").matches) {
          setCollapsed(FOCUS_SECTIONS.has(id));
        }
      },
      {
        rootMargin: "-18% 0px -62% 0px",
        threshold: [0.01, 0.2, 0.5],
      },
    );

    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [manualOverride]);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, []);

  function toggleDesktopSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    setManualOverride(true);
    window.sessionStorage.setItem(SESSION_NAV_KEY, next ? "collapsed" : "expanded");
  }

  return (
    <>
      <button
        aria-label={collapsed ? "展开学习导航" : "收起学习导航"}
        className="p11-sidebar-toggle"
        onClick={toggleDesktopSidebar}
        title={collapsed ? "展开导航" : "收起导航"}
        type="button"
      >
        <span aria-hidden="true">{collapsed ? "›" : "‹"}</span>
        <b>{collapsed ? "展开" : "收起"}</b>
      </button>

      <button
        aria-expanded={mobileOpen}
        aria-label={mobileOpen ? "关闭学习导航" : "打开学习导航"}
        className="p11-mobile-menu"
        onClick={() => setMobileOpen((open) => !open)}
        type="button"
      >
        <span aria-hidden="true">{mobileOpen ? "×" : "☰"}</span>
        <b>导航</b>
      </button>

      {mobileOpen && (
        <button
          aria-label="关闭学习导航"
          className="p11-nav-backdrop"
          onClick={() => setMobileOpen(false)}
          type="button"
        />
      )}
    </>
  );
}
