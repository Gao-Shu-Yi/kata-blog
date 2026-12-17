const { site, posts } = window.BLOG_DATA;
const app = document.querySelector("#app");
const themeToggle = document.querySelector("#theme-toggle");
const searchTrigger = document.querySelector("#search-trigger");
const sortedPosts = [...posts].sort((a, b) => new Date(b.date) - new Date(a.date));
const categories = ["全部", ...new Set(posts.map((post) => post.category))];
const archiveState = { query: "", category: "全部" };
let shouldFocusSearch = false;

const icons = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M14 7l5 5-5 5"></path></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 4 4"></path></svg>'
};

function escapeHTML(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "'": "&#39;",
    '"': "&quot;"
  })[character]);
}

function formatDate(date) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric"
  }).format(new Date(`${date}T00:00:00`));
}

function readingTime(post) {
  const length = post.content.replace(/<[^>]*>/g, "").replace(/\s/g, "").length;
  return Math.max(1, Math.ceil(length / 450));
}

function postNumber(post) {
  return String(sortedPosts.length - sortedPosts.findIndex((item) => item.slug === post.slug)).padStart(2, "0");
}

function renderCover(post, extraClass = "") {
  return `
    <div class="article-cover cover--${post.cover} ${extraClass}" aria-hidden="true">
      <span class="cover-category">${post.category}</span>
      <span class="cover-number">${postNumber(post)}</span>
    </div>
  `;
}

function renderMeta(post) {
  return `
    <div class="post-meta">
      <time datetime="${post.date}">${formatDate(post.date)}</time>
      <span class="dot" aria-hidden="true"></span>
      <span>${readingTime(post)} 分钟阅读</span>
    </div>
  `;
}

function renderPostCard(post) {
  return `
    <article class="article-card">
      <a href="#/post/${post.slug}" tabindex="-1" aria-hidden="true">${renderCover(post)}</a>
      <div class="article-card-body">
        ${renderMeta(post)}
        <h3><a href="#/post/${post.slug}">${post.title}</a></h3>
        <p>${post.excerpt}</p>
        <div class="card-footer">
          <div class="tag-list">${post.tags.map((tag) => `<span class="tag"># ${tag}</span>`).join("")}</div>
          <a class="read-more" href="#/post/${post.slug}" aria-label="阅读《${post.title}》">阅读全文 →</a>
        </div>
      </div>
    </article>
  `;
}

function renderHome() {
  const featured = posts.find((post) => post.featured) || sortedPosts[0];
  const latest = sortedPosts.filter((post) => post.slug !== featured.slug).slice(0, 3);

  app.innerHTML = `
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">A personal blog</p>
        <h1>把日常写成故事，<br />让思考留下<em>痕迹</em>。</h1>
        <p class="hero-description">${site.slogan} 这里收藏阅读、技术与生活中的微小发现，也记录一个普通人持续学习和认真生活的过程。</p>
        <div class="hero-actions">
          <a class="button button-primary" href="#/articles">开始阅读 ${icons.arrow}</a>
          <a class="button" href="#/about">关于我</a>
        </div>
        <div class="hero-stats" aria-label="博客数据">
          <div><strong>${String(posts.length).padStart(2, "0")}</strong><span>公开文章</span></div>
          <div><strong>${String(categories.length - 1).padStart(2, "0")}</strong><span>内容分类</span></div>
          <div><strong>∞</strong><span>保持好奇</span></div>
        </div>
      </div>

      <a class="feature-card" href="#/post/${featured.slug}" aria-label="阅读推荐文章：${featured.title}">
        ${renderCover(featured)}
        <div class="feature-body">
          <div class="feature-label"><span>FEATURED · 推荐</span><time datetime="${featured.date}">${formatDate(featured.date)}</time></div>
          <h2>${featured.title}</h2>
          <p>${featured.excerpt}</p>
        </div>
      </a>
    </section>

    <section class="section" aria-labelledby="latest-title">
      <div class="section-heading">
        <div><h2 id="latest-title">最近更新</h2><p>一些新的想法，和一些不急着忘掉的事。</p></div>
        <a class="text-link" href="#/articles">查看全部 ${icons.arrow}</a>
      </div>
      <div class="article-grid">${latest.map(renderPostCard).join("")}</div>
    </section>

    <section class="section topics-section" aria-labelledby="topics-title">
      <div class="section-heading"><div><h2 id="topics-title">按主题逛逛</h2><p>从不同入口，找到你感兴趣的内容。</p></div></div>
      <div class="topic-grid">
        ${categories.slice(1).map((category) => `
          <a class="topic-card" href="#/articles" data-topic="${category}">
            <strong>${category}</strong>
            <span>${posts.filter((post) => post.category === category).length}</span>
          </a>
        `).join("")}
      </div>
    </section>
  `;

  document.querySelectorAll("[data-topic]").forEach((link) => {
    link.addEventListener("click", () => {
      archiveState.category = link.dataset.topic;
      archiveState.query = "";
    });
  });
}

function getFilteredPosts() {
  const query = archiveState.query.trim().toLowerCase();
  return sortedPosts.filter((post) => {
    const inCategory = archiveState.category === "全部" || post.category === archiveState.category;
    const searchableText = [post.title, post.excerpt, post.category, ...post.tags, post.content.replace(/<[^>]*>/g, " ")].join(" ").toLowerCase();
    return inCategory && (!query || searchableText.includes(query));
  });
}

function renderArticleRows(items) {
  if (!items.length) {
    return `
      <div class="empty-state">
        <strong>没有找到相关文章</strong>
        <span>试试更短的关键词，或者看看其他分类。</span><br />
        <button class="button" type="button" data-action="reset">清除筛选</button>
      </div>
    `;
  }

  return items.map((post) => {
    const date = new Date(`${post.date}T00:00:00`);
    return `
      <article class="article-row">
        <time class="article-row-date" datetime="${post.date}"><strong>${String(date.getDate()).padStart(2, "0")}</strong>${date.getFullYear()} / ${String(date.getMonth() + 1).padStart(2, "0")}</time>
        <div>
          <div class="post-meta"><span>${post.category}</span><span class="dot"></span><span>${readingTime(post)} 分钟阅读</span></div>
          <h2><a href="#/post/${post.slug}">${post.title}</a></h2>
          <p>${post.excerpt}</p>
        </div>
        <a href="#/post/${post.slug}" aria-label="阅读《${post.title}》">${icons.arrow}</a>
      </article>
    `;
  }).join("");
}

function updateArchiveResults() {
  const items = getFilteredPosts();
  const resultContainer = document.querySelector("#article-results");
  const summary = document.querySelector("#result-summary");
  if (!resultContainer || !summary) return;

  resultContainer.innerHTML = renderArticleRows(items);
  summary.textContent = `共找到 ${items.length} 篇文章${archiveState.category !== "全部" ? ` · ${archiveState.category}` : ""}`;
  document.querySelectorAll("[data-category]").forEach((button) => {
    const active = button.dataset.category === archiveState.category;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function renderArticles() {
  app.innerHTML = `
    <section class="page-heading">
      <p class="eyebrow">Archive</p>
      <h1>所有文章</h1>
      <p>沿着时间留下的线索，找到一篇值得读的文字。</p>
    </section>
    <section id="archive" aria-label="文章归档">
      <div class="archive-toolbar">
        <label class="search-box">
          ${icons.search}
          <input id="article-search" type="search" value="${escapeHTML(archiveState.query)}" placeholder="搜索标题、摘要或标签…" autocomplete="off" aria-label="搜索文章" />
        </label>
        <div class="filter-chips" aria-label="按分类筛选">
          ${categories.map((category) => `<button class="filter-chip${archiveState.category === category ? " is-active" : ""}" type="button" data-category="${category}" aria-pressed="${archiveState.category === category}">${category}</button>`).join("")}
        </div>
      </div>
      <p class="result-summary" id="result-summary" aria-live="polite"></p>
      <div class="article-list" id="article-results"></div>
    </section>
  `;

  updateArchiveResults();
  const archive = document.querySelector("#archive");
  document.querySelector("#article-search").addEventListener("input", (event) => {
    archiveState.query = event.target.value;
    updateArchiveResults();
  });

  archive.addEventListener("click", (event) => {
    const categoryButton = event.target.closest("[data-category]");
    const resetButton = event.target.closest('[data-action="reset"]');
    if (categoryButton) {
      archiveState.category = categoryButton.dataset.category;
      updateArchiveResults();
    }
    if (resetButton) {
      archiveState.query = "";
      archiveState.category = "全部";
      document.querySelector("#article-search").value = "";
      updateArchiveResults();
      document.querySelector("#article-search").focus();
    }
  });

  if (shouldFocusSearch) {
    shouldFocusSearch = false;
    requestAnimationFrame(() => document.querySelector("#article-search")?.focus());
  }
}

function renderPost(post) {
  const index = sortedPosts.findIndex((item) => item.slug === post.slug);
  const newerPost = sortedPosts[index - 1];
  const olderPost = sortedPosts[index + 1];

  app.innerHTML = `
    <article class="post-page">
      <header class="post-header">
        <nav class="breadcrumb" aria-label="面包屑"><a href="#/articles">所有文章</a><span>/</span><span>${post.category}</span></nav>
        <p class="eyebrow">${post.category} · Story ${postNumber(post)}</p>
        <h1>${post.title}</h1>
        ${renderMeta(post)}
      </header>
      ${renderCover(post, "post-cover")}
      <div class="post-layout">
        <div class="post-body">${post.content}</div>
        <div class="post-end">感谢阅读</div>
        <div class="post-tags" aria-label="文章标签">${post.tags.map((tag) => `<span># ${tag}</span>`).join("")}</div>
        <nav class="post-navigation" aria-label="上一篇和下一篇">
          ${olderPost ? `<a class="post-nav-card" href="#/post/${olderPost.slug}"><small>← 上一篇</small><strong>${olderPost.title}</strong></a>` : "<span></span>"}
          ${newerPost ? `<a class="post-nav-card next" href="#/post/${newerPost.slug}"><small>下一篇 →</small><strong>${newerPost.title}</strong></a>` : "<span></span>"}
        </nav>
      </div>
    </article>
  `;
}

function renderAbout() {
  app.innerHTML = `
    <section class="about-page">
      <div class="about-intro">
        <div>
          <p class="eyebrow">About me</p>
          <h1>你好，很高兴<br />在这里遇见你。</h1>
          <p>${site.bio}</p>
        </div>
        <aside class="profile-card" aria-label="博主信息">
          <div class="avatar" aria-hidden="true">${site.avatar}</div>
          <h2>${site.author}</h2>
          <p>${site.role}</p>
          <div class="profile-quote">“${site.quote}”</div>
        </aside>
      </div>
      <div class="about-details">
        <section class="about-panel">
          <h2>为什么写这个博客？</h2>
          <p>${site.writingNote}</p>
        </section>
        <section class="about-panel">
          <h2>我感兴趣的事</h2>
          <p>愿意花时间了解，也愿意把过程中的收获分享出来。</p>
          <div class="interest-list">${site.interests.map((interest) => `<span>${interest}</span>`).join("")}</div>
        </section>
      </div>
    </section>
  `;
}

function renderNotFound() {
  app.innerHTML = `
    <section class="empty-state">
      <p class="eyebrow">404</p>
      <strong>这一页暂时不存在</strong>
      <span>也许它被移动了，回到文章列表继续逛逛吧。</span><br />
      <a class="button button-primary" href="#/articles">查看所有文章 ${icons.arrow}</a>
    </section>
  `;
}

function setActiveNavigation(route) {
  const activeRoute = route === "post" ? "articles" : route;
  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === activeRoute) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function router() {
  const path = window.location.hash.replace(/^#\/?/, "");
  const [route = "home", slug] = path.split("/");
  const post = route === "post" ? posts.find((item) => item.slug === slug) : null;

  if (route === "home" || route === "") {
    renderHome();
    document.title = `${site.title} · ${site.slogan}`;
  } else if (route === "articles") {
    renderArticles();
    document.title = `所有文章 · ${site.title}`;
  } else if (route === "about") {
    renderAbout();
    document.title = `关于我 · ${site.title}`;
  } else if (post) {
    renderPost(post);
    document.title = `${post.title} · ${site.title}`;
  } else {
    renderNotFound();
    document.title = `页面未找到 · ${site.title}`;
  }

  setActiveNavigation(route);
  window.scrollTo({ top: 0, behavior: "auto" });
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const isDark = theme === "dark";
  themeToggle.setAttribute("aria-label", isDark ? "切换浅色模式" : "切换深色模式");
  themeToggle.setAttribute("title", isDark ? "切换浅色模式" : "切换深色模式");
  document.querySelector('meta[name="theme-color"]').setAttribute("content", isDark ? "#121713" : "#f6f5f0");
}

function initializeSite() {
  document.querySelector("#brand-name").textContent = site.name;
  document.querySelectorAll("[data-site-name]").forEach((element) => {
    element.textContent = site.name;
  });
  document.querySelectorAll('meta[name="description"]').forEach((element) => {
    element.content = `${site.title}——${site.slogan}`;
  });
  document.querySelector("#current-year").textContent = new Date().getFullYear();

  const savedTheme = localStorage.getItem("blog-theme");
  const preferredTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  applyTheme(savedTheme || preferredTheme);
}

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
  localStorage.setItem("blog-theme", nextTheme);
});

searchTrigger.addEventListener("click", () => {
  shouldFocusSearch = true;
  if (window.location.hash === "#/articles") {
    shouldFocusSearch = false;
    document.querySelector("#article-search")?.focus();
  } else {
    window.location.hash = "#/articles";
  }
});

window.addEventListener("hashchange", router);
initializeSite();
router();
