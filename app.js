const { site, posts: bundledPosts } = window.BLOG_DATA;
const app = document.querySelector("#app");
const remotePosts = [];
let sortedPosts = [];
let categories = ["全部"];
const archiveState = { query: "", category: "全部" };

const GITHUB = {
  owner: "Gao-Shu-Yi",
  repo: "kata-blog",
  branch: "main",
  path: "posts.json"
};
const TOKEN_KEY = "kata-gh-token";

function collectPosts() {
  const seen = new Set();
  return [...bundledPosts, ...remotePosts].filter((post) => {
    if (!post || !post.slug || seen.has(post.slug)) return false;
    seen.add(post.slug);
    return true;
  });
}

function refreshCollections() {
  sortedPosts = collectPosts().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  categories = ["全部", ...new Set(sortedPosts.map((post) => post.category).filter(Boolean))];
}

async function loadRemotePosts() {
  try {
    const response = await fetch(`posts.json?v=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json();
    if (Array.isArray(data)) remotePosts.splice(0, remotePosts.length, ...data);
  } catch {
    // 离线或文件缺失时继续使用内置文章
  }
}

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

function slugify(title) {
  const ascii = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .trim()
    .replace(/\s+/g, "-");
  return ascii || `entry-${Date.now().toString(36)}`;
}

function uniqueSlug(base) {
  const used = new Set(collectPosts().map((post) => post.slug));
  if (!used.has(base)) return base;
  let index = 2;
  while (used.has(`${base}-${index}`)) index += 1;
  return `${base}-${index}`;
}

function encodeBase64(text) {
  const bytes = new TextEncoder().encode(text);
  const chunk = 0x8000;
  let binary = "";
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

function decodeBase64(content) {
  const binary = atob(String(content).replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function renderWrite() {
  const hasToken = Boolean(localStorage.getItem(TOKEN_KEY));
  const today = new Date().toISOString().slice(0, 10);

  app.innerHTML = `
    <section class="page-heading">
      <p class="command"><span aria-hidden="true">&gt;</span>vim posts.json</p>
      <h1>写记录</h1>
      <p>填好后直接保存，会提交到 GitHub，约一分钟后在公开页面生效。</p>
    </section>

    <section class="write-page">
      <form class="write-form" id="write-form">
        <label class="write-field">
          <span>标题 TITLE</span>
          <input id="write-title" name="title" type="text" required maxlength="120" autocomplete="off" placeholder="今天想记下什么" />
        </label>

        <div class="write-grid">
          <label class="write-field">
            <span>日期 DATE</span>
            <input id="write-date" name="date" type="date" value="${today}" required />
          </label>
          <label class="write-field">
            <span>分类 CATEGORY</span>
            <input id="write-category" name="category" type="text" maxlength="20" autocomplete="off" placeholder="生活" />
          </label>
        </div>

        <label class="write-field">
          <span>标签 TAGS</span>
          <input id="write-tags" name="tags" type="text" autocomplete="off" placeholder="用逗号分隔，可留空" />
        </label>

        <label class="write-field">
          <span>摘要 EXCERPT</span>
          <input id="write-excerpt" name="excerpt" type="text" maxlength="160" autocomplete="off" placeholder="可选，一行短描述" />
        </label>

        <label class="write-field">
          <span>正文 CONTENT</span>
          <textarea id="write-content" name="content" required placeholder="空行分段。"></textarea>
        </label>

        <div class="write-actions">
          <button class="button" type="submit" id="write-save">SAVE_AND_PUBLISH →</button>
          <p class="write-status" id="write-status" role="status" data-state="idle">等待输入。</p>
        </div>
      </form>

      <section class="write-token" aria-label="GitHub 授权">
        <h2>GitHub 授权</h2>
        <p>需要一个对 ${escapeHTML(GITHUB.owner)}/${escapeHTML(GITHUB.repo)} 有 Contents 读写权限的 Token。它只保存在本机浏览器，不会写进仓库。</p>
        <div class="write-token-row">
          <input id="write-token" type="password" autocomplete="off" spellcheck="false" placeholder="${hasToken ? "已保存，留空则继续使用" : "粘贴 GitHub Token"}" />
          <button type="button" id="write-token-save">保存_TOKEN</button>
          <button type="button" id="write-token-clear">清除</button>
        </div>
        <p class="write-token-hint">创建地址：github.com/settings/tokens?type=beta</p>
      </section>
    </section>
  `;

  document.title = `写记录 · ${site.name}`;
}

async function publishPost(post, token, setStatus) {
  const endpoint = `https://api.github.com/repos/${GITHUB.owner}/${GITHUB.repo}/contents/${GITHUB.path}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28"
  };

  const current = await fetch(`${endpoint}?ref=${GITHUB.branch}&t=${Date.now()}`, { headers });
  let sha;
  let list = [];

  if (current.ok) {
    const info = await current.json();
    sha = info.sha;
    try {
      const parsed = JSON.parse(decodeBase64(info.content));
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      throw new Error("posts.json 解析失败，请先在仓库中修正该文件。");
    }
  } else if (current.status === 401) {
    throw new Error("Token 无效或已过期，请重新填写。");
  } else if (current.status === 403) {
    throw new Error("Token 权限不足，需要 Contents 读写权限。");
  } else if (current.status !== 404) {
    throw new Error(`读取仓库失败（HTTP ${current.status}）。`);
  }

  setStatus("正在提交…");
  const body = {
    message: `新增记录：${post.title}`,
    content: encodeBase64(`${JSON.stringify([post, ...list], null, 2)}\n`),
    branch: GITHUB.branch
  };
  if (sha) body.sha = sha;

  const response = await fetch(endpoint, {
    method: "PUT",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (response.status === 409) throw new Error("仓库刚刚被修改，请再点一次保存。");
  if (response.status === 401) throw new Error("Token 无效或已过期，请重新填写。");
  if (response.status === 403) throw new Error("Token 权限不足，需要 Contents 读写权限。");
  if (!response.ok) throw new Error(`提交失败（HTTP ${response.status}）。`);

  const result = await response.json();
  return result.commit?.sha || "";
}

async function handleWrite(event) {
  event.preventDefault();
  const status = document.querySelector("#write-status");
  const setStatus = (message, state = "idle") => {
    if (!status) return;
    status.textContent = message;
    status.dataset.state = state;
  };

  const title = document.querySelector("#write-title").value.trim();
  const content = document.querySelector("#write-content").value.trim();
  const tokenInput = document.querySelector("#write-token");
  const token = (tokenInput.value.trim() || localStorage.getItem(TOKEN_KEY) || "").trim();

  if (!title || !content) {
    setStatus("标题和正文不能为空。", "error");
    return;
  }
  if (!token) {
    setStatus("请先填写并保存 GitHub Token。", "error");
    tokenInput.focus();
    return;
  }

  const post = {
    slug: uniqueSlug(slugify(title)),
    title,
    date: document.querySelector("#write-date").value || new Date().toISOString().slice(0, 10),
    category: document.querySelector("#write-category").value.trim() || "未分类",
    tags: document.querySelector("#write-tags").value.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean),
    excerpt: document.querySelector("#write-excerpt").value.trim(),
    content
  };

  const saveButton = document.querySelector("#write-save");
  saveButton.disabled = true;
  try {
    setStatus("正在读取仓库…");
    const sha = await publishPost(post, token, setStatus);
    remotePosts.unshift(post);
    refreshCollections();
    document.querySelector("#write-title").value = "";
    document.querySelector("#write-tags").value = "";
    document.querySelector("#write-excerpt").value = "";
    document.querySelector("#write-content").value = "";
    document.querySelector("#write-category").value = "";
    setStatus(`已提交${sha ? `（${sha.slice(0, 7)}）` : ""}，约一分钟后可在公开页面看到。`, "done");
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "提交失败，请稍后重试。", "error");
  } finally {
    saveButton.disabled = false;
  }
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
  } else if (path === "/write") {
    activeNav = "write";
    renderWrite();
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

app.addEventListener("submit", (event) => {
  if (event.target.id !== "write-form") return;
  handleWrite(event);
});

app.addEventListener("click", (event) => {
  const status = document.querySelector("#write-status");

  if (event.target.closest("#write-token-save")) {
    const input = document.querySelector("#write-token");
    const value = input.value.trim();
    if (!value) {
      if (status) {
        status.textContent = "请输入 Token 后再保存。";
        status.dataset.state = "error";
      }
      input.focus();
      return;
    }
    localStorage.setItem(TOKEN_KEY, value);
    input.value = "";
    input.placeholder = "已保存，留空则继续使用";
    if (status) {
      status.textContent = "Token 已保存在本机浏览器。";
      status.dataset.state = "done";
    }
    return;
  }

  if (event.target.closest("#write-token-clear")) {
    localStorage.removeItem(TOKEN_KEY);
    const input = document.querySelector("#write-token");
    if (input) {
      input.value = "";
      input.placeholder = "粘贴 GitHub Token";
    }
    if (status) {
      status.textContent = "已清除本机保存的 Token。";
      status.dataset.state = "idle";
    }
  }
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

async function startApp() {
  await loadRemotePosts();
  refreshCollections();
  renderRoute();
}

startApp();
