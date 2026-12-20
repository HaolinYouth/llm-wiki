/* LLM Wiki 只读工作台 — 纯离线零外部依赖交互脚本 */

const state = {
  tree: null,
  currentPath: null,
  selectedTags: new Set(),
  searchQuery: "",
  collapsedGroups: new Set(),
  graphData: null,
  logsData: [],
  logFilter: "all",
  graphController: null,
};

const CAT_COLORS = {
  overview: "#475569",
  sources: "#1e3a5f",
  concepts: "#0f766e",
  entities: "#4f46e5",
  comparisons: "#b45309",
  other: "#64748b",
};

const CAT_CN = {
  overview: "总览",
  sources: "来源摘要",
  concepts: "概念/规则",
  entities: "实体",
  comparisons: "跨文档对比",
  other: "其他",
};

// ---------------------------------------------------------------------------
// 工具函数
// ---------------------------------------------------------------------------
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function resolveRelativePath(currentPath, href) {
  if (!href) return null;
  const cleanHref = href.split("#")[0].split("?")[0].trim();
  if (!cleanHref.endsWith(".md") || /^https?:\/\//i.test(cleanHref)) return null;
  if (!currentPath) return cleanHref.replace(/^\/+/, "").replace(/^wiki\//, "");

  // 若直接命中已知路径则直接返回
  const direct = cleanHref.replace(/^\/+/, "").replace(/^wiki\//, "");
  if (state.tree && state.tree.titles && state.tree.titles[direct]) return direct;

  const baseParts = currentPath.split("/").slice(0, -1);
  for (const seg of cleanHref.split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") baseParts.pop();
    else baseParts.push(seg);
  }
  return baseParts.join("/");
}

// ---------------------------------------------------------------------------
// 轻量零依赖增强型 Markdown 渲染器
// 支持：标题、表格、代码块、引用块、列表、站内相对链接、警示块、PDF 页码徽章
// ---------------------------------------------------------------------------
function renderInline(text, currentPath) {
  const citeSlots = [];
  const pushCite = (fname, pStart, sep, pEnd) => {
    const pageNum = pStart || "";
    const pageLabel = pageNum
      ? (pEnd ? ` 第 ${pageNum}${sep || "–"}${pEnd} 页` : ` 第 ${pageNum} 页`)
      : "";
    const idx = citeSlots.length;
    citeSlots.push(
      `<button type="button" class="cite-badge" data-source-file="${escapeHtml(fname)}" data-source-page="${escapeHtml(pageNum)}">📄 ${escapeHtml(fname)}${pageLabel}</button>`
    );
    return `@@CITE_${idx}@@`;
  };

  // 0. 优先识别反引号包裹的 PDF 引用：`raw/xxx.pdf` 第N–M页 或 `raw/xxx.pdf 第N页`（支持文件名含括号与页码区间）
  let s = text.replace(
    /`(?:raw\/)?([A-Za-z0-9_\u4e00-\u9fff][A-Za-z0-9_\-\u4e00-\u9fff.()（）]*\.pdf)(?:`\s*(?:第\s*(\d+)\s*(?:([–—\-~～、])\s*(\d+)\s*)?页|[pP]\.?\s*(\d+)(?:\s*([–—\-~～])\s*(\d+))?)?|\s+(?:第\s*(\d+)\s*(?:([–—\-~～、])\s*(\d+)\s*)?页|[pP]\.?\s*(\d+)(?:\s*([–—\-~～])\s*(\d+))?)`)/g,
    (_, fname, p1, sep1, p1e, p2, sep2, p2e, p3, sep3, p3e, p4, sep4, p4e) => {
      const pStart = p1 || p2 || p3 || p4 || "";
      const sep = sep1 || sep2 || sep3 || sep4 || "";
      const pEnd = p1e || p2e || p3e || p4e || "";
      return pushCite(fname, pStart, sep, pEnd);
    }
  );

  // 1. 保护其余行内代码
  const codeSlots = [];
  s = s.replace(/`([^`]+)`/g, (_, code) => {
    const idx = codeSlots.length;
    codeSlots.push(`<code>${escapeHtml(code)}</code>`);
    return `@@CODE_${idx}@@`;
  });

  s = escapeHtml(s);

  // 2. 高亮【待核对原 PDF：…】警示块
  s = s.replace(
    /(【待核对原\s*PDF[^】]*】)/g,
    '<span class="warn-callout">⚠ $1</span>'
  );

  // 3. 自动识别未加反引号的 raw/xxx.pdf 第N–M页 或 xxx.pdf 第N页 为可点击溯源徽章
  s = s.replace(
    /(?:raw\/)?([A-Za-z0-9_\u4e00-\u9fff][A-Za-z0-9_\-\u4e00-\u9fff.()（）]*\.pdf)\s*(?:第\s*(\d+)\s*(?:([–—\-~～、])\s*(\d+)\s*)?页|[pP]\.?\s*(\d+)(?:\s*([–—\-~～])\s*(\d+))?)?/g,
    (match, fname, p1, sep1, p1e, p2, sep2, p2e, offset) => {
      if (offset > 0 && s[offset - 1] === "/" && !match.startsWith("raw/")) {
        return match;
      }
      const pStart = p1 || p2 || "";
      const sep = sep1 || sep2 || "";
      const pEnd = p1e || p2e || "";
      return pushCite(fname, pStart, sep, pEnd);
    }
  );

  // 4. Markdown 链接 [label](href)
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    const target = resolveRelativePath(currentPath, href);
    if (target) {
      return `<a class="wiki-link" href="#${encodeURIComponent(target)}" data-wiki-path="${escapeHtml(target)}">${label}</a>`;
    }
    if (/^https?:\/\//i.test(href)) {
      return `<a class="wiki-link" href="${escapeHtml(href)}" target="_blank" rel="noopener">${label} ↗</a>`;
    }
    return label;
  });

  // 5. 加粗与斜体
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/\*([^*]+)\*/g, "<em>$1</em>");

  // 6. 还原 PDF 溯源徽章与行内代码
  s = s.replace(/@@CITE_(\d+)@@/g, (_, idx) => citeSlots[Number(idx)] || "");
  s = s.replace(/@@CODE_(\d+)@@/g, (_, idx) => codeSlots[Number(idx)] || "");
  return s;
}

function renderMarkdown(mdText, currentPath) {
  const lines = String(mdText || "").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // 代码块
    if (line.trim().startsWith("```")) {
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      out.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
      continue;
    }

    // 跳过 HTML 注释（如 <!-- page N -->）
    if (/^\s*<!--.*-->\s*$/.test(line)) {
      i++;
      continue;
    }

    // 空行
    if (!line.trim()) {
      i++;
      continue;
    }

    // 标题
    const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const lvl = hMatch[1].length;
      out.push(`<h${lvl}>${renderInline(hMatch[2].trim(), currentPath)}</h${lvl}>`);
      i++;
      continue;
    }

    // 表格（判断当前行含 | 且下一行为分隔线）
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(lines[i + 1])
    ) {
      const parseCells = (row) =>
        row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const headers = parseCells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        rows.push(parseCells(lines[i]));
        i++;
      }
      const thead = `<thead><tr>${headers.map((h) => `<th>${renderInline(h, currentPath)}</th>`).join("")}</tr></thead>`;
      const tbody = `<tbody>${rows
        .map((r) => `<tr>${headers.map((_, idx) => `<td>${renderInline(r[idx] || "", currentPath)}</td>`).join("")}</tr>`)
        .join("")}</tbody>`;
      out.push(`<table>${thead}${tbody}</table>`);
      continue;
    }

    // 引用块
    if (line.trim().startsWith(">")) {
      const qLines = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        qLines.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      out.push(`<blockquote>${qLines.map((q) => renderInline(q, currentPath)).join("<br>")}</blockquote>`);
      continue;
    }

    // 无序列表
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^\s*[-*+]\s+/, ""), currentPath)}</li>`);
        i++;
      }
      out.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    // 有序列表
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^\s*\d+\.\s+/, ""), currentPath)}</li>`);
        i++;
      }
      out.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    // 普通段落
    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("```") &&
      !/^(#{1,4})\s+/.test(lines[i]) &&
      !lines[i].trim().startsWith(">") &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      pLines.push(lines[i].trim());
      i++;
    }
    out.push(`<p>${renderInline(pLines.join(" "), currentPath)}</p>`);
  }

  return out.join("\n");
}

// ---------------------------------------------------------------------------
// 视图切换与初始化加载
// ---------------------------------------------------------------------------
function switchView(viewName) {
  document.querySelectorAll(".view-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });
  document.getElementById("view-reader").classList.toggle("hidden", viewName !== "reader");
  document.getElementById("view-graph").classList.toggle("hidden", viewName !== "graph");
  document.getElementById("view-logs").classList.toggle("hidden", viewName !== "logs");

  if (viewName === "graph") loadGraphView();
  if (viewName === "logs") loadLogsView();
}

async function loadTree(keepCurrent = false) {
  const resp = await fetch("/api/tree");
  const data = await resp.json();
  state.tree = data;

  document.getElementById("root-name-label").textContent = data.root_name || "llm_wiki_test";
  document.getElementById("stats-pill").textContent = `${data.page_count} 篇 Wiki · ${data.raw_count} 份原件 · 只读`;

  const badge = document.getElementById("qa-mode-badge");
  if (data.has_deepseek_key) {
    badge.textContent = "DeepSeek 在线";
    badge.className = "qa-badge online";
  } else {
    badge.textContent = "离线路由预览";
    badge.className = "qa-badge offline";
  }

  renderTags();
  renderNavTree();

  if (!keepCurrent || !state.currentPath) {
    // 默认打开 overview.md 或第一篇可用文档
    const allItems = data.categories.flatMap((c) => c.items);
    const overview = allItems.find((it) => it.path === "overview.md");
    const first = overview || allItems[0];
    if (first) openPage(first.path);
  }
}

function renderTags() {
  const wrap = document.getElementById("tag-pills");
  const clearBtn = document.getElementById("btn-clear-tags");
  clearBtn.classList.toggle("hidden", state.selectedTags.size === 0);

  if (!state.tree || !state.tree.tags.length) {
    wrap.innerHTML = '<span class="empty-hint">暂无标签</span>';
    return;
  }

  wrap.innerHTML = state.tree.tags
    .slice(0, 24)
    .map((t) => {
      const active = state.selectedTags.has(t.name) ? "active" : "";
      return `<button type="button" class="tag-pill ${active}" data-tag="${escapeHtml(t.name)}">${escapeHtml(t.name)} (${t.count})</button>`;
    })
    .join("");
}

function renderNavTree() {
  const container = document.getElementById("nav-tree");
  if (!state.tree) return;

  const q = state.searchQuery.trim().toLowerCase();
  const html = [];

  for (const cat of state.tree.categories) {
    const filtered = cat.items.filter((item) => {
      if (state.selectedTags.size > 0) {
        for (const t of state.selectedTags) {
          if (!item.tags.includes(t)) return false;
        }
      }
      if (q) {
        const hay = `${item.title} ${item.slug} ${item.summary} ${item.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (q && filtered.length === 0) continue;
    const isCollapsed = state.collapsedGroups.has(cat.key) && !q;

    html.push(`
      <div class="nav-group">
        <button type="button" class="nav-group-header" data-group="${escapeHtml(cat.key)}">
          <span>${isCollapsed ? "▸" : "▾"} ${escapeHtml(cat.label)}</span>
          <span class="nav-group-count">${filtered.length}</span>
        </button>
        <div class="nav-group-items ${isCollapsed ? "hidden" : ""}">
          ${filtered.length
            ? filtered
                .map(
                  (it) => `
                  <button type="button" class="nav-item ${it.path === state.currentPath ? "active" : ""}" data-path="${escapeHtml(it.path)}">
                    <span class="nav-item-title">${escapeHtml(it.title)}</span>
                    ${it.has_warning ? '<span class="warn-dot" title="包含待核对原 PDF 提示"></span>' : ""}
                  </button>`
                )
                .join("")
            : '<div class="empty-hint" style="padding-left:14px">暂无匹配页面</div>'}
        </div>
      </div>
    `);
  }

  container.innerHTML = html.join("") || '<div class="empty-hint" style="padding:12px">未找到匹配页面</div>';
}

// ---------------------------------------------------------------------------
// 中栏文档加载与渲染
// ---------------------------------------------------------------------------
async function openPage(relPath) {
  const resp = await fetch(`/api/page?path=${encodeURIComponent(relPath)}`);
  if (!resp.ok) return;
  const page = await resp.json();
  state.currentPath = page.path;

  switchView("reader");
  renderNavTree();

  document.getElementById("reader-empty").classList.add("hidden");
  document.getElementById("doc-container").classList.remove("hidden");

  // 渲染元数据卡片
  const tagsHtml = page.tags.length
    ? page.tags.map((t) => `<span class="meta-tag"># ${escapeHtml(t)}</span>`).join("")
    : '<span class="empty-hint">无标签</span>';

  const sourcesHtml = page.sources.length
    ? page.sources
        .map(
          (src) =>
            `<button type="button" class="source-chip" data-source-file="${escapeHtml(src)}" data-source-page="">📄 ${escapeHtml(src)}</button>`
        )
        .join("")
    : '<span class="empty-hint">无直接原件标注</span>';

  document.getElementById("doc-meta").innerHTML = `
    <div class="meta-top-row">
      <span class="type-badge type-${escapeHtml(page.category)}">${escapeHtml(CAT_CN[page.category] || page.type)}</span>
      <span class="meta-updated">路径：wiki/${escapeHtml(page.path)}</span>
      ${page.updated ? `<span class="meta-updated">· 更新于 ${escapeHtml(page.updated)}</span>` : ""}
    </div>
    <h1 class="meta-title">${escapeHtml(page.title)}</h1>
    <div class="meta-row"><span class="meta-label">标签：</span>${tagsHtml}</div>
    <div class="meta-row"><span class="meta-label">关联原件：</span>${sourcesHtml}</div>
  `;

  // 渲染正文
  document.getElementById("doc-body").innerHTML = renderMarkdown(page.body, page.path);

  // 渲染页底反向链接与出链
  const renderLinkBox = (title, list) => `
    <div class="link-box">
      <h4>${title} (${list.length})</h4>
      <div class="link-list">
        ${list.length
          ? list
              .map(
                (l) => `
                <button type="button" class="link-card-btn" data-wiki-path="${escapeHtml(l.path)}">
                  <div class="link-card-title">${escapeHtml(l.title)}</div>
                  <div class="link-card-sub">${escapeHtml(l.summary)}</div>
                </button>`
              )
              .join("")
          : '<div class="empty-hint">暂无关联页面</div>'}
      </div>
    </div>
  `;

  document.getElementById("doc-links-footer").innerHTML =
    renderLinkBox("被以下页面引用（Backlinks）", page.backlinks || []) +
    renderLinkBox("当前页引用（Outlinks）", page.outlinks || []);

  document.getElementById("reader-scroll").scrollTop = 0;
}

// ---------------------------------------------------------------------------
// 侧滑溯源抽屉（原件 PDF 跳页预览 + parsed 解析文本双标签）
// ---------------------------------------------------------------------------
async function openSourceDrawer(fileHint, pageNum) {
  const drawer = document.getElementById("source-drawer");
  const backdrop = document.getElementById("drawer-backdrop");
  drawer.classList.remove("hidden");
  backdrop.classList.remove("hidden");

  document.getElementById("drawer-filename").textContent = fileHint;
  const pageTag = document.getElementById("drawer-page-tag");
  pageTag.textContent = pageNum ? `第 ${pageNum} 页` : "全文预览";

  const q = new URLSearchParams({ file: fileHint });
  if (pageNum) q.set("page", pageNum);

  const resp = await fetch(`/api/source?${q.toString()}`);
  const data = await resp.json();

  document.getElementById("drawer-filename").textContent = data.file || fileHint;

  const openRawBtn = document.getElementById("drawer-open-raw");
  const iframe = document.getElementById("pdf-iframe");
  const missingHint = document.getElementById("pdf-missing-hint");

  if (data.raw_page_url) {
    openRawBtn.href = data.raw_page_url;
    openRawBtn.classList.remove("hidden");
    iframe.src = data.raw_page_url;
    iframe.classList.remove("hidden");
    missingHint.classList.add("hidden");
    switchDrawerTab("pdf");
  } else {
    openRawBtn.classList.add("hidden");
    iframe.src = "about:blank";
    iframe.classList.add("hidden");
    missingHint.classList.remove("hidden");
    switchDrawerTab("parsed");
  }

  const modeLabels = {
    exact_page: `已按 <!-- page ${data.page} --> 精准截取`,
    fallback_head: "未检测到精确页码标记，已降级展示解析正文",
    head: "展示解析正文前段",
    missing: "未找到对应的 parsed/ 解析文件",
  };
  document.getElementById("parsed-meta").textContent =
    `${data.parsed_file ? `parsed/${data.parsed_file}` : "无 parsed 文件"} · ${modeLabels[data.parsed_mode] || ""}`;
  document.getElementById("parsed-text").textContent =
    data.parsed_excerpt || "（暂无解析文本，请直接在「原件 PDF 精准定位」标签查看原件）";
}

function switchDrawerTab(tab) {
  document.querySelectorAll(".drawer-tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.dtab === tab);
  });
  document.getElementById("drawer-panel-pdf").classList.toggle("hidden", tab !== "pdf");
  document.getElementById("drawer-panel-parsed").classList.toggle("hidden", tab !== "parsed");
}

function closeSourceDrawer() {
  document.getElementById("source-drawer").classList.add("hidden");
  document.getElementById("drawer-backdrop").classList.add("hidden");
}

// ---------------------------------------------------------------------------
// 右栏：带检索轨迹的只读问答
// ---------------------------------------------------------------------------
async function submitQuestion(questionText) {
  const q = questionText.trim();
  if (!q) return;

  const box = document.getElementById("qa-messages");
  const submitBtn = document.getElementById("qa-submit");
  const input = document.getElementById("qa-input");

  const userDiv = document.createElement("div");
  userDiv.className = "msg-user";
  userDiv.textContent = q;
  box.appendChild(userDiv);

  const botDiv = document.createElement("div");
  botDiv.className = "msg-bot";
  botDiv.innerHTML = '<div class="empty-hint">正在读取 wiki/index.md 并执行两步路由检索…</div>';
  box.appendChild(botDiv);
  box.scrollTop = box.scrollHeight;

  submitBtn.disabled = true;
  input.value = "";

  try {
    const resp = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: q }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      botDiv.innerHTML = `<div class="warn-callout">请求失败：${escapeHtml(data.detail || "未知错误")}</div>`;
      return;
    }

    const renderTraceFile = (f) => {
      if (typeof f === "string") {
        return `<span class="trace-file-tag">${escapeHtml(f)}</span>`;
      }
      const cat = f.category || "other";
      const catLabel = f.category_label || "页面";
      const title = f.title || f.path || "";
      const tagsHint = Array.isArray(f.tags) && f.tags.length ? `｜标签：${f.tags.join("、")}` : "";
      const tooltip = `${f.path || ""}${tagsHint}`;
      const inner = `<span class="trace-cat trace-cat-${escapeHtml(cat)}">${escapeHtml(catLabel)}</span><span class="trace-title">${escapeHtml(title)}</span>`;
      if (f.wiki_path) {
        return `<button type="button" class="trace-file-tag trace-file-link" data-wiki-path="${escapeHtml(f.wiki_path)}" title="${escapeHtml(tooltip)}">${inner}</button>`;
      }
      return `<span class="trace-file-tag" title="${escapeHtml(tooltip)}">${inner}</span>`;
    };

    const traceStepsHtml = (data.trace || [])
      .map(
        (st) => `
        <div class="trace-step">
          <div class="trace-step-head">步骤 ${st.step}：${escapeHtml(st.label)}</div>
          <div>${escapeHtml(st.detail || "")}</div>
          <div class="trace-files">
            ${(st.files || []).map(renderTraceFile).join("")}
          </div>
        </div>`
      )
      .join("");

    const summaryLabel = (data.trace || []).map((s) => `①②③④`[s.step - 1] + " " + s.label).join(" → ");
    botDiv.innerHTML = `
      <details class="trace-bar" open>
        <summary class="trace-summary">
          <span>检索轨迹（共 ${(data.trace || []).length} 步，点击展开/折叠）</span>
          <span>▾</span>
        </summary>
        <div class="trace-steps">${traceStepsHtml}</div>
      </details>
      <div class="msg-bot-body">${renderMarkdown(data.answer, "")}</div>
    `;
  } catch (err) {
    botDiv.innerHTML = `<div class="warn-callout">网络异常：${escapeHtml(err.message)}</div>`;
  } finally {
    submitBtn.disabled = false;
    box.scrollTop = box.scrollHeight;
  }
}

// ---------------------------------------------------------------------------
// 视图 2：纯离线 Canvas 力导向知识关系图
// ---------------------------------------------------------------------------
async function loadGraphView() {
  if (!state.graphData) {
    const resp = await fetch("/api/graph");
    state.graphData = await resp.json();
  }
  initForceGraph(state.graphData);
}

function initForceGraph(graphData) {
  const canvas = document.getElementById("graph-canvas");
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;

  const resize = () => {
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = Math.max(1, rect.width * dpr);
    canvas.height = Math.max(1, rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const w = canvas.width / dpr;
  const h = canvas.height / dpr;

  // 构建节点与邻接表
  const nodes = graphData.nodes.map((n, idx) => {
    const angle = (idx / Math.max(1, graphData.nodes.length)) * Math.PI * 2;
    const rad = Math.min(w, h) * 0.28 + (idx % 3) * 28;
    return {
      ...n,
      x: w / 2 + Math.cos(angle) * rad,
      y: h / 2 + Math.sin(angle) * rad,
      vx: 0,
      vy: 0,
      r: Math.max(11, Math.min(22, 10 + (n.degree || 0) * 1.6)),
    };
  });
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const edges = graphData.edges
    .map((e) => ({ source: nodeMap.get(e.source), target: nodeMap.get(e.target) }))
    .filter((e) => e.source && e.target);

  const adj = new Map(nodes.map((n) => [n.id, new Set([n.id])]));
  edges.forEach((e) => {
    adj.get(e.source.id).add(e.target.id);
    adj.get(e.target.id).add(e.source.id);
  });

  // 预迭代力导向布局，打开瞬间即可呈现稳定舒展的结构
  for (let iter = 0; iter < 160; iter++) {
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        const dx = b.x - a.x || 0.1;
        const dy = b.y - a.y || 0.1;
        const dist = Math.hypot(dx, dy) || 1;
        const force = 5200 / (dist * dist + 120);
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        a.vx -= fx; a.vy -= fy;
        b.vx += fx; b.vy += fy;
      }
    }
    edges.forEach((e) => {
      const dx = e.target.x - e.source.x;
      const dy = e.target.y - e.source.y;
      const dist = Math.hypot(dx, dy) || 1;
      const targetLen = 135;
      const force = (dist - targetLen) * 0.035;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      e.source.vx += fx; e.source.vy += fy;
      e.target.vx -= fx; e.target.vy -= fy;
    });
    nodes.forEach((n) => {
      n.vx += (w / 2 - n.x) * 0.008;
      n.vy += (h / 2 - n.y) * 0.008;
      n.vx *= 0.82;
      n.vy *= 0.82;
      n.x += n.vx;
      n.y += n.vy;
    });
  }

  let scale = 1, offsetX = 0, offsetY = 0;
  let activeNode = null;
  let draggingNode = null;
  let isPanning = false;
  let panStart = { x: 0, y: 0 };

  const toWorld = (cx, cy) => ({ x: (cx - offsetX) / scale, y: (cy - offsetY) / scale });
  const hitTest = (wx, wy) => {
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      if (Math.hypot(wx - n.x, wy - n.y) <= n.r + 5) return n;
    }
    return null;
  };

  function draw() {
    ctx.save();
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    const neighbors = activeNode ? adj.get(activeNode.id) : null;

    // 绘制边
    edges.forEach((e) => {
      const highlighted = !neighbors || (neighbors.has(e.source.id) && neighbors.has(e.target.id));
      ctx.beginPath();
      ctx.moveTo(e.source.x, e.source.y);
      ctx.lineTo(e.target.x, e.target.y);
      ctx.strokeStyle = highlighted ? "rgba(30, 58, 95, 0.35)" : "rgba(148, 163, 184, 0.12)";
      ctx.lineWidth = highlighted ? 1.6 : 1;
      ctx.stroke();
    });

    // 绘制节点与标签
    nodes.forEach((n) => {
      const focused = !neighbors || neighbors.has(n.id);
      const isSelected = activeNode && activeNode.id === n.id;

      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = CAT_COLORS[n.category] || CAT_COLORS.other;
      ctx.globalAlpha = focused ? 1 : 0.18;
      ctx.fill();

      ctx.lineWidth = isSelected ? 3.5 : 2;
      ctx.strokeStyle = isSelected ? "#f59e0b" : "#ffffff";
      ctx.stroke();

      // 节点标题
      ctx.font = `${isSelected ? "600 " : "500 "}12px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.fillStyle = focused ? "#0f172a" : "#94a3b8";
      ctx.textAlign = "center";
      const label = n.title.length > 14 ? n.title.slice(0, 14) + "…" : n.title;
      ctx.fillText(label, n.x, n.y + n.r + 15);
      ctx.globalAlpha = 1;
    });

    ctx.restore();
  }

  function showInspector(node) {
    const panel = document.getElementById("graph-inspector");
    if (!node) {
      panel.classList.add("hidden");
      return;
    }
    panel.classList.remove("hidden");
    const typeEl = document.getElementById("ins-type");
    typeEl.className = `type-badge type-${node.category}`;
    typeEl.textContent = CAT_CN[node.category] || node.category;
    document.getElementById("ins-title").textContent = node.title;
    document.getElementById("ins-summary").textContent = node.summary;
    document.getElementById("ins-tags").innerHTML = (node.tags || [])
      .map((t) => `<span class="meta-tag"># ${escapeHtml(t)}</span>`)
      .join("");
    document.getElementById("ins-stats").textContent =
      `直接关联节点：${Math.max(0, adj.get(node.id).size - 1)} 个 · 路径：wiki/${node.id}`;
    document.getElementById("ins-open-btn").onclick = () => openPage(node.id);
  }

  canvas.onmousedown = (e) => {
    const rect = canvas.getBoundingClientRect();
    const { x, y } = toWorld(e.clientX - rect.left, e.clientY - rect.top);
    const hit = hitTest(x, y);
    if (hit) {
      draggingNode = hit;
      activeNode = hit;
      showInspector(hit);
    } else {
      isPanning = true;
      panStart = { x: e.clientX - offsetX, y: e.clientY - offsetY };
      activeNode = null;
      showInspector(null);
    }
    draw();
  };

  window.onmousemove = (e) => {
    if (!draggingNode && !isPanning) return;
    if (draggingNode) {
      const rect = canvas.getBoundingClientRect();
      const { x, y } = toWorld(e.clientX - rect.left, e.clientY - rect.top);
      draggingNode.x = x;
      draggingNode.y = y;
      draw();
    } else if (isPanning) {
      offsetX = e.clientX - panStart.x;
      offsetY = e.clientY - panStart.y;
      draw();
    }
  };

  window.onmouseup = () => {
    draggingNode = null;
    isPanning = false;
  };

  canvas.ondblclick = (e) => {
    const rect = canvas.getBoundingClientRect();
    const { x, y } = toWorld(e.clientX - rect.left, e.clientY - rect.top);
    const hit = hitTest(x, y);
    if (hit) openPage(hit.id);
  };

  canvas.onwheel = (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const nextScale = Math.max(0.35, Math.min(2.8, scale * factor));
    offsetX = mx - ((mx - offsetX) * nextScale) / scale;
    offsetY = my - ((my - offsetY) * nextScale) / scale;
    scale = nextScale;
    draw();
  };

  document.getElementById("btn-graph-reset").onclick = () => {
    scale = 1;
    offsetX = 0;
    offsetY = 0;
    activeNode = null;
    showInspector(null);
    draw();
  };

  draw();
}

// ---------------------------------------------------------------------------
// 视图 3：构建日志时间线
// ---------------------------------------------------------------------------
async function loadLogsView() {
  const resp = await fetch("/api/logs");
  const data = await resp.json();
  state.logsData = data.logs || [];
  renderLogs();
}

function renderLogs() {
  const box = document.getElementById("log-timeline");
  const list = state.logsData.filter(
    (item) => state.logFilter === "all" || item.action === state.logFilter
  );

  if (!list.length) {
    box.innerHTML = '<div class="empty-hint">暂无匹配的构建日志记录</div>';
    return;
  }

  box.innerHTML = list
    .map((item) => {
      const badgeCls = ["ingest", "query", "lint", "setup"].includes(item.action)
        ? `log-${item.action}`
        : "log-setup";
      return `
        <div class="timeline-item">
          <div class="timeline-head">
            <span class="log-date">${escapeHtml(item.date)}</span>
            <span class="log-badge ${badgeCls}">${escapeHtml(item.action)}</span>
            <span class="timeline-title">${escapeHtml(item.title)}</span>
          </div>
          ${item.details && item.details.length
            ? `<div class="timeline-details">${escapeHtml(item.details.join("\n"))}</div>`
            : ""}
        </div>`;
    })
    .join("");
}

// ---------------------------------------------------------------------------
// 全局事件绑定
// ---------------------------------------------------------------------------
function bindEvents() {
  // 顶部视图切换
  document.querySelectorAll(".view-tab").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  // 刷新索引
  document.getElementById("btn-refresh").addEventListener("click", async () => {
    const btn = document.getElementById("btn-refresh");
    btn.textContent = "刷新中…";
    await fetch("/api/refresh", { method: "POST" });
    state.graphData = null;
    await loadTree(true);
    if (state.currentPath) await openPage(state.currentPath);
    btn.textContent = "↻ 刷新索引";
  });

  // 左栏搜索与标签筛选
  document.getElementById("search-input").addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    renderNavTree();
  });

  document.getElementById("tag-pills").addEventListener("click", (e) => {
    const pill = e.target.closest(".tag-pill");
    if (!pill) return;
    const tag = pill.dataset.tag;
    if (state.selectedTags.has(tag)) state.selectedTags.delete(tag);
    else state.selectedTags.add(tag);
    renderTags();
    renderNavTree();
  });

  document.getElementById("btn-clear-tags").addEventListener("click", () => {
    state.selectedTags.clear();
    renderTags();
    renderNavTree();
  });

  // 左栏目录折叠与点击打开
  document.getElementById("nav-tree").addEventListener("click", (e) => {
    const groupBtn = e.target.closest(".nav-group-header");
    if (groupBtn) {
      const k = groupBtn.dataset.group;
      if (state.collapsedGroups.has(k)) state.collapsedGroups.delete(k);
      else state.collapsedGroups.add(k);
      renderNavTree();
      return;
    }
    const itemBtn = e.target.closest(".nav-item");
    if (itemBtn) openPage(itemBtn.dataset.path);
  });

  // 全局代理：站内 Wiki 链接点击 & 溯源页码徽章点击
  document.body.addEventListener("click", (e) => {
    const wikiLink = e.target.closest("[data-wiki-path]");
    if (wikiLink) {
      e.preventDefault();
      hidePopover();
      openPage(wikiLink.dataset.wikiPath);
      return;
    }
    const citeBtn = e.target.closest("[data-source-file]");
    if (citeBtn) {
      e.preventDefault();
      openSourceDrawer(citeBtn.dataset.sourceFile, citeBtn.dataset.sourcePage || "");
    }
  });

  // 站内链接悬停摘要预览
  const popover = document.getElementById("link-popover");
  function hidePopover() {
    popover.classList.add("hidden");
  }

  document.body.addEventListener("mouseover", (e) => {
    const link = e.target.closest("a.wiki-link[data-wiki-path]");
    if (!link || !state.tree) return;
    const p = link.dataset.wikiPath;
    const title = state.tree.titles[p];
    const summary = state.tree.summaries[p];
    if (!title) return;
    document.getElementById("popover-title").textContent = title;
    document.getElementById("popover-summary").textContent = summary || "";
    const rect = link.getBoundingClientRect();
    popover.style.left = `${Math.min(window.innerWidth - 320, Math.max(12, rect.left))}px`;
    popover.style.top = `${Math.min(window.innerHeight - 110, rect.bottom + 8)}px`;
    popover.classList.remove("hidden");
  });

  document.body.addEventListener("mouseout", (e) => {
    if (e.target.closest("a.wiki-link[data-wiki-path]")) hidePopover();
  });

  // 抽屉交互
  document.getElementById("drawer-close").addEventListener("click", closeSourceDrawer);
  document.getElementById("drawer-backdrop").addEventListener("click", closeSourceDrawer);
  document.querySelectorAll(".drawer-tab").forEach((btn) => {
    btn.addEventListener("click", () => switchDrawerTab(btn.dataset.dtab));
  });

  // 右栏问答表单与预置演示题
  document.getElementById("qa-form").addEventListener("submit", (e) => {
    e.preventDefault();
    submitQuestion(document.getElementById("qa-input").value);
  });

  document.getElementById("qa-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitQuestion(e.target.value);
    }
  });

  document.getElementById("preset-list").addEventListener("click", (e) => {
    const btn = e.target.closest(".preset-btn");
    if (btn) submitQuestion(btn.dataset.q);
  });

  // 日志筛选
  document.getElementById("log-filters").addEventListener("click", (e) => {
    const chip = e.target.closest(".filter-chip");
    if (!chip) return;
    state.logFilter = chip.dataset.action;
    document.querySelectorAll(".filter-chip").forEach((c) => c.classList.toggle("active", c === chip));
    renderLogs();
  });
}

// 启动应用
bindEvents();
loadTree();
