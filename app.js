const { site, posts } = window.BLOG_DATA;
const app = document.querySelector("#app");
const sortedPosts = [...posts].sort((a, b) => b.date.localeCompare(a.date));
const categories = ["全部", ...new Set(sortedPosts.map((post) => post.category).filter(Boolean))];
const archiveState = { query: "", category: "全部" };

function escapeHTML(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "'": "&#39;",
    '"': "&quot;"
  })[character]);
}

function postHref(post) {
  return `#/post/${encodeURIComponent(post.slug)}`;
}

function countLabel(value) {
  return String(value).padStart(2, "0");
}

function renderEmpty(title = "NO_ENTRIES_YET", description = "这里还没有记录，等待你写下第一篇内容。") {
  return `
    <div class="empty-state">
      <div class="empty-glyph" aria-hidden="true"></div>
      <h3>${escapeHTML(title)}</h3>
      <p>${escapeHTML(description)}</p>
    </div>
  `;
}

function renderPostRows(items) {
  return `
    <div class="log-list">
      ${items.map((post) => {
        const number = String(sortedPosts.length - sortedPosts.indexOf(post)).padStart(3, "0");
        return `
          <article>
            <a class="log-row" href="${postHref(post)}">
              <span class="log-index">LOG_${number}</span>
              <time datetime="${escapeHTML(post.date)}">${escapeHTML(post.date)}</time>
              <div class="log-main">
                <h3>${escapeHTML(post.title)}</h3>
                ${post.excerpt ? `<p>${escapeHTML(post.excerpt)}</p>` : ""}
              </div>
              <span class="log-category">${escapeHTML(post.category || "未分类")}</span>
              <span class="log-arrow" aria-hidden="true">→</span>
            </a>
          </article>
        `;
      }).join("")}
    </div>
  `;
}

function renderHome() {
  const recentPosts = sortedPosts.slice(0, 5);
  const latestDate = sortedPosts[0]?.date || "----------";

  app.innerHTML = `
    <section class="hero" aria-labelledby="home-title">
      <div class="terminal">
        <div class="terminal-body">
          <h1 id="home-title">${escapeHTML(site.title)}</h1>
        </div>
      </div>
    </section>

    <section class="stats-grid" aria-label="博客统计">
      <div class="stat">
        <span class="stat-label">ENTRIES</span>
        <strong class="stat-value">${countLabel(sortedPosts.length)}</strong>
      </div>
      <div class="stat">
        <span class="stat-label">CATEGORIES</span>
        <strong class="stat-value">${countLabel(categories.length - 1)}</strong>
      </div>
      <div class="stat">
        <span class="stat-label">LATEST_ENTRY</span>
        <strong class="stat-value">${escapeHTML(latestDate)}</strong>
      </div>
    </section>

    <section class="log-section" aria-labelledby="recent-title">
      <header class="section-header">
        <div>
          <p class="section-kicker">01 / DIRECTORY</p>
          <h2 id="recent-title">最近记录</h2>
        </div>
        <a class="text-link" href="#/logs">ALL_LOGS →</a>
      </header>
      ${recentPosts.length ? renderPostRows(recentPosts) : renderEmpty()}
    </section>
  `;

  document.title = `${site.name} · ${site.slogan}`;
}

function getFilteredPosts() {
  const query = archiveState.query.trim().toLowerCase();
  return sortedPosts.filter((post) => {
    const inCategory = archiveState.category === "全部" || post.category === archiveState.category;
    if (!inCategory) return false;
    if (!query) return true;
    const searchable = [post.title, post.excerpt, post.category, ...(post.tags || [])].join(" ").toLowerCase();
    return searchable.includes(query);
  });
}

function getResultsMarkup() {
  const filteredPosts = getFilteredPosts();
  if (!filteredPosts.length) {
    return sortedPosts.length
      ? renderEmpty("NO_MATCHES", "没有找到匹配的记录，请尝试其他关键词。")
      : renderEmpty();
  }
  return renderPostRows(filteredPosts);
}

function updateLogResults() {
  const results = document.querySelector("#log-results");
  if (!results) return;
  const filteredPosts = getFilteredPosts();
  results.innerHTML = getResultsMarkup();
  document.querySelector("#result-count").textContent = `${countLabel(filteredPosts.length)} RESULTS`;
  document.querySelectorAll("[data-category]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.category === archiveState.category));
  });
}

function renderLogs() {
  app.innerHTML = `
    <section class="page-heading">
      <p class="command"><span aria-hidden="true">&gt;</span>ls -la /logs</p>
      <h1>记录归档<span class="title-count">[${countLabel(sortedPosts.length)}]</span></h1>
      <p>按时间排列，只保留真实写下的内容。</p>
    </section>

    <section class="archive-results" aria-label="记录列表">
      <div class="archive-tools">
        <label class="search-box" for="log-search">
          <span aria-hidden="true">&gt;</span>
          <input id="log-search" type="search" placeholder="搜索标题、摘要或标签..." autocomplete="off" spellcheck="false" value="${escapeHTML(archiveState.query)}" />
          <kbd>/</kbd>
        </label>
        <div class="filter-bar" aria-label="按分类筛选">
          ${categories.map((category) => `
            <button class="filter-button" type="button" data-category="${escapeHTML(category)}" aria-pressed="${category === archiveState.category}">${escapeHTML(category)}</button>
          `).join("")}
        </div>
      </div>
      <p class="result-count" id="result-count" role="status">${countLabel(getFilteredPosts().length)} RESULTS</p>
      <div id="log-results">${getResultsMarkup()}</div>
    </section>
  `;

  document.title = `记录归档 · ${site.name}`;
}

function renderContent(content) {
  const paragraphs = String(content || "").split(/\n\s*\n/).map((item) => item.trim()).filter(Boolean);
  if (!paragraphs.length) return "<p>这篇记录还没有正文。</p>";
  return paragraphs.map((paragraph) => `<p>${escapeHTML(paragraph).replace(/\n/g, "<br>")}</p>`).join("");
}

function renderPostNav(post) {
  const index = sortedPosts.indexOf(post);
  const newerPost = sortedPosts[index - 1];
  const olderPost = sortedPosts[index + 1];
  if (!newerPost && !olderPost) return "";

  return `
    <nav class="post-nav" aria-label="相邻记录">
      ${newerPost
        ? `<a href="${postHref(newerPost)}"><span>← NEWER</span><strong>${escapeHTML(newerPost.title)}</strong></a>`
        : "<span></span>"}
      ${olderPost
        ? `<a href="${postHref(olderPost)}"><span>OLDER →</span><strong>${escapeHTML(olderPost.title)}</strong></a>`
        : "<span></span>"}
    </nav>
  `;
}

function renderPost(post) {
  app.innerHTML = `
    <article class="article-page">
      <a class="back-link" href="#/logs">← BACK_TO_LOGS</a>
      <header class="article-header">
        <div class="article-meta">
          <time datetime="${escapeHTML(post.date)}">${escapeHTML(post.date)}</time>
          <span>[${escapeHTML(post.category || "未分类")}]</span>
        </div>
        <h1>${escapeHTML(post.title)}</h1>
        ${post.excerpt ? `<p>${escapeHTML(post.excerpt)}</p>` : ""}
        ${post.tags?.length ? `<div class="tag-list">${post.tags.map((tag) => `<span>#${escapeHTML(tag)}</span>`).join("")}</div>` : ""}
      </header>
      <div class="article-content">${renderContent(post.content)}</div>
      ${renderPostNav(post)}
    </article>
  `;

  document.title = `${post.title} · ${site.name}`;
}

function renderNotFound() {
  app.innerHTML = `
    <section class="not-found">
      <strong>404</strong>
      <h1>ENTRY_NOT_FOUND</h1>
      <p>这个页面不存在，或这条记录已经被移除。</p>
      <a class="button" href="#/">RETURN_HOME →</a>
    </section>
  `;
  document.title = `404 · ${site.name}`;
}

function renderRoute() {
  const path = window.location.hash.slice(1) || "/";
  let activeNav = "home";

  if (path === "/") {
    renderHome();
  } else if (path === "/logs") {
    activeNav = "logs";
    renderLogs();
  } else if (path.startsWith("/post/")) {
    activeNav = "logs";
    let slug = "";
    try {
      slug = decodeURIComponent(path.slice(6));
    } catch {
      renderNotFound();
    }
    if (slug) {
      const post = sortedPosts.find((item) => item.slug === slug);
      if (post) renderPost(post);
      else renderNotFound();
    } else {
      renderNotFound();
    }
  } else {
    renderNotFound();
  }

  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === activeNav) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function initMusicPlayer() {
  const player = document.querySelector("#music-player");
  const toggle = document.querySelector("#music-toggle");
  const volumeControl = document.querySelector("#music-volume");
  const audio = document.querySelector("#background-music");
  const tracks = Array.isArray(site.playlist)
    ? site.playlist.filter((track) => track && typeof track.src === "string" && track.src.trim())
    : [];
  let trackIndex = 0;
  let lastVolume = 0.35;

  function updateVolume() {
    const value = Math.round(audio.volume * 100);
    volumeControl.value = String(value);
    volumeControl.style.setProperty("--volume-level", `${value}%`);
    volumeControl.setAttribute("aria-valuetext", `${value}%`);
  }

  function updateState() {
    if (!tracks.length) {
      player.dataset.state = "empty";
      return;
    }

    const state = audio.muted || audio.volume === 0 ? "muted" : audio.paused ? "blocked" : "playing";
    const action = state === "playing" ? "静音" : state === "muted" ? "取消静音" : "播放音乐";
    const title = String(tracks[trackIndex].title || "背景音乐");
    player.dataset.state = state;
    toggle.setAttribute("aria-label", action);
    toggle.title = `${action} · ${title}`;
  }

  function loadTrack() {
    audio.src = tracks[trackIndex].src.trim();
    audio.load();
  }

  async function attemptPlay() {
    try {
      await audio.play();
    } catch {
      player.dataset.state = "blocked";
    }
    updateState();
  }

  toggle.addEventListener("click", () => {
    if (audio.paused) {
      audio.muted = false;
      if (audio.volume === 0) audio.volume = lastVolume;
      updateVolume();
      attemptPlay();
      return;
    }

    audio.muted = !audio.muted;
    if (!audio.muted && audio.volume === 0) audio.volume = lastVolume;
    updateVolume();
    updateState();
  });

  volumeControl.addEventListener("input", () => {
    const value = Number(volumeControl.value) / 100;
    if (value > 0) lastVolume = value;
    audio.volume = value;
    audio.muted = value === 0;
    updateVolume();
    if (value > 0 && audio.paused) attemptPlay();
    updateState();
  });

  audio.addEventListener("play", updateState);
  audio.addEventListener("pause", updateState);
  audio.addEventListener("volumechange", updateState);
  audio.addEventListener("ended", () => {
    trackIndex = (trackIndex + 1) % tracks.length;
    loadTrack();
    attemptPlay();
  });

  audio.volume = lastVolume;
  updateVolume();

  if (!tracks.length) {
    updateState();
    return;
  }

  toggle.disabled = false;
  volumeControl.disabled = false;
  loadTrack();
  attemptPlay();
}

initMusicPlayer();

app.addEventListener("input", (event) => {
  if (event.target.id !== "log-search") return;
  archiveState.query = event.target.value;
  updateLogResults();
});

app.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  archiveState.category = button.dataset.category;
  updateLogResults();
});

document.addEventListener("keydown", (event) => {
  if (window.location.hash !== "#/logs") return;
  const target = event.target;
  const isTyping = target.matches("input, textarea") || target.isContentEditable;

  if (event.key === "/" && !isTyping && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault();
    document.querySelector("#log-search")?.focus();
  }

  if (event.key === "Escape" && target.id === "log-search" && target.value) {
    target.value = "";
    archiveState.query = "";
    updateLogResults();
  }
});

window.addEventListener("hashchange", () => {
  renderRoute();
  window.scrollTo({ top: 0, behavior: "auto" });
  app.focus({ preventScroll: true });
});

document.querySelectorAll("[data-site-name]").forEach((element) => {
  element.textContent = site.name;
});
document.querySelector('meta[name="description"]').content = site.description;
document.querySelector("#current-year").textContent = new Date().getFullYear();

renderRoute();
