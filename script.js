(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const menuButton = document.querySelector(".menu-button");
  const navigation = document.querySelector(".nav");
  const navLinks = [...document.querySelectorAll(".nav__links a")];
  const revealItems = [...document.querySelectorAll(".reveal")];

  const closeMenu = (returnFocus = false) => {
    if (!menuButton || !navigation) return;
    navigation.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Открыть меню");
    document.body.classList.remove("menu-open");
    if (returnFocus) menuButton.focus();
  };

  const openMenu = () => {
    if (!menuButton || !navigation) return;
    navigation.classList.add("is-open");
    menuButton.setAttribute("aria-expanded", "true");
    menuButton.setAttribute("aria-label", "Закрыть меню");
    document.body.classList.add("menu-open");
    navigation.querySelector("a")?.focus();
  };

  menuButton?.addEventListener("click", () => {
    menuButton.getAttribute("aria-expanded") === "true" ? closeMenu() : openMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuButton?.getAttribute("aria-expanded") === "true") {
      closeMenu(true);
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 1023) closeMenu();
  });

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const selector = link.getAttribute("href");
      const target = selector && selector !== "#" ? document.querySelector(selector) : null;
      if (!target) return;
      event.preventDefault();
      closeMenu();
      target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
      if (selector !== "#top") window.history.replaceState(null, "", selector);
    });
  });

  if ("IntersectionObserver" in window && !reducedMotion) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  if ("IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver((entries) => {
      const active = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!active) return;
      navLinks.forEach((link) => {
        const selected = link.dataset.section === active.target.id;
        link.classList.toggle("is-active", selected);
        selected ? link.setAttribute("aria-current", "true") : link.removeAttribute("aria-current");
      });
    }, { rootMargin: "-32% 0px -54% 0px", threshold: [0.05, 0.25, 0.5] });

    navLinks.forEach((link) => {
      const section = document.getElementById(link.dataset.section || "");
      if (section) navObserver.observe(section);
    });
  }

  const quiz = document.getElementById("quiz");
  const submit = document.getElementById("quiz-submit");
  const reset = document.getElementById("quiz-reset");
  const result = document.getElementById("quiz-result");
  const answeredNode = document.getElementById("answered");
  const progressNode = document.getElementById("progress");
  const resultLabel = document.getElementById("result-label");
  const resultTitle = document.getElementById("result-title");
  const resultText = document.getElementById("result-text");
  const questionNames = ["q1", "q2", "q3", "q4", "q5", "q6"];

  const answers = () => {
    const data = new FormData(quiz);
    return questionNames.map((name) => data.get(name)).filter(Boolean);
  };

  const updateQuiz = () => {
    const count = answers().length;
    if (answeredNode) answeredNode.textContent = String(count);
    if (progressNode) progressNode.style.width = `${count / questionNames.length * 100}%`;
    if (submit) submit.disabled = count !== questionNames.length;
    if (result && !result.hidden) result.hidden = true;
  };

  quiz?.addEventListener("change", updateQuiz);

  quiz?.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = answers();
    if (values.length !== questionNames.length || !result) return;
    const blindZones = values.filter((value) => value === "no" || value === "unknown").length;
    const hasRisks = blindZones >= 2;
    result.classList.toggle("has-risks", hasRisks);
    if (resultLabel) resultLabel.textContent = hasRisks ? "Есть зоны для разбора" : "Базовая прозрачность есть";
    if (resultTitle) resultTitle.textContent = hasRisks
      ? `${blindZones} из 6 ответов указывают на возможные слепые зоны`
      : "Критичных сигналов по этому тесту немного";
    if (resultText) resultText.textContent = hasRisks
      ? "На диагностике определим, каких данных и инструментов контроля не хватает вашему бизнесу в первую очередь."
      : "Это не означает, что финансовая система полностью исправна. На встрече можно глубже проверить взаимосвязь отчётов и качество управленческих данных.";
    result.hidden = false;
    result.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest" });
  });

  reset?.addEventListener("click", () => {
    quiz?.reset();
    if (result) result.hidden = true;
    updateQuiz();
    quiz?.querySelector("input")?.focus();
  });
})();
