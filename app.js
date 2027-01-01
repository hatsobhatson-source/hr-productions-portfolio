/**
 * ──────────────────────────────────────────────────────────────
 *  HR PRODUCTIONS — Calm Mobile-First Portfolio Engine
 *  Simple category panels · Best-first feed · Clean player
 *  Network-hardened for 4G/5G/Wi-Fi on iPhones & Android phones.
 * ──────────────────────────────────────────────────────────────
 */

(() => {
  const cfg = window.SITE_CONFIG;
  const videos = window.VIDEOS;
  const panels = window.PANELS;
  const catLabels = window.CATEGORY_LABELS;

  const videoMap = new Map(videos.map((v) => [v.id, v]));
  const panelMap = new Map(panels.map((p) => [p.id, p]));

  const HOME_PREVIEW_COUNT = 6;
  const PLAYER_SLOW_MS = 4500;

  const state = {
    view: "home", // "home" | panel id ("real-estate", "youtube", "all", etc.)
    activeVideoId: null,
    playerToken: 0,
    slowTimer: null,
    reconnectTimer: null,
    lastFocused: null,
  };

  // ── Network-Aware Thumbnail Resolution ───────────────────────
  function getNetProfile() {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const saveData = Boolean(conn && conn.saveData);
    const type = (conn && conn.effectiveType) || "";
    const slow = saveData || type === "slow-2g" || type === "2g" || type === "3g";
    const mobile = window.matchMedia("(max-width: 679px)").matches;
    return { slow, mobile };
  }

  function getThumbCandidates(video, forPoster = false) {
    if (!video) return [];
    const { slow, mobile } = getNetProfile();

    if (video.source === "youtube" && video.ytId) {
      if (forPoster) {
        return slow
          ? [window.getYouTubeMqThumbUrl(video.ytId), window.getYouTubeAltThumbUrl(video.ytId)]
          : [window.getYouTubeThumbUrl(video.ytId), window.getYouTubeAltThumbUrl(video.ytId), window.getYouTubeMqThumbUrl(video.ytId)];
      }
      if (slow) return [window.getYouTubeMqThumbUrl(video.ytId), window.getYouTubeAltThumbUrl(video.ytId)];
      if (mobile) return [window.getYouTubeAltThumbUrl(video.ytId), window.getYouTubeMqThumbUrl(video.ytId)];
      return [window.getYouTubeThumbUrl(video.ytId), window.getYouTubeAltThumbUrl(video.ytId), window.getYouTubeMqThumbUrl(video.ytId)];
    }

    if (video.customPoster) return [video.customPoster];

    const size = forPoster ? (slow ? 480 : 720) : slow ? 360 : mobile ? 480 : 720;
    return [window.getDriveThumbUrl(video.id, size), window.getDriveAltThumbUrl(video.id, size)];
  }

  function countForPanel(panelId) {
    if (panelId === "all") return videos.length;
    if (panelId === "youtube") return videos.filter((v) => v.source === "youtube").length;
    return videos.filter((v) => v.category === panelId).length;
  }

  function videosForPanel(panelId) {
    if (panelId === "home") return videos.slice(0, HOME_PREVIEW_COUNT);
    if (panelId === "all") return videos;
    if (panelId === "youtube") return videos.filter((v) => v.source === "youtube");
    return videos.filter((v) => v.category === panelId);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function waLink(message) {
    return `https://wa.me/${cfg.whatsappNumber}?text=${encodeURIComponent(message)}`;
  }

  function safeReplaceHash(hash) {
    try {
      history.replaceState(null, "", hash);
    } catch {
      // Ignore in restricted file:// or sandboxed frames
    }
  }

  // ── Safe Image Fallback & YouTube 120×90 Stub Detection ──────
  function isYouTubeStub(img) {
    const src = img.currentSrc || img.src || "";
    return src.includes("i.ytimg.com") && src.includes("maxresdefault") && img.naturalWidth <= 120 && img.naturalHeight <= 90;
  }

  function advanceThumb(img) {
    const videoId = img.dataset.thumbId;
    const video = videoMap.get(videoId);
    const list = getThumbCandidates(video, img.id === "playerPoster");
    const nextIdx = Number(img.dataset.thumbStep || 0) + 1;

    if (nextIdx < list.length) {
      img.dataset.thumbStep = String(nextIdx);
      img.src = list[nextIdx];
      return;
    }

    // Final graceful slate fallback (no broken image icon)
    if (img.id === "playerPoster") {
      img.hidden = true;
      return;
    }
    img.dataset.thumbFailed = "1";
    img.style.display = "none";
    const parent = img.parentElement;
    if (parent && !parent.querySelector(".thumb-fallback")) {
      const div = document.createElement("div");
      div.className = "thumb-fallback";
      const span = document.createElement("span");
      span.textContent = video ? video.title : "HR Productions";
      const small = document.createElement("small");
      small.textContent = video ? catLabels[video.category] || "Video" : "";
      div.append(span, small);
      parent.prepend(div);
    }
  }

  function bindImageHandlers() {
    document.addEventListener(
      "error",
      (e) => {
        const el = e.target;
        if (el instanceof HTMLImageElement && el.dataset.thumbId) {
          advanceThumb(el);
        }
      },
      true
    );
    document.addEventListener(
      "load",
      (e) => {
        const el = e.target;
        if (el instanceof HTMLImageElement && el.dataset.thumbId && isYouTubeStub(el)) {
          advanceThumb(el);
        }
      },
      true
    );
  }

  function retryFailedThumbnails() {
    document.querySelectorAll('img[data-thumb-failed="1"]').forEach((img) => {
      const video = videoMap.get(img.dataset.thumbId);
      const list = getThumbCandidates(video);
      if (!list.length) return;
      img.dataset.thumbFailed = "";
      img.dataset.thumbStep = "0";
      img.style.display = "";
      img.parentElement?.querySelector(".thumb-fallback")?.remove();
      const sep = list[0].includes("?") ? "&" : "?";
      img.src = `${list[0]}${sep}r=${Date.now()}`;
    });
  }

  // ── Online / Offline Banner ──────────────────────────────────
  function updateOfflineState() {
    const banner = document.getElementById("offlineBanner");
    const text = document.getElementById("offlineBannerText");
    if (!banner || !text) return;

    clearTimeout(state.reconnectTimer);
    if (!navigator.onLine) {
      banner.classList.remove("online");
      text.textContent = "You're offline — videos need internet.";
      banner.hidden = false;
    } else if (!banner.hidden) {
      banner.classList.add("online");
      text.textContent = "Back online.";
      retryFailedThumbnails();
      state.reconnectTimer = setTimeout(() => {
        banner.hidden = true;
        banner.classList.remove("online");
      }, 2200);
    }
  }

  // ── Render Category Panels ───────────────────────────────────
  function renderPanels() {
    const grid = document.getElementById("panelsGrid");
    if (!grid) return;

    grid.innerHTML = panels
      .map((panel) => {
        const coverVideo = videoMap.get(panel.coverVideoId);
        const src = coverVideo ? getThumbCandidates(coverVideo)[0] : "";
        const count = countForPanel(panel.id);
        return `
        <button type="button" class="panel-card" data-open-panel="${panel.id}">
          ${
            src
              ? `<img src="${escapeHtml(src)}" alt="" data-thumb-id="${escapeHtml(panel.coverVideoId)}" data-thumb-step="0" loading="eager" decoding="async" referrerpolicy="no-referrer" />`
              : ""
          }
          <span class="panel-count">${count}</span>
          <span class="panel-title">${escapeHtml(panel.label)}</span>
          <span class="panel-sub">${escapeHtml(panel.subtitle)}</span>
        </button>`;
      })
      .join("");
  }

  // ── Render Quick-Switch Pills inside a Panel ─────────────────
  function renderQuickPills() {
    const wrap = document.getElementById("quickPills");
    if (!wrap) return;
    wrap.innerHTML = panels
      .map(
        (p) => `
      <button type="button" role="tab" aria-selected="${state.view === p.id}" class="quick-pill ${state.view === p.id ? "active" : ""}" data-open-panel="${p.id}">
        ${escapeHtml(p.label)} (${countForPanel(p.id)})
      </button>`
      )
      .join("");
  }

  // ── Render Video Cards (Clean, Minimal, Best First) ──────────
  function renderFeed() {
    const isHome = state.view === "home";
    const panelsSection = document.getElementById("homePanels");
    const homeFeedHead = document.getElementById("homeFeedHead");
    const feedTopbar = document.getElementById("feedTopbar");
    const quickPills = document.getElementById("quickPills");
    const showMoreWrap = document.getElementById("showMoreWrap");
    const listEl = document.getElementById("videoList");
    const contextWaCta = document.getElementById("contextWaCta");
    const contextWaTitle = document.getElementById("contextWaTitle");

    panelsSection.classList.toggle("hidden", !isHome);
    homeFeedHead.classList.toggle("hidden", !isHome);
    showMoreWrap.classList.toggle("hidden", !isHome);
    feedTopbar.classList.toggle("hidden", isHome);
    quickPills.classList.toggle("hidden", isHome);

    const items = videosForPanel(state.view);
    if (!isHome) {
      const panel = panelMap.get(state.view);
      document.getElementById("feedHeading").textContent = panel ? panel.label : "All Work";
      document.getElementById("feedCount").textContent = `${items.length}`;
      renderQuickPills();

      const waPrompt = panel ? panel.waPrompt : panelMap.get("all").waPrompt;
      contextWaCta.href = waLink(waPrompt);
      contextWaTitle.textContent = panel && panel.id !== "all"
        ? `Need a ${panel.label} video like these?`
        : "Need a video like these?";
    } else {
      contextWaCta.href = waLink(panelMap.get("all").waPrompt);
      contextWaTitle.textContent = "Planning a shoot in Navi Mumbai, Thane or Mumbai?";
    }

    listEl.innerHTML = items
      .map((v, idx) => {
        const src = getThumbCandidates(v)[0];
        const metaParts = [v.client, v.location].filter(Boolean).join(" · ");
        return `
        <article class="video-card" tabindex="0" role="button" data-video-id="${escapeHtml(v.id)}" aria-label="Play ${escapeHtml(v.title)}">
          <div class="video-thumb">
            <img
              src="${escapeHtml(src)}"
              alt="${escapeHtml(v.title)}"
              data-thumb-id="${escapeHtml(v.id)}"
              data-thumb-step="0"
              loading="${idx < 4 ? "eager" : "lazy"}"
              decoding="async"
              referrerpolicy="no-referrer"
            />
            ${v.duration ? `<span class="video-duration">${escapeHtml(v.duration)}</span>` : ""}
            <span class="quiet-play" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="7 5 19 12 7 19 7 5"/></svg>
            </span>
          </div>
          <div class="video-caption">
            <h3 class="video-title">${escapeHtml(v.title)}</h3>
            <p class="video-meta">${escapeHtml(metaParts)}</p>
          </div>
        </article>`;
      })
      .join("");
  }

  function renderGear() {
    const el = document.getElementById("gearList");
    if (!el || !window.GEAR_KIT) return;
    el.innerHTML = window.GEAR_KIT.map(
      (g) => `
      <div class="gear-row">
        <small>${escapeHtml(g.role)}</small>
        <strong>${escapeHtml(g.name)}</strong>
      </div>`
    ).join("");
  }

  function switchView(viewId, updateUrl = true) {
    state.view = viewId === "home" || panelMap.has(viewId) ? viewId : "home";
    renderFeed();
    if (updateUrl) {
      safeReplaceHash(state.view === "home" ? "#top" : `#category=${state.view}`);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ── Distraction-Free Video Player Modal ──────────────────────
  const modal = document.getElementById("videoModal");
  const playerFrame = document.getElementById("playerFrame");
  const playerPoster = document.getElementById("playerPoster");
  const playerLoader = document.getElementById("playerLoader");
  const playerLoaderText = document.getElementById("playerLoaderText");
  const slowFallback = document.getElementById("playerSlowFallback");
  const slowOpen = document.getElementById("playerSlowOpen");
  const iframe = document.getElementById("modalIframe");

  function clearPlayerTimers() {
    if (state.slowTimer) {
      clearTimeout(state.slowTimer);
      state.slowTimer = null;
    }
  }

  function openModal(videoId) {
    const video = videoMap.get(videoId);
    if (!video || !modal) return;

    if (!state.activeVideoId) {
      state.lastFocused = document.activeElement;
    }
    state.activeVideoId = video.id;
    clearPlayerTimers();
    const token = ++state.playerToken;

    const isYt = video.source === "youtube" && video.ytId;
    const externalUrl = isYt
      ? window.getYouTubeWatchUrl(video.ytId)
      : window.getDriveViewUrl(video.id);

    document.getElementById("modalTitle").textContent = video.title;
    document.getElementById("modalMeta").textContent = [video.client, video.location, video.duration]
      .filter(Boolean)
      .join(" · ");
    document.getElementById("modalOpenExternal").href = externalUrl;
    document.getElementById("modalWaCta").href = waLink(
      `Hi HR Productions, I just watched "${video.title}" on your portfolio and would love something similar!`
    );
    slowOpen.href = externalUrl;
    slowOpen.textContent = isYt ? "Open on YouTube ↗" : "Open in Drive ↗";

    // Match aspect ratio naturally — no confusing toggle clutter!
    playerFrame.classList.toggle("vertical", video.format === "reel");
    playerFrame.classList.remove("loaded");

    // Show crisp poster immediately while player buffers
    const posterCandidates = getThumbCandidates(video, true);
    if (posterCandidates.length) {
      playerPoster.dataset.thumbId = video.id;
      playerPoster.dataset.thumbStep = "0";
      playerPoster.hidden = false;
      playerPoster.src = posterCandidates[0];
    } else {
      playerPoster.hidden = true;
    }

    // Reset loader + slow fallback
    slowFallback.hidden = true;
    playerLoader.classList.remove("slow");
    playerLoader.hidden = false;
    playerLoaderText.textContent = navigator.onLine ? "Loading…" : "Offline — connect to play";

    iframe.removeAttribute("src");
    iframe.src = isYt
      ? window.getYouTubeEmbedUrl(video.ytId)
      : window.getDrivePreviewUrl(video.id);

    if (!navigator.onLine) {
      playerLoader.classList.add("slow");
      slowFallback.hidden = false;
    } else {
      state.slowTimer = setTimeout(() => {
        if (state.playerToken !== token) return;
        playerLoader.classList.add("slow");
        playerLoaderText.textContent = "Still loading…";
        slowFallback.hidden = false;
      }, PLAYER_SLOW_MS);
    }

    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    modal.scrollTop = 0;
    document.body.classList.add("modal-open");
    document.getElementById("closeModalBtn")?.focus({ preventScroll: true });
    safeReplaceHash(`#video=${video.id}`);
  }

  function closeModal() {
    if (!modal || !state.activeVideoId) return;
    clearPlayerTimers();
    state.playerToken++;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    iframe.removeAttribute("src");
    playerFrame.classList.remove("loaded");
    playerPoster.hidden = true;
    slowFallback.hidden = true;
    playerLoader.classList.remove("slow");
    state.activeVideoId = null;
    safeReplaceHash(state.view === "home" ? "#top" : `#category=${state.view}`);
    if (state.lastFocused && typeof state.lastFocused.focus === "function") {
      state.lastFocused.focus({ preventScroll: true });
    }
    state.lastFocused = null;
  }

  function stepModal(delta) {
    if (!state.activeVideoId) return;
    const pool = state.view === "home" ? videos : videosForPanel(state.view);
    const list = pool.some((v) => v.id === state.activeVideoId) ? pool : videos;
    const idx = list.findIndex((v) => v.id === state.activeVideoId);
    openModal(list[(idx + delta + list.length) % list.length].id);
  }

  function trapFocus(e) {
    if (e.key !== "Tab" || !state.activeVideoId) return;
    const items = [...modal.querySelectorAll('a[href], button:not([disabled])')].filter(
      (el) => !el.hidden && el.offsetParent !== null
    );
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  // ── Events ───────────────────────────────────────────────────
  function bindEvents() {
    document.addEventListener("click", (e) => {
      const panelBtn = e.target.closest("[data-open-panel]");
      if (panelBtn) {
        switchView(panelBtn.dataset.openPanel);
        return;
      }

      const card = e.target.closest("[data-video-id]");
      if (card) {
        openModal(card.dataset.videoId);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (state.activeVideoId) {
        if (e.key === "Escape") closeModal();
        else if (e.key === "ArrowRight") stepModal(1);
        else if (e.key === "ArrowLeft") stepModal(-1);
        else trapFocus(e);
        return;
      }
      if (
        (e.key === "Enter" || e.key === " ") &&
        e.target.matches("[data-video-id]:not(button):not(a)")
      ) {
        e.preventDefault();
        openModal(e.target.dataset.videoId);
      }
    });

    document.getElementById("brandHomeLink")?.addEventListener("click", (e) => {
      e.preventDefault();
      switchView("home");
    });
    document.getElementById("backToPanelsBtn")?.addEventListener("click", () => switchView("home"));
    document.getElementById("viewAllBtn")?.addEventListener("click", () => switchView("all"));
    document.getElementById("showMoreBtn")?.addEventListener("click", () => switchView("all"));

    document.getElementById("closeModalBtn")?.addEventListener("click", closeModal);
    document.getElementById("prevVideoBtn")?.addEventListener("click", () => stepModal(-1));
    document.getElementById("nextVideoBtn")?.addEventListener("click", () => stepModal(1));
    modal?.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });

    iframe?.addEventListener("load", () => {
      if (!state.activeVideoId || !iframe.getAttribute("src")) return;
      clearPlayerTimers();
      playerFrame.classList.add("loaded");
      playerLoader.hidden = true;
      slowFallback.hidden = true;
      playerPoster.hidden = true;
    });

    window.addEventListener("offline", updateOfflineState);
    window.addEventListener("online", updateOfflineState);
  }

  function applyHash() {
    const hash = location.hash;
    if (hash.startsWith("#video=")) {
      const id = hash.slice(7);
      if (videoMap.has(id)) openModal(id);
    } else if (hash.startsWith("#category=")) {
      const cat = hash.slice(10);
      if (panelMap.has(cat)) switchView(cat, false);
    }
  }

  // ── Boot ─────────────────────────────────────────────────────
  bindImageHandlers();
  renderPanels();
  renderFeed();
  renderGear();
  bindEvents();
  updateOfflineState();
  applyHash();
})();
