(() => {
  const campaignParameters = [
    "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id",
  ];
  const storageKey = "finman-architect:utm";
  const contactGoals = new Map([
    ["telegram", "telegram_click"],
    ["max", "max_click"],
    ["vk", "vk_click"],
    ["instagram", "instagram_click"],
  ]);

  function cleanCampaignTags(params) {
    const tags = new URLSearchParams();
    for (const key of campaignParameters) {
      const rawValue = params.get(key) ?? "";
      const cleanValue = rawValue.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " ").trim();
      const value = Array.from(cleanValue).slice(0, 100).join("");
      if (value) tags.set(key, value);
    }
    return tags;
  }

  function getCampaignTags() {
    const query = new URLSearchParams(window.location.search);
    const tags = cleanCampaignTags(query);

    try {
      if (campaignParameters.some((key) => query.has(key))) {
        window.sessionStorage.setItem(storageKey, tags.toString());
      } else {
        const savedTags = window.sessionStorage.getItem(storageKey);
        return cleanCampaignTags(new URLSearchParams(savedTags));
      }
    } catch {
      // Метки из текущей ссылки доступны и при недоступном хранилище вкладки.
    }

    return tags;
  }

  function initMetrika() {
    const value = document.querySelector('meta[name="yandex-metrika-counter"]')?.content.trim();
    const counterId = Number(value);
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(counterId) || counterId < 1) return;

    const tagUrl = `https://mc.yandex.ru/metrika/tag.js?id=${counterId}`;
    if (document.querySelector(`script[src="${tagUrl}"]`)) return;

    if (typeof window.ym !== "function") {
      const queue = function () {
        queue.a.push(arguments);
      };
      queue.a = [];
      queue.l = Date.now();
      window.ym = queue;
    }

    const pageUrl = new URL(window.location.href);
    const tags = cleanCampaignTags(pageUrl.searchParams);
    const clickId = pageUrl.searchParams.get("yclid");
    if (clickId && /^\d+$/.test(clickId)) tags.set("yclid", clickId);
    pageUrl.search = tags.toString();
    pageUrl.hash = "";

    const referrer = document.referrer ? new URL(document.referrer) : null;
    if (referrer) {
      referrer.search = "";
      referrer.hash = "";
    }

    window.ym(counterId, "init", {
      ssr: true,
      clickmap: false,
      trackLinks: false,
      webvisor: false,
      accurateTrackBounce: true,
      url: pageUrl.href,
      referrer: referrer?.href ?? "",
    });

    const script = document.createElement("script");
    script.async = true;
    script.src = tagUrl;
    document.head.append(script);

    return counterId;
  }

  function showPreviewInstagram() {
    const { hostname, search } = window.location;
    const isPreviewHost = ["localhost", "127.0.0.1", "[::1]"].includes(hostname)
      || hostname.endsWith("--preview.chatgpt.site");
    if (!isPreviewHost || new URLSearchParams(search).get("preview_instagram") !== "1") return;

    const instagram = document.getElementById("preview-instagram-contact");
    if (instagram) instagram.after(instagram.content.cloneNode(true));
  }

  const campaignLines = Array.from(getCampaignTags(), ([key, value]) => `${key}=${value}`);
  const greeting = "Здравствуйте, Максим! Хочу записаться на разбор финансов бизнеса.";
  const draft = campaignLines.length ? `${greeting}\n\n${campaignLines.join("\n")}` : greeting;
  const counterId = initMetrika();

  function reachGoal(goal) {
    if (counterId) window.ym(counterId, "reachGoal", goal);
  }

  showPreviewInstagram();
  for (const link of document.querySelectorAll("a[data-telegram]")) {
    const telegramUrl = new URL(link.href);
    telegramUrl.search = `text=${encodeURIComponent(draft)}`;
    link.href = telegramUrl.href;
  }

  for (const link of document.querySelectorAll("a[data-contact-channel]")) {
    const goal = contactGoals.get(link.dataset.contactChannel);
    if (!goal) continue;

    link.addEventListener("click", () => reachGoal(goal));
    link.addEventListener("auxclick", (event) => {
      if (event.button === 1) reachGoal(goal);
    });
  }

  const header = document.querySelector(".header");
  if (header && "ResizeObserver" in window) {
    const syncHeaderHeight = () => {
      document.documentElement.style.setProperty("--header-height", `${header.offsetHeight}px`);
    };
    syncHeaderHeight();
    new ResizeObserver(syncHeaderHeight).observe(header);
  }

  const backToTop = document.getElementById("back-to-top");
  if (backToTop) {
    backToTop.addEventListener("click", (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      if (window.location.hash !== backToTop.hash) {
        window.history.pushState(null, "", backToTop.hash);
      }
      if (event.detail === 0) document.querySelector(".brand")?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    });

    const updateVisibility = () => {
      const shouldHide = window.scrollY < 400;
      if (backToTop.hidden !== shouldHide) backToTop.hidden = shouldHide;
    };

    window.addEventListener("scroll", updateVisibility, { passive: true });
    window.addEventListener("pageshow", updateVisibility);
    updateVisibility();
  }
})();
