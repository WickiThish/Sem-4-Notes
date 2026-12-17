/* ==========================================================================
   EE2309: Electrical Installations — Client-Side Interactivity
   ========================================================================== */

(() => {
  const THEME_KEY = "ee2309-theme";
  const PROGRESS_KEY = "ee2309-completed";
  const TOTAL_CHAPTERS = 9;

  /* ---------- Theme Toggle (Dark-First + Light Override) ---------- */
  function applyTheme(theme) {
    const resolved = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = resolved;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute("content", resolved);

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      const nextLabel = resolved === "dark" ? "Light Mode" : "Dark Mode";
      const icon = resolved === "dark" ? "☀️" : "🌙";
      btn.textContent = `${icon} ${nextLabel}`;
      btn.setAttribute("aria-pressed", String(resolved === "light"));
    });
  }

  function initTheme() {
    let saved = "dark";
    try {
      saved = localStorage.getItem(THEME_KEY) || "dark";
    } catch (_) {
      saved = "dark";
    }
    applyTheme(saved);

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const current = document.documentElement.dataset.theme === "light" ? "light" : "dark";
        const next = current === "dark" ? "light" : "dark";
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch (_) {}
        applyTheme(next);
      });
    });

    window.addEventListener("storage", (e) => {
      if (e.key === THEME_KEY) applyTheme(e.newValue || "dark");
    });
  }

  /* ---------- Chapter Completion Progress ---------- */
  function getCompletedSet() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveCompletedSet(set) {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify([...set]));
    } catch (_) {}
  }

  function initProgress() {
    const completed = getCompletedSet();

    // Chapter page complete button
    const completeBtn = document.querySelector("[data-chapter-complete]");
    if (completeBtn) {
      const chapterId = completeBtn.getAttribute("data-chapter-complete");
      const updateBtn = () => {
        const isDone = completed.has(chapterId);
        completeBtn.textContent = isDone ? "✓ Chapter Completed" : "Mark Chapter Complete";
        completeBtn.classList.toggle("btn-success", isDone);
        completeBtn.classList.toggle("btn-primary", !isDone);
        completeBtn.setAttribute("aria-pressed", String(isDone));
      };
      updateBtn();
      completeBtn.addEventListener("click", () => {
        if (completed.has(chapterId)) {
          completed.delete(chapterId);
        } else {
          completed.add(chapterId);
        }
        saveCompletedSet(completed);
        updateBtn();
      });
    }

    // Hub progress bar & chapter card badges
    const progressFill = document.querySelector("[data-progress-fill]");
    const progressText = document.querySelector("[data-progress-text]");
    if (progressFill && progressText) {
      const count = completed.size;
      const pct = Math.round((count / TOTAL_CHAPTERS) * 100);
      progressFill.style.width = `${pct}%`;
      progressText.textContent = `${count} / ${TOTAL_CHAPTERS} chapters completed (${pct}%)`;
    }

    document.querySelectorAll("[data-chapter-card]").forEach((card) => {
      const id = card.getAttribute("data-chapter-card");
      const badge = card.querySelector("[data-status-badge]");
      if (badge && completed.has(id)) {
        badge.textContent = "Completed";
        badge.className = "status-badge status-done";
      }
    });
  }

  /* ---------- Scrollspy for Sidebar TOC ---------- */
  function initScrollspy() {
    const tocLinks = [...document.querySelectorAll(".toc-nav a[href^='#']")];
    if (!tocLinks.length) return;

    const map = new Map();
    tocLinks.forEach((link) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (target) map.set(target, link);
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            tocLinks.forEach((l) => l.classList.remove("active"));
            const activeLink = map.get(entry.target);
            if (activeLink) activeLink.classList.add("active");
          }
        });
      },
      { rootMargin: "-18% 0px -70% 0px", threshold: 0 }
    );

    map.forEach((_, section) => observer.observe(section));
  }

  /* ---------- Expand / Collapse All Details ---------- */
  function initToggleAll() {
    document.querySelectorAll("[data-toggle-all]").forEach((btn) => {
      const targetSelector = btn.getAttribute("data-toggle-all");
      const container = document.querySelector(targetSelector);
      if (!container) return;

      const syncButton = () => {
        const items = [...container.querySelectorAll("details")];
        const allOpen = items.length > 0 && items.every((d) => d.open);
        btn.setAttribute("aria-expanded", String(allOpen));
      };

      btn.addEventListener("click", () => {
        const expand = btn.getAttribute("aria-expanded") !== "true";
        container.querySelectorAll("details").forEach((d) => {
          d.open = expand;
        });
        syncButton();
      });

      container.addEventListener("toggle", syncButton, true);
      syncButton();
    });
  }

  /* ---------- Interactive Quiz Grader ---------- */
  function initQuiz() {
    const quizItems = [...document.querySelectorAll(".quiz-item")];
    if (!quizItems.length) return;

    const scoreEl = document.querySelector("[data-quiz-score]");
    const results = new Map();

    const updateScore = () => {
      if (!scoreEl) return;
      let correct = 0;
      results.forEach((val) => { if (val) correct++; });
      scoreEl.textContent = `Score: ${correct} / ${quizItems.length} checked`;
    };

    quizItems.forEach((item, idx) => {
      const btn = item.querySelector("[data-check-quiz]");
      const feedback = item.querySelector(".quiz-feedback");
      const correctAns = item.getAttribute("data-answer");
      const explanation = item.getAttribute("data-explanation") || "";

      if (!btn || !feedback) return;
      btn.addEventListener("click", () => {
        const selected = item.querySelector("input[type='radio']:checked");
        if (!selected) {
          feedback.className = "quiz-feedback is-wrong";
          feedback.textContent = "Please select an option first.";
          return;
        }
        const isCorrect = selected.value === correctAns;
        results.set(idx, isCorrect);
        feedback.className = `quiz-feedback ${isCorrect ? "is-correct" : "is-wrong"}`;
        feedback.innerHTML = isCorrect
          ? `<strong>Correct!</strong> ${explanation}`
          : `<strong>Not quite.</strong> Correct answer: <strong>${correctAns}</strong>. ${explanation}`;
        updateScore();
      });
    });

    updateScore();
  }

  /* ---------- Hub Search Filter ---------- */
  function initHubSearch() {
    const searchInput = document.querySelector("[data-hub-search]");
    if (!searchInput) return;

    const cards = [...document.querySelectorAll("[data-chapter-card]")];
    const emptyMsg = document.querySelector("[data-search-empty]");

    searchInput.addEventListener("input", () => {
      const q = searchInput.value.trim().toLowerCase();
      let visible = 0;
      cards.forEach((card) => {
        const haystack = (card.textContent + " " + (card.getAttribute("data-keywords") || "")).toLowerCase();
        const show = !q || haystack.includes(q);
        card.style.display = show ? "" : "none";
        if (show) visible++;
      });
      if (emptyMsg) emptyMsg.style.display = visible === 0 ? "block" : "none";
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initProgress();
    initScrollspy();
    initToggleAll();
    initQuiz();
    initHubSearch();
  });
})();
