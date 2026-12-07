(() => {
  const campaignParameters = [
    "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id",
  ];
  const storageKey = "finman-architect:utm";
  const metrikaTag = "https://mc.yandex.ru/metrika/tag.js";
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

    if (typeof window.ym !== "function") {
      const queue = function () {
        queue.a.push(arguments);
      };
      queue.a = [];
      queue.l = Date.now();
      window.ym = queue;
    }

    window.ym(counterId, "init", {
      clickmap: false,
      trackLinks: false,
      webvisor: false,
    });

    if (!document.querySelector(`script[src="${metrikaTag}"]`)) {
      const script = document.createElement("script");
      script.async = true;
      script.src = metrikaTag;
      document.head.append(script);
    }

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
})();
