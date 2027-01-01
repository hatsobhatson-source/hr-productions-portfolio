/**
 * ──────────────────────────────────────────────────────────────
 *  HR PRODUCTIONS — Fast-View Portfolio Engine
 *  Instant category switching, debounced search, Grid/List toggle,
 *  resilient 1-click player modal, offline/reconnect recovery,
 *  adaptive thumbnails, and accessible focus handling.
 * ──────────────────────────────────────────────────────────────
 */

(() => {
  const cfg = window.SITE_CONFIG;
  const videos = window.VIDEOS;
  const categories = window.CATEGORIES;

  const PLAYER_SLOW_TIMEOUT_MS = 4500;
  const SEARCH_DEBOUNCE_MS = 140;

  const state = {
    category: "all",
    format: "all",
    sort: "curated",
    search: "",
    view: "grid",
    activeVideoId: null,
    activeScope: "Real Estate Film",
  };

  const catMap = Object.fromEntries(categories.map((c) => [c.id, c]));
  const videoMap = new Map(videos.map((v) => [v.id, v]));

  let toastTimer = null;
  let searchTimer = null;
  let playerLoadTimer = null;
  let playerLoadToken = 0;
  let offlineBannerTimer = null;
  let wasOffline = false;
  let lastFocusedEl = null;
  let retryCounter = 0;

  const offlineBanner = document.getElementById("offlineBanner");
  const offlineBannerText = document.getElementById("offlineBannerText");
  const modal = document.getElementById("videoModal");
  const iframe = document.getElementById("modalIframe");
  const playerFrame = document.getElementById("playerFrame");
  const playerLoader = document.getElementById("playerLoader");
  const playerLoaderText = document.getElementById("playerLoaderText");
  const playerPoster = document.getElementById("playerPoster");
  const playerSlowFallback = document.getElementById("playerSlowFallback");
  const playerSlowOpen = document.getElementById("playerSlowOpen");

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeReplaceHash(hash) {
    try {
      history.replaceState(null, "", hash);
    } catch {
      // Ignore SecurityError on file:// or restricted iframe origins
    }
  }

  // ── Network-Aware Adaptive Thumbnails ────────────────────────
  function getNetworkProfile() {
    const conn =
      navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const saveData = Boolean(conn?.saveData);
    const effType = conn?.effectiveType || "";
    const isSlow =
      saveData || effType === "slow-2g" || effType === "2g" || effType === "3g";
    const isCompactScreen =
      Boolean(window.matchMedia?.("(max-width: 720px)")?.matches) ||
      window.innerWidth <= 720;
    return { saveData, effType, isSlow, isCompactScreen };
  }

  function getAdaptiveDriveSize(context = "card") {
    const { saveData, isSlow, isCompactScreen } = getNetworkProfile();
    if (context === "poster") {
      if (saveData || isSlow) return 480;
      return isCompactScreen ? 640 : 960;
    }
    if (context === "related") return isSlow ? 320 : 400;
    if (saveData || isSlow) return 360;
    if (isCompactScreen) return 480;
    return 720;
  }

  function getThumbCandidates(video, context = "card") {
    if (!video) return [];
    const list = [];
    if (video.source === "youtube" && video.ytId) {
      const { saveData, isSlow, isCompactScreen } = getNetworkProfile();
      const maxRes = window.getYouTubeThumbUrl(video.ytId);
      const hq = window.getYouTubeAltThumbUrl(video.ytId);
      const mq = window.getYouTubeMqThumbUrl
        ? window.getYouTubeMqThumbUrl(video.ytId)
        : hq;
      if (context === "related" || saveData || isSlow) {
        list.push(mq, hq);
      } else if (isCompactScreen && context === "card") {
        list.push(hq, mq);
      } else {
        list.push(maxRes, hq, mq);
      }
    } else {
      const size = getAdaptiveDriveSize(context);
      if (video.customPoster) list.push(video.customPoster);
      list.push(window.getDriveThumbUrl(video.id, size));
      list.push(window.getDriveAltThumbUrl(video.id, size));
    }
    return [...new Set(list.filter(Boolean))];
  }

  function primaryThumb(video, context = "card") {
    return getThumbCandidates(video, context)[0] || "";
  }

  function isYouTubeStub(img, video) {
    if (!video || video.source !== "youtube") return false;
    if (!img.complete) return false;
    // YouTube returns HTTP 200 with a 120×90 grey placeholder when maxresdefault is missing
    const isMaxRes = /\/maxresdefault\.jpg(\?|$)/.test(img.currentSrc || img.src || "");
    if (isMaxRes && img.naturalWidth <= 120 && img.naturalHeight <= 90) {
      return true;
    }
    return img.naturalWidth === 0;
  }

  function showThumbFallbackSlate(img, video) {
    const parent = img.parentElement;
    if (!parent) return;
    img.style.display = "none";
    img.dataset.thumbFailed = "1";
    if (!parent.querySelector(".thumb-fallback")) {
      const div = document.createElement("div");
      div.className = "thumb-fallback";
      const titleEl = document.createElement("span");
      titleEl.textContent = video.title;
      const catEl = document.createElement("small");
      catEl.textContent = catMap[video.category]?.shortLabel || "Film";
      div.append(titleEl, catEl);
      parent.prepend(div);
    }
  }

  function advanceThumbFallback(img, reason = "error") {
    const videoId = img?.dataset?.thumbId;
    if (!videoId) return;
    const video = videoMap.get(videoId);
    if (!video) return;

    // For modal background poster, silently hide on error instead of inserting a slate card
    const context = img.dataset.thumbContext || "card";
    const candidates = getThumbCandidates(video, context);
    const currentStep = Number(img.dataset.fallbackStep || 0);
    const nextStep = currentStep + 1;

    if (nextStep < candidates.length) {
      img.dataset.fallbackStep = String(nextStep);
      const nextUrl = candidates[nextStep];
      if (nextUrl && img.src !== nextUrl) {
        img.src = nextUrl;
        return;
      }
    }

    if (context === "poster") {
      img.hidden = true;
      return;
    }

    if (reason === "error" || img.naturalWidth === 0 || isYouTubeStub(img, video)) {
      showThumbFallbackSlate(img, video);
    }
  }

  function withRetryParam(url) {
    if (!url || !/^https?:\/\//i.test(url)) return url;
    const sep = url.includes("?") ? "&" : "?";
    return `${url}${sep}retry=${retryCounter}`;
  }

  function retryFailedThumbnails() {
    retryCounter += 1;
    const imgs = document.querySelectorAll("img[data-thumb-id]");
    imgs.forEach((img) => {
      const failed =
        img.dataset.thumbFailed === "1" ||
        (img.complete && img.naturalWidth === 0);
      if (!failed) return;
      const video = videoMap.get(img.dataset.thumbId);
      if (!video) return;
      const context = img.dataset.thumbContext || "card";
      const candidates = getThumbCandidates(video, context);
      if (!candidates.length) return;

      const parent = img.parentElement;
      parent?.querySelector(".thumb-fallback")?.remove();
      delete img.dataset.thumbFailed;
      img.dataset.fallbackStep = "0";
      img.style.display = "";
      img.hidden = false;
      img.src = withRetryParam(candidates[0]);
    });
  }

  function bindImageHandlers() {
    document.addEventListener(
      "error",
      (e) => {
        const target = e.target;
        if (!(target instanceof HTMLImageElement) || !target.dataset.thumbId) return;
        advanceThumbFallback(target, "error");
      },
      true
    );

    document.addEventListener(
      "load",
      (e) => {
        const target = e.target;
        if (!(target instanceof HTMLImageElement) || !target.dataset.thumbId) return;
        const video = videoMap.get(target.dataset.thumbId);
        if (isYouTubeStub(target, video)) {
          advanceThumbFallback(target, "stub");
        }
      },
      true
    );
  }

  // ── Online / Offline Banner ──────────────────────────────────
  function updateOnlineStatus(isOnline) {
    clearTimeout(offlineBannerTimer);
    if (!offlineBanner) return;

    if (!isOnline) {
      wasOffline = true;
      const msg =
        "You're offline — cached previews only. Thumbnails will retry when back online.";
      if (offlineBannerText) offlineBannerText.textContent = msg;
      else offlineBanner.textContent = msg;
      offlineBanner.classList.remove("online");
      offlineBanner.classList.add("show");
      offlineBanner.hidden = false;
      return;
    }

    if (wasOffline) {
      wasOffline = false;
      const msg = "Back online — refreshing thumbnails…";
      if (offlineBannerText) offlineBannerText.textContent = msg;
      else offlineBanner.textContent = msg;
      offlineBanner.classList.add("online", "show");
      offlineBanner.hidden = false;
      retryFailedThumbnails();
      offlineBannerTimer = setTimeout(() => {
        offlineBanner.classList.remove("show", "online");
        offlineBanner.hidden = true;
      }, 2500);
    }
  }

  function bindConnectivityListeners() {
    window.addEventListener("offline", () => updateOnlineStatus(false));
    window.addEventListener("online", () => updateOnlineStatus(true));
    if (typeof navigator.onLine === "boolean" && !navigator.onLine) {
      updateOnlineStatus(false);
    }
  }

  // ── Toast & Clipboard ────────────────────────────────────────
  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fall through to execCommand fallback
      }
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0;";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }

  // ── Brand & Live Stats ───────────────────────────────────────
  function hydrateBrand() {
    document.title = `${cfg.brandName} — ${cfg.tagline} | Video Portfolio`;
    const set = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    const setHref = (id, url) => {
      const el = document.getElementById(id);
      if (el) el.href = url;
    };

    set("heroTagline", cfg.tagline);
    set("heroVideoCount", String(videos.length));
    set("footerBrand", cfg.brandName);
    set("footerCopyBrand", cfg.brandName);

    setHref("navInstaLink", cfg.instagramUrl);
    setHref("navDriveLink", cfg.driveFolderUrl);
    setHref("navWaBtn", `https://wa.me/${cfg.whatsappNumber}`);
    setHref("contactWaBtn", `https://wa.me/${cfg.whatsappNumber}`);
    setHref("contactPhoneLink", `tel:+${cfg.whatsappNumber}`);
    setHref("contactEmailLink", `mailto:${cfg.email}`);
    setHref("contactInstaLink", cfg.instagramUrl);

    const ytCount = videos.filter((v) => v.source === "youtube").length;
    const driveCount = videos.length - ytCount;
    set("statVideos", String(videos.length));
    set(
      "statCategories",
      String(categories.filter((c) => c.id !== "all").length).padStart(2, "0")
    );
    set("statBrands", `${window.CLIENTS.length}+`);
    set("statFootage", `${ytCount} YT · ${driveCount} Drive`);
  }

  // ── 4 Top Picks (Instant-Play inside Compact Hero) ───────────
  function renderHeroPicks() {
    const container = document.getElementById("heroRailList");
    if (!container) return;
    const spotlight = videos
      .filter((v) => typeof v.heroOrder === "number")
      .sort((a, b) => a.heroOrder - b.heroOrder);

    container.innerHTML = spotlight
      .map((v) => {
        const shortLabel = catMap[v.category]?.shortLabel || "Film";
        return `
      <button type="button" class="pick-card" data-video-id="${escapeHtml(v.id)}" aria-label="Play ${escapeHtml(v.title)}">
        <img
          src="${escapeHtml(primaryThumb(v, "hero"))}"
          alt="${escapeHtml(v.title)}"
          data-thumb-id="${escapeHtml(v.id)}"
          data-thumb-context="hero"
          data-fallback-step="0"
          decoding="async"
          referrerpolicy="no-referrer"
        />
        <span class="pick-play" aria-hidden="true">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
        </span>
        <div class="pick-overlay">
          <span class="pick-cat">${escapeHtml(shortLabel)}</span>
          <span class="pick-title">${escapeHtml(v.client)}</span>
        </div>
      </button>`;
      })
      .join("");

    const playBtn = document.getElementById("watchSpotlightBtn");
    if (playBtn && spotlight[0]) {
      playBtn.addEventListener("click", () => openModal(spotlight[0].id));
    }
  }

  // ── Category & YouTube Filter Tabs ───────────────────────────
  function renderTabs() {
    const container = document.getElementById("categoryTabs");
    if (!container) return;
    const ytCount = videos.filter((v) => v.source === "youtube").length;
    const tabItems = [
      { id: "all", label: "All Work", count: videos.length },
      { id: "youtube", label: "YouTube Long", count: ytCount, isYt: true },
      ...categories
        .filter((c) => c.id !== "all")
        .map((c) => ({
          id: c.id,
          label: c.label,
          count: videos.filter((v) => v.category === c.id).length,
        })),
    ];

    container.innerHTML = tabItems
      .map(
        (tab) => `
        <button
          type="button"
          role="tab"
          aria-selected="${state.category === tab.id}"
          class="filter-tab ${tab.isYt ? "yt-tab" : ""} ${state.category === tab.id ? "active" : ""}"
          data-category="${escapeHtml(tab.id)}"
        >
          ${tab.isYt ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>` : ""}
          <span>${escapeHtml(tab.label)}</span>
          <span class="tab-count">${tab.count}</span>
        </button>`
      )
      .join("");
  }

  // ── Filtered & Sorted Video Grid ─────────────────────────────
  function getFilteredVideos() {
    const q = state.search.trim().toLowerCase();
    const list = videos.filter((v) => {
      if (state.category === "youtube") {
        if (v.source !== "youtube") return false;
      } else if (state.category !== "all" && v.category !== state.category) {
        return false;
      }

      if (state.format === "youtube") {
        if (v.source !== "youtube") return false;
      } else if (state.format !== "all" && v.format !== state.format) {
        return false;
      }

      if (q) {
        const hay = [
          v.title,
          v.client,
          v.location,
          v.fileName,
          v.source || "drive",
          catMap[v.category]?.label || "",
          ...(v.tags || []),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === "newest") {
      list.sort((a, b) => new Date(b.date) - new Date(a.date));
    } else if (state.sort === "title") {
      list.sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }

  function renderVideos() {
    const container = document.getElementById("videoContainer");
    const emptyState = document.getElementById("emptyState");
    const summaryEl = document.getElementById("archiveSummary");
    if (!container) return;

    const list = getFilteredVideos();
    const label =
      state.category === "youtube"
        ? "YouTube Long-Form"
        : catMap[state.category]?.label || "All Work";
    if (summaryEl) {
      summaryEl.textContent =
        list.length === videos.length
          ? `Showing all ${videos.length} videos — click any card to play instantly.`
          : `${list.length} videos in ${label} — click any card to play.`;
    }

    container.classList.toggle("list-view", state.view === "list");

    if (!list.length) {
      container.innerHTML = "";
      emptyState?.classList.remove("hidden");
      return;
    }

    emptyState?.classList.add("hidden");
    container.innerHTML = list
      .map((v) => {
        const shortLabel = catMap[v.category]?.shortLabel || "Film";
        return `
      <article
        class="video-card"
        tabindex="0"
        role="button"
        aria-label="Play ${escapeHtml(v.title)}"
        data-video-id="${escapeHtml(v.id)}"
      >
        <div class="video-thumb">
          <img
            src="${escapeHtml(primaryThumb(v, "card"))}"
            alt="${escapeHtml(v.title)}"
            data-thumb-id="${escapeHtml(v.id)}"
            data-thumb-context="card"
            data-fallback-step="0"
            loading="lazy"
            decoding="async"
            referrerpolicy="no-referrer"
          />
          <div class="thumb-scrim"></div>
          <div class="thumb-badges">
            <span class="thumb-chip ${v.source === "youtube" ? "yt-chip" : "accent"}">${escapeHtml(v.source === "youtube" ? "YT LONG" : shortLabel)}</span>
            <span class="thumb-chip">${escapeHtml(v.duration || (v.format === "reel" ? "9:16" : "FILM"))}</span>
          </div>
          <span class="thumb-play" aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
          </span>
        </div>

        <div class="video-body">
          <div class="video-meta-top">
            <span class="video-cat-label">${escapeHtml(v.client)}</span>
            <span>${escapeHtml(v.dateLabel)}</span>
          </div>
          <h3 class="video-title">${escapeHtml(v.title)}</h3>
          <div class="video-foot">
            <span class="video-location">${escapeHtml(v.location)}</span>
            ${state.view === "list" ? `<span class="video-size">${escapeHtml(v.sizeLabel)}</span>` : ""}
            <span class="video-watch-cue">Play ↗</span>
          </div>
        </div>
      </article>`;
      })
      .join("");
  }

  // ── Client Marquee & Production Kit ──────────────────────────
  function renderMarquee() {
    const html = window.CLIENTS.map(
      (c) => `<span class="marquee-item">${escapeHtml(c)}</span>`
    ).join("");
    const a = document.getElementById("clientMarqueeA");
    const b = document.getElementById("clientMarqueeB");
    if (a) a.innerHTML = html;
    if (b) b.innerHTML = html;
  }

  function renderGearKit() {
    const grid = document.getElementById("gearGrid");
    if (!grid || !window.GEAR_KIT) return;
    grid.innerHTML = window.GEAR_KIT.map(
      (g) => `
      <div class="gear-item">
        <span class="gear-role">${escapeHtml(g.role)}</span>
        <span class="gear-name">${escapeHtml(g.name)}</span>
      </div>`
    ).join("");
  }

  // ── Screening Room Modal ─────────────────────────────────────
  function clearPlayerTimers() {
    if (playerLoadTimer) {
      clearTimeout(playerLoadTimer);
      playerLoadTimer = null;
    }
  }

  function resetPlayerOverlay() {
    if (playerLoader) {
      playerLoader.style.display = "none";
      playerLoader.classList.remove("slow");
    }
    if (playerSlowFallback) {
      playerSlowFallback.hidden = true;
    }
  }

  function getModalFocusableElements() {
    if (!modal) return [];
    const selector =
      'a[href], button:not([disabled]), iframe, input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.from(modal.querySelectorAll(selector)).filter((el) => {
      if (el.hidden || el.closest("[hidden]")) return false;
      const style = window.getComputedStyle(el);
      return style.display !== "none" && style.visibility !== "hidden";
    });
  }

  function trapModalFocus(e) {
    const focusables = getModalFocusableElements();
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first || !modal.contains(document.activeElement)) {
        e.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last || !modal.contains(document.activeElement)) {
      e.preventDefault();
      first.focus();
    }
  }

  function setPlayerAspect(mode) {
    playerFrame?.classList.toggle("vertical", mode === "9:16");
    document.querySelectorAll(".aspect-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.aspect === mode);
    });
  }

  function openModal(videoId) {
    const video = videoMap.get(videoId);
    if (!video || !modal) return;

    const alreadyOpen = modal.classList.contains("open");
    if (!alreadyOpen && document.activeElement instanceof HTMLElement) {
      lastFocusedEl = document.activeElement;
    }

    state.activeVideoId = video.id;
    playerLoadToken += 1;
    const token = playerLoadToken;
    clearPlayerTimers();

    const currentList = getFilteredVideos();
    const listForNav = currentList.some((v) => v.id === video.id) ? currentList : videos;
    const idx = listForNav.findIndex((v) => v.id === video.id);

    document.getElementById("modalCategory").textContent = (
      catMap[video.category]?.label || "Film"
    ).toUpperCase();
    document.getElementById("modalIndex").textContent = `${String(idx + 1).padStart(2, "0")} OF ${String(listForNav.length).padStart(2, "0")}`;
    document.getElementById("modalTitle").textContent = video.title;
    document.getElementById("modalDesc").textContent = video.summary;
    document.getElementById("modalClient").textContent = video.client;
    document.getElementById("modalLocation").textContent = video.location;
    document.getElementById("modalDate").textContent = video.dateLabel;
    document.getElementById("modalSize").textContent = video.duration
      ? `${video.duration} · ${video.sizeLabel}`
      : video.sizeLabel;
    document.getElementById("modalFileName").textContent = `Source: ${video.fileName}`;
    document.getElementById("modalTags").innerHTML = (video.tags || [])
      .map((t) => `<span>${escapeHtml(t)}</span>`)
      .join("");

    const isYt = video.source === "youtube" && video.ytId;
    const externalUrl = isYt
      ? window.getYouTubeWatchUrl(video.ytId)
      : window.getDriveViewUrl(video.id);
    const externalLabel = isYt ? "Watch on YouTube ↗" : "Open in Drive ↗";

    const driveOpenBtn = document.getElementById("modalDriveOpen");
    const downloadBtn = document.getElementById("modalDownload");

    if (driveOpenBtn) {
      driveOpenBtn.href = externalUrl;
      driveOpenBtn.textContent = externalLabel;
    }
    if (downloadBtn) {
      if (isYt) {
        downloadBtn.classList.add("hidden");
      } else {
        downloadBtn.href = window.getDriveDownloadUrl(video.id);
        downloadBtn.classList.remove("hidden");
      }
    }
    if (playerSlowOpen) {
      playerSlowOpen.href = externalUrl;
      playerSlowOpen.textContent = externalLabel;
    }

    setPlayerAspect(video.format === "reel" ? "9:16" : "16:9");

    // Instant poster preview behind loading iframe
    if (playerPoster) {
      playerPoster.dataset.thumbId = video.id;
      playerPoster.dataset.thumbContext = "poster";
      playerPoster.dataset.fallbackStep = "0";
      delete playerPoster.dataset.thumbFailed;
      playerPoster.hidden = false;
      playerPoster.style.display = "";
      playerPoster.src = primaryThumb(video, "poster");
    }

    if (playerLoader) {
      playerLoader.classList.remove("slow");
      playerLoader.style.display = "flex";
    }
    if (playerLoaderText) {
      playerLoaderText.textContent =
        typeof navigator.onLine === "boolean" && !navigator.onLine
          ? "You're offline — open directly below."
          : "Loading video…";
    }
    if (playerSlowFallback) {
      playerSlowFallback.hidden = true;
    }

    if (iframe) {
      iframe.dataset.loadToken = String(token);
      iframe.style.opacity = "0";
      iframe.src = isYt
        ? window.getYouTubeEmbedUrl(video.ytId)
        : window.getDrivePreviewUrl(video.id);
    }

    const revealSlowFallback = () => {
      if (token !== playerLoadToken || state.activeVideoId !== video.id) return;
      playerLoader?.classList.add("slow");
      if (playerSlowFallback) playerSlowFallback.hidden = false;
    };

    if (typeof navigator.onLine === "boolean" && !navigator.onLine) {
      revealSlowFallback();
    } else {
      playerLoadTimer = setTimeout(revealSlowFallback, PLAYER_SLOW_TIMEOUT_MS);
    }

    const related = videos
      .filter((v) => v.id !== video.id && v.category === video.category)
      .slice(0, 4);
    const upNext =
      related.length < 4
        ? [
            ...related,
            ...videos
              .filter(
                (v) => v.id !== video.id && v.category !== video.category && v.featured
              )
              .slice(0, 4 - related.length),
          ]
        : related;

    const relatedStrip = document.getElementById("relatedStrip");
    if (relatedStrip) {
      relatedStrip.innerHTML = upNext
        .map((r) => {
          const shortLabel = catMap[r.category]?.shortLabel || "Film";
          return `
      <button type="button" class="related-card" data-video-id="${escapeHtml(r.id)}">
        <img
          src="${escapeHtml(primaryThumb(r, "related"))}"
          alt="${escapeHtml(r.title)}"
          data-thumb-id="${escapeHtml(r.id)}"
          data-thumb-context="related"
          data-fallback-step="0"
          loading="lazy"
          decoding="async"
          referrerpolicy="no-referrer"
        />
        <div class="related-card-info">
          <strong>${escapeHtml(r.title)}</strong>
          <span>${escapeHtml(shortLabel)}</span>
        </div>
      </button>`;
        })
        .join("");
    }

    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    modal.scrollTop = 0;

    if (!alreadyOpen) {
      document.getElementById("closeModalBtn")?.focus({ preventScroll: true });
    }
    safeReplaceHash(`#video=${video.id}`);
  }

  function closeModal() {
    if (!modal) return;
    playerLoadToken += 1;
    clearPlayerTimers();
    resetPlayerOverlay();

    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");

    if (iframe) {
      iframe.removeAttribute("src");
      iframe.style.opacity = "0";
      delete iframe.dataset.loadToken;
    }
    if (playerPoster) {
      playerPoster.hidden = true;
      playerPoster.removeAttribute("src");
      delete playerPoster.dataset.thumbId;
    }

    state.activeVideoId = null;
    if (location.hash.startsWith("#video=")) {
      safeReplaceHash(
        state.category !== "all" ? `#category=${state.category}` : "#archive"
      );
    }

    if (lastFocusedEl && lastFocusedEl.isConnected) {
      lastFocusedEl.focus({ preventScroll: true });
    }
    lastFocusedEl = null;
  }

  function stepModal(delta) {
    if (!state.activeVideoId) return;
    const currentList = getFilteredVideos();
    const list = currentList.some((v) => v.id === state.activeVideoId)
      ? currentList
      : videos;
    const idx = list.findIndex((v) => v.id === state.activeVideoId);
    openModal(list[(idx + delta + list.length) % list.length].id);
  }

  // ── Events ───────────────────────────────────────────────────
  function bindEvents() {
    document.addEventListener("click", (e) => {
      const videoTrigger = e.target.closest("[data-video-id]");
      if (videoTrigger) {
        openModal(videoTrigger.dataset.videoId);
        return;
      }

      const tab = e.target.closest("[data-category]");
      if (tab) {
        state.category = tab.dataset.category;
        renderTabs();
        renderVideos();
        return;
      }

      const viewBtn = e.target.closest("[data-view]");
      if (viewBtn) {
        state.view = viewBtn.dataset.view;
        document.querySelectorAll("[data-view]").forEach((b) =>
          b.classList.toggle("active", b.dataset.view === state.view)
        );
        renderVideos();
        return;
      }

      const aspectBtn = e.target.closest("[data-aspect]");
      if (aspectBtn) {
        setPlayerAspect(aspectBtn.dataset.aspect);
        return;
      }

      const scopeChip = e.target.closest("[data-scope]");
      if (scopeChip) {
        state.activeScope = scopeChip.dataset.scope;
        document.querySelectorAll(".scope-chip").forEach((c) =>
          c.classList.toggle("active", c === scopeChip)
        );
      }
    });

    document.addEventListener("keydown", (e) => {
      if (state.activeVideoId) {
        if (e.key === "Escape") {
          e.preventDefault();
          closeModal();
          return;
        }
        if (e.key === "Tab") {
          trapModalFocus(e);
          return;
        }
        const tag = e.target?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
          if (e.key === "ArrowRight") stepModal(1);
          if (e.key === "ArrowLeft") stepModal(-1);
        }
        return;
      }
      // Restrict manual keyboard activation to non-native controls (e.g. <article>)
      // so <button data-video-id> cards never double-open via keydown + native click.
      if (
        (e.key === "Enter" || e.key === " ") &&
        e.target.matches("[data-video-id]:not(button):not(a)")
      ) {
        e.preventDefault();
        openModal(e.target.dataset.videoId);
      }
    });

    const searchInput = document.getElementById("searchInput");
    searchInput?.addEventListener("input", (e) => {
      const value = e.target.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        state.search = value;
        renderVideos();
      }, SEARCH_DEBOUNCE_MS);
    });
    searchInput?.addEventListener("search", (e) => {
      clearTimeout(searchTimer);
      state.search = e.target.value;
      renderVideos();
    });

    document.getElementById("formatFilter")?.addEventListener("change", (e) => {
      state.format = e.target.value;
      renderVideos();
    });
    document.getElementById("sortSelect")?.addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderVideos();
    });
    document.getElementById("resetFiltersBtn")?.addEventListener("click", () => {
      clearTimeout(searchTimer);
      state.category = "all";
      state.format = "all";
      state.search = "";
      state.sort = "curated";
      if (searchInput) searchInput.value = "";
      const formatEl = document.getElementById("formatFilter");
      const sortEl = document.getElementById("sortSelect");
      if (formatEl) formatEl.value = "all";
      if (sortEl) sortEl.value = "curated";
      renderTabs();
      renderVideos();
    });

    document.getElementById("closeModalBtn")?.addEventListener("click", closeModal);
    document.getElementById("prevVideoBtn")?.addEventListener("click", () => stepModal(-1));
    document.getElementById("nextVideoBtn")?.addEventListener("click", () => stepModal(1));
    modal?.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });

    iframe?.addEventListener("load", () => {
      const src = iframe.getAttribute("src");
      if (!src || src === "about:blank") return;
      if (!state.activeVideoId) return;
      if (iframe.dataset.loadToken !== String(playerLoadToken)) return;
      clearPlayerTimers();
      resetPlayerOverlay();
      iframe.style.opacity = "1";
      if (playerPoster) playerPoster.hidden = true;
    });

    document.getElementById("modalCopyLink")?.addEventListener("click", async () => {
      const video = videoMap.get(state.activeVideoId);
      if (!video) return;
      const url =
        video.source === "youtube" && video.ytId
          ? window.getYouTubeWatchUrl(video.ytId)
          : window.getDriveViewUrl(video.id);
      const copied = await copyText(url);
      if (copied) {
        showToast(video.source === "youtube" ? "YouTube link copied" : "Drive link copied");
      } else {
        showToast("Use button above to open video");
      }
    });

    document.getElementById("inquiryForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("inqName").value.trim() || "Client";
      const brand = document.getElementById("inqCompany").value.trim() || "Project";
      const notes =
        document.getElementById("inqNotes").value.trim() ||
        "Would love to discuss shoot details and availability.";
      const text = encodeURIComponent(
        `Hi ${cfg.brandName}, I'm ${name} (${brand}).\nProject: ${state.activeScope}\nDetails: ${notes}`
      );
      const waUrl = `https://wa.me/${cfg.whatsappNumber}?text=${text}`;
      const win = window.open(waUrl, "_blank", "noopener,noreferrer");
      const feedback = document.getElementById("inquiryFeedback");
      if (win) {
        if (feedback) {
          feedback.textContent = "WhatsApp message ready for +91 99305 39516.";
        }
        showToast("Opening WhatsApp…");
      } else {
        if (feedback) {
          feedback.textContent = "Popup blocked — tap the WhatsApp button above to open.";
        }
        showToast("Tap WhatsApp button above");
      }
    });
  }

  function checkDeepLink() {
    const hash = location.hash;
    if (hash.startsWith("#video=")) {
      const id = hash.slice(7);
      if (videoMap.has(id)) openModal(id);
    } else if (hash.startsWith("#category=")) {
      const cat = hash.slice(10);
      if (cat === "youtube" || catMap[cat]) {
        state.category = cat;
        renderTabs();
        renderVideos();
      }
    }
  }

  // Attach capture-phase image handlers before rendering any <img> elements
  bindImageHandlers();
  bindConnectivityListeners();
  hydrateBrand();
  renderHeroPicks();
  renderTabs();
  renderVideos();
  renderMarquee();
  renderGearKit();
  bindEvents();
  checkDeepLink();
})();
