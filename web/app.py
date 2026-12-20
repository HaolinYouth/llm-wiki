#!/usr/bin/env python3
"""
LLM Wiki 只读 Web 展示层后端（纯离线可用版）
放置位置：llm_wiki_test/web/app.py
启动方式：python app.py  （或在 llm_wiki_test 目录下执行 python web/app.py）
默认地址：http://127.0.0.1:8000
"""

from __future__ import annotations

import json
import os
import re
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import yaml
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

# ---------------------------------------------------------------------------
# 路径配置：自动定位 llm_wiki_test 根目录（支持环境变量 LLM_WIKI_ROOT 覆盖）
# ---------------------------------------------------------------------------
WEB_DIR = Path(__file__).resolve().parent
STATIC_DIR = WEB_DIR / "static"
ROOT_DIR = Path(os.environ.get("LLM_WIKI_ROOT", WEB_DIR.parent)).resolve()
WIKI_DIR = ROOT_DIR / "wiki"
PARSED_DIR = ROOT_DIR / "parsed"
RAW_DIR = ROOT_DIR / "raw"

DEEPSEEK_API_KEY = os.environ.get("DEEPSEEK_API_KEY", "").strip()
DEEPSEEK_BASE_URL = os.environ.get("DEEPSEEK_BASE_URL", "https://api.deepseek.com").rstrip("/")
DEEPSEEK_MODEL = os.environ.get("DEEPSEEK_MODEL", "deepseek-chat")

CATEGORY_ORDER = ["overview", "sources", "concepts", "entities", "comparisons", "other"]
CATEGORY_LABELS = {
    "overview": "全库总览",
    "sources": "来源摘要 (sources)",
    "concepts": "概念与规则 (concepts)",
    "entities": "实体节点 (entities)",
    "comparisons": "跨文档对比 (comparisons)",
    "other": "其他页面",
}

# ---------------------------------------------------------------------------
# 内存索引引擎（严格只读，零数据库依赖）
# ---------------------------------------------------------------------------
FRONTMATTER_RE = re.compile(r"^---\s*\n(.*?)\n---\s*\n?", re.DOTALL)
MD_LINK_RE = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")
LOG_LINE_RE = re.compile(
    r"^\s*(?:[-*]\s*)?(?:#{1,4}\s*)?\[(\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2})?)\]\s*"
    r"(ingest|query|lint|setup|update|audit|review)\b[:：\s|-]*(.*)$",
    re.IGNORECASE,
)


def parse_frontmatter(raw_text: str) -> Tuple[Dict[str, Any], str]:
    """解析 YAML Frontmatter，容错缺失或格式异常情况。"""
    match = FRONTMATTER_RE.match(raw_text)
    if not match:
        return {}, raw_text
    fm_raw = match.group(1)
    body = raw_text[match.end():]
    try:
        data = yaml.safe_load(fm_raw)
        if not isinstance(data, dict):
            data = {}
    except Exception:
        data = {}
    return data, body


def extract_summary(body: str, max_len: int = 120) -> str:
    """提取正文首段有效文字作为悬停摘要。"""
    for line in body.splitlines():
        stripped = line.strip()
        if not stripped:
            continue
        if stripped.startswith(("#", "|", "```", "---", "<!--", ">")):
            continue
        # 去除 Markdown 链接与加粗符号
        clean = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", stripped)
        clean = re.sub(r"[*_`]", "", clean).strip()
        if len(clean) >= 6:
            return clean[:max_len] + ("…" if len(clean) > max_len else "")
    return "点击查看页面详细内容"


def infer_category(rel_path: str, fm_type: str) -> str:
    """根据子目录或 YAML type 字段推断分类。"""
    if rel_path == "overview.md":
        return "overview"
    parts = rel_path.split("/")
    if len(parts) > 1 and parts[0] in ("sources", "concepts", "entities", "comparisons"):
        return parts[0]
    t = (fm_type or "").lower()
    mapping = {
        "source": "sources",
        "sources": "sources",
        "concept": "concepts",
        "concepts": "concepts",
        "entity": "entities",
        "entities": "entities",
        "comparison": "comparisons",
        "comparisons": "comparisons",
        "overview": "overview",
    }
    return mapping.get(t, "other")


def resolve_relative_md_link(current_rel_path: str, href: str) -> Optional[str]:
    """将 Markdown 中的相对路径链接解析为 wiki/ 内的规范相对路径。"""
    href = href.strip().split("#")[0].split("?")[0]
    if not href or href.startswith(("http://", "https://", "mailto:", "/")):
        return None
    if not href.lower().endswith(".md"):
        return None
    cur_dir = (WIKI_DIR / current_rel_path).parent
    try:
        resolved = (cur_dir / href).resolve()
        rel = resolved.relative_to(WIKI_DIR.resolve()).as_posix()
        return rel
    except Exception:
        return None


class WikiIndex:
    def __init__(self) -> None:
        self.pages: Dict[str, Dict[str, Any]] = {}
        self.backlinks: Dict[str, List[Dict[str, str]]] = {}
        self.outlinks: Dict[str, List[Dict[str, str]]] = {}
        self.tags: Dict[str, int] = {}
        self.logs: List[Dict[str, Any]] = []
        self.raw_files: List[str] = []
        self.parsed_files: List[str] = []
        self.source_to_parsed: Dict[str, Path] = {}
        self.index_md_text: str = ""
        self.rebuild()

    def rebuild(self) -> None:
        self.pages.clear()
        self.backlinks.clear()
        self.outlinks.clear()
        self.tags.clear()
        self.logs.clear()
        self.raw_files = []
        self.parsed_files = []
        self.source_to_parsed.clear()
        self.index_md_text = ""

        if RAW_DIR.exists():
            self.raw_files = sorted(
                p.name for p in RAW_DIR.iterdir() if p.is_file() and not p.name.startswith(".")
            )
        if PARSED_DIR.exists():
            parsed_paths = sorted(
                p for p in PARSED_DIR.iterdir() if p.is_file() and p.suffix.lower() == ".md"
            )
            self.parsed_files = [p.name for p in parsed_paths]
            for p in parsed_paths:
                fm, _ = parse_frontmatter(p.read_text(encoding="utf-8", errors="replace"))
                src_file = str(fm.get("source_file", "")).strip()
                if src_file:
                    self.source_to_parsed[src_file.lower()] = p
                    self.source_to_parsed[Path(src_file).stem.lower()] = p

        if not WIKI_DIR.exists():
            return

        # 读取 index.md 原文供路由问答使用
        index_file = WIKI_DIR / "index.md"
        if index_file.exists():
            self.index_md_text = index_file.read_text(encoding="utf-8", errors="replace")

        # 扫描所有 Markdown 页面（排除 index.md / log.md）
        for md_file in sorted(WIKI_DIR.rglob("*.md")):
            rel = md_file.relative_to(WIKI_DIR).as_posix()
            if rel in ("index.md", "log.md"):
                continue
            raw_text = md_file.read_text(encoding="utf-8", errors="replace")
            fm, body = parse_frontmatter(raw_text)

            # 提取标题：优先 YAML title，其次首行一级标题，最后文件名
            title = str(fm.get("title", "")).strip()
            if not title:
                h1 = re.search(r"^#\s+(.+)$", body, re.MULTILINE)
                title = h1.group(1).strip() if h1 else md_file.stem

            tags_val = fm.get("tags", [])
            if isinstance(tags_val, str):
                tags_list = [t.strip() for t in re.split(r"[,，;；]", tags_val) if t.strip()]
            elif isinstance(tags_val, list):
                tags_list = [str(t).strip() for t in tags_val if str(t).strip()]
            else:
                tags_list = []

            sources_val = fm.get("sources", [])
            if isinstance(sources_val, str):
                sources_list = [sources_val.strip()] if sources_val.strip() else []
            elif isinstance(sources_val, list):
                sources_list = [str(s).strip() for s in sources_val if str(s).strip()]
            else:
                sources_list = []

            category = infer_category(rel, str(fm.get("type", "")))
            updated = str(fm.get("updated", "")).strip()
            summary = extract_summary(body)

            for t in tags_list:
                self.tags[t] = self.tags.get(t, 0) + 1

            self.pages[rel] = {
                "path": rel,
                "slug": md_file.stem,
                "title": title,
                "type": str(fm.get("type", category.rstrip("s"))).strip() or category,
                "category": category,
                "tags": tags_list,
                "updated": updated,
                "sources": sources_list,
                "summary": summary,
                "body": body,
                "has_warning": "【待核对原 PDF" in body or "待核对原PDF" in body,
            }
            self.backlinks[rel] = []
            self.outlinks[rel] = []

        # 第二遍扫描：构建出链与反向链接边表
        for rel, page in self.pages.items():
            seen_targets = set()
            for _, href in MD_LINK_RE.findall(page["body"]):
                target = resolve_relative_md_link(rel, href)
                if target and target in self.pages and target != rel and target not in seen_targets:
                    seen_targets.add(target)
                    target_page = self.pages[target]
                    self.outlinks[rel].append({
                        "path": target,
                        "title": target_page["title"],
                        "category": target_page["category"],
                        "summary": target_page["summary"],
                    })
                    self.backlinks[target].append({
                        "path": rel,
                        "title": page["title"],
                        "category": page["category"],
                        "summary": page["summary"],
                    })

        # 解析 wiki/log.md
        self._parse_logs()

    def _parse_logs(self) -> None:
        log_file = WIKI_DIR / "log.md"
        if not log_file.exists():
            return
        lines = log_file.read_text(encoding="utf-8", errors="replace").splitlines()
        current_entry: Optional[Dict[str, Any]] = None

        for line in lines:
            m = LOG_LINE_RE.match(line)
            if m:
                if current_entry:
                    self.logs.append(current_entry)
                date_str, action, title = m.group(1), m.group(2).lower(), m.group(3).strip()
                current_entry = {
                    "date": date_str,
                    "action": action,
                    "title": title or f"{action} 操作记录",
                    "details": [],
                }
            elif current_entry and line.strip():
                if not line.strip().startswith("# "):
                    current_entry["details"].append(line.rstrip())

        if current_entry:
            self.logs.append(current_entry)

        # 若 log.md 格式不匹配标准正则，降级按段落展示
        if not self.logs:
            raw = log_file.read_text(encoding="utf-8", errors="replace").strip()
            if raw:
                self.logs.append({
                    "date": "日志原文",
                    "action": "setup",
                    "title": "wiki/log.md 内容",
                    "details": raw.splitlines(),
                })
        else:
            # 最新记录排在最前
            self.logs.reverse()


wiki_index = WikiIndex()

# ---------------------------------------------------------------------------
# FastAPI 应用与只读接口
# ---------------------------------------------------------------------------
app = FastAPI(title="LLM Wiki 只读工作台", version="1.0.0")

if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")
if RAW_DIR.exists():
    app.mount("/raw", StaticFiles(directory=str(RAW_DIR)), name="raw")


@app.get("/", response_class=HTMLResponse)
def serve_home() -> HTMLResponse:
    index_html = STATIC_DIR / "index.html"
    if not index_html.exists():
        raise HTTPException(status_code=404, detail="缺少 static/index.html")
    return HTMLResponse(index_html.read_text(encoding="utf-8"))


@app.post("/api/refresh")
def refresh_index() -> Dict[str, Any]:
    """手动触发热刷新内存索引（后台 Claude Code 更新 wiki 后调用）。"""
    wiki_index.rebuild()
    return {
        "status": "ok",
        "page_count": len(wiki_index.pages),
        "raw_count": len(wiki_index.raw_files),
        "parsed_count": len(wiki_index.parsed_files),
    }


@app.get("/api/tree")
def get_tree() -> Dict[str, Any]:
    groups: Dict[str, List[Dict[str, Any]]] = {cat: [] for cat in CATEGORY_ORDER}
    for page in wiki_index.pages.values():
        groups[page["category"]].append({
            "path": page["path"],
            "slug": page["slug"],
            "title": page["title"],
            "type": page["type"],
            "category": page["category"],
            "tags": page["tags"],
            "updated": page["updated"],
            "summary": page["summary"],
            "has_warning": page["has_warning"],
        })

    categories = []
    for cat in CATEGORY_ORDER:
        items = sorted(groups[cat], key=lambda x: x["title"])
        if items or cat in ("overview", "sources", "concepts", "entities", "comparisons"):
            categories.append({
                "key": cat,
                "label": CATEGORY_LABELS.get(cat, cat),
                "count": len(items),
                "items": items,
            })

    sorted_tags = [
        {"name": k, "count": v}
        for k, v in sorted(wiki_index.tags.items(), key=lambda kv: (-kv[1], kv[0]))
    ]

    return {
        "root_name": ROOT_DIR.name,
        "page_count": len(wiki_index.pages),
        "raw_count": len(wiki_index.raw_files),
        "has_deepseek_key": bool(DEEPSEEK_API_KEY),
        "categories": categories,
        "tags": sorted_tags,
        "summaries": {p["path"]: p["summary"] for p in wiki_index.pages.values()},
        "titles": {p["path"]: p["title"] for p in wiki_index.pages.values()},
    }


@app.get("/api/page")
def get_page(path: str = Query(..., description="wiki/ 下的相对路径")) -> Dict[str, Any]:
    norm = path.lstrip("/")
    if norm not in wiki_index.pages:
        raise HTTPException(status_code=404, detail=f"未找到页面：{norm}")
    page = wiki_index.pages[norm]
    return {
        **page,
        "outlinks": wiki_index.outlinks.get(norm, []),
        "backlinks": wiki_index.backlinks.get(norm, []),
    }


def find_matching_file(directory: Path, hint: str, ext: Optional[str] = None) -> Optional[Path]:
    """容错匹配 raw/ 或 parsed/ 文件（兼容带后缀/不带后缀/部分 slug 匹配）。"""
    if not directory.exists():
        return None
    clean_hint = Path(hint).name
    stem_hint = Path(clean_hint).stem.lower()

    candidates = [p for p in directory.iterdir() if p.is_file() and not p.name.startswith(".")]
    if ext:
        candidates = [p for p in candidates if p.suffix.lower() == ext.lower()]

    # 1. 精确文件名匹配
    for p in candidates:
        if p.name.lower() == clean_hint.lower():
            return p
    # 2. 精确 stem 匹配
    for p in candidates:
        if p.stem.lower() == stem_hint:
            return p
    # 3. 包含匹配
    for p in candidates:
        if stem_hint in p.stem.lower() or p.stem.lower() in stem_hint:
            return p
    return None


@app.get("/api/source")
def get_source(
    file: str = Query(..., description="raw 文件名或 slug"),
    page: Optional[int] = Query(None, description="页码（可选）"),
) -> Dict[str, Any]:
    """
    溯源抽屉数据接口：
    1. 优先返回原始 PDF 的静态访问 URL（用于 iframe 跳页预览 #page=N）
    2. 同时返回 parsed/ 对应页的解析文本（带宽容错降级）
    """
    raw_match = find_matching_file(RAW_DIR, file)
    parsed_match: Optional[Path] = None
    for key in (
        raw_match.name.lower() if raw_match else "",
        raw_match.stem.lower() if raw_match else "",
        Path(file).name.lower(),
        Path(file).stem.lower(),
    ):
        if key and key in wiki_index.source_to_parsed:
            parsed_match = wiki_index.source_to_parsed[key]
            break
    if not parsed_match:
        parsed_match = find_matching_file(PARSED_DIR, file, ext=".md")

    raw_url = f"/raw/{urllib.parse.quote(raw_match.name)}" if raw_match else None
    raw_name = raw_match.name if raw_match else Path(file).name

    parsed_excerpt = ""
    parsed_mode = "missing"
    if parsed_match:
        full_text = parsed_match.read_text(encoding="utf-8", errors="replace")
        if page is not None:
            # 匹配 <!-- page N --> 或 <!-- Page N -->
            marker_re = re.compile(r"<!--\s*page\s+(\d+)\s*-->", re.IGNORECASE)
            matches = list(marker_re.finditer(full_text))
            target_idx = next((i for i, m in enumerate(matches) if int(m.group(1)) == page), None)
            if target_idx is not None:
                start = matches[target_idx].end()
                end = matches[target_idx + 1].start() if target_idx + 1 < len(matches) else len(full_text)
                parsed_excerpt = full_text[start:end].strip()
                parsed_mode = "exact_page"
            else:
                parsed_excerpt = full_text[:4000] + ("\n\n…（未检测到精确页码标记，已展示前 4000 字）" if len(full_text) > 4000 else "")
                parsed_mode = "fallback_head"
        else:
            parsed_excerpt = full_text[:4000] + ("\n\n…（仅展示前 4000 字）" if len(full_text) > 4000 else "")
            parsed_mode = "head"

    return {
        "file": raw_name,
        "page": page,
        "raw_url": raw_url,
        "raw_page_url": f"{raw_url}#page={page}" if (raw_url and page) else raw_url,
        "parsed_file": parsed_match.name if parsed_match else None,
        "parsed_mode": parsed_mode,
        "parsed_excerpt": parsed_excerpt,
    }


@app.get("/api/graph")
def get_graph() -> Dict[str, Any]:
    nodes = []
    edges = []
    for rel, page in wiki_index.pages.items():
        degree = len(wiki_index.outlinks.get(rel, [])) + len(wiki_index.backlinks.get(rel, []))
        nodes.append({
            "id": rel,
            "title": page["title"],
            "category": page["category"],
            "summary": page["summary"],
            "tags": page["tags"],
            "degree": degree,
        })
    for src, targets in wiki_index.outlinks.items():
        for t in targets:
            edges.append({"source": src, "target": t["path"]})
    return {"nodes": nodes, "edges": edges}


@app.get("/api/logs")
def get_logs() -> Dict[str, Any]:
    return {"count": len(wiki_index.logs), "logs": wiki_index.logs}


# ---------------------------------------------------------------------------
# 透明两步路由问答（支持 DeepSeek API 与纯离线本地路由降级）
# ---------------------------------------------------------------------------
class AskRequest(BaseModel):
    question: str


def call_deepseek(messages: List[Dict[str, str]], temperature: float = 0.2) -> str:
    payload = json.dumps({
        "model": DEEPSEEK_MODEL,
        "messages": messages,
        "temperature": temperature,
    }).encode("utf-8")
    req = urllib.request.Request(
        url=f"{DEEPSEEK_BASE_URL}/chat/completions",
        data=payload,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {DEEPSEEK_API_KEY}",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        return data["choices"][0]["message"]["content"]


def local_route_pages(question: str, top_k: int = 4) -> List[Tuple[str, int]]:
    """纯离线关键词路由：在无 API Key 时仍可展示完整检索轨迹与命中页面。"""
    tokens = [t.lower() for t in re.findall(r"[\u4e00-\u9fff]{2,}|[a-zA-Z0-9_-]{2,}", question)]
    # 补充 2-gram 中文切词以提升召回
    zh_chunks = re.findall(r"[\u4e00-\u9fff]+", question)
    for chunk in zh_chunks:
        for i in range(max(0, len(chunk) - 1)):
            tokens.append(chunk[i:i + 2])
    tokens = list(dict.fromkeys(tokens))

    scored: List[Tuple[str, int]] = []
    for rel, page in wiki_index.pages.items():
        haystack = f"{page['title']} {' '.join(page['tags'])} {page['summary']} {page['body'][:1500]}".lower()
        score = 0
        for tk in tokens:
            if tk in page["title"].lower():
                score += 5
            elif tk in " ".join(page["tags"]).lower():
                score += 3
            elif tk in haystack:
                score += 1
        if score > 0:
            scored.append((rel, score))
    scored.sort(key=lambda x: -x[1])
    if not scored and wiki_index.pages:
        return [(next(iter(wiki_index.pages.keys())), 1)]
    return scored[:top_k]


TRACE_CATEGORY_LABELS = {
    "overview": "总览",
    "sources": "来源",
    "concepts": "概念",
    "entities": "实体",
    "comparisons": "对比",
    "other": "页面",
}


def build_trace_file_info(rel_path: str) -> Dict[str, Any]:
    """从内存索引结构化读取页面类型、中文标题与 YAML tags，不依赖翻译。"""
    clean_p = rel_path.lstrip("/").removeprefix("wiki/")
    if clean_p == "index.md":
        return {
            "path": "wiki/index.md",
            "wiki_path": None,
            "category": "index",
            "category_label": "索引",
            "title": "全局路由索引",
            "tags": [],
        }
    page = wiki_index.pages.get(clean_p)
    if page:
        cat = page["category"]
        return {
            "path": f"wiki/{clean_p}",
            "wiki_path": clean_p,
            "category": cat,
            "category_label": TRACE_CATEGORY_LABELS.get(cat, "页面"),
            "title": page["title"],
            "tags": page["tags"],
        }
    return {
        "path": f"wiki/{clean_p}",
        "wiki_path": None,
        "category": "other",
        "category_label": "文件",
        "title": clean_p,
        "tags": [],
    }


@app.post("/api/ask")
def ask_wiki(req: AskRequest) -> Dict[str, Any]:
    question = req.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="问题不能为空")

    trace: List[Dict[str, Any]] = []
    index_summary = wiki_index.index_md_text or "\n".join(
        f"- [{p['title']}]({p['path']}) ({p['category']}): {p['summary']}"
        for p in wiki_index.pages.values()
    )

    trace.append({
        "step": 1,
        "label": "读取全局路由索引 wiki/index.md",
        "files": [build_trace_file_info("index.md")],
        "detail": f"共扫描 {len(wiki_index.pages)} 个已编译 Wiki 页面",
    })

    # 无 DEEPSEEK_API_KEY：降级为纯离线本地路由预览模式
    if not DEEPSEEK_API_KEY:
        hits = local_route_pages(question, top_k=4)
        hit_paths = [h[0] for h in hits]
        trace.append({
            "step": 2,
            "label": f"本地路由命中 {len(hit_paths)} 个 Wiki 页面（离线模式）",
            "files": [build_trace_file_info(p) for p in hit_paths],
            "detail": "未检测到 DEEPSEEK_API_KEY，已自动切换为纯离线关键词路由预览",
        })

        lines = [
            "当前运行在 **纯离线只读预览模式**（配置环境变量 `DEEPSEEK_API_KEY` 后即可启用 DeepSeek 深度综合回答）。根据您的提问，已从 `wiki/index.md` 自动定位到以下最相关的知识页面：\n"
        ]
        for path in hit_paths:
            p = wiki_index.pages[path]
            src_hint = f"（来源：`raw/{p['sources'][0]}`）" if p["sources"] else ""
            lines.append(f"- [{p['title']}]({p['path']}) — {p['summary']} {src_hint}")
        lines.append("\n点击上方任意蓝色链接即可在中栏直接阅读正文并核验原 PDF。")

        return {
            "mode": "offline_preview",
            "answer": "\n".join(lines),
            "trace": trace,
            "cited_pages": hit_paths,
        }

    # 在线两步路由模式（调用 DeepSeek API）
    try:
        route_prompt = (
            "你是 LLM Wiki 路由助手。请根据下方 wiki/index.md 索引表，为用户的提问选出最相关的 2 到 4 个页面路径。\n"
            "只输出严格的 JSON 对象，格式为：{\"paths\": [\"concepts/xxx.md\", ...], \"reason\": \"一句话路由理由\"}。\n"
            "路径必须严格来自索引表中存在的路径。\n\n"
            f"【wiki/index.md】\n{index_summary[:8000]}\n\n"
            f"【用户问题】\n{question}"
        )
        route_raw = call_deepseek([{"role": "user", "content": route_prompt}], temperature=0.0)
        json_match = re.search(r"\{.*\}", route_raw, re.DOTALL)
        selected_paths: List[str] = []
        route_reason = "基于全局目录语义匹配"
        if json_match:
            parsed_route = json.loads(json_match.group(0))
            route_reason = str(parsed_route.get("reason", route_reason))
            for p in parsed_route.get("paths", []):
                clean_p = str(p).lstrip("/").removeprefix("wiki/")
                if clean_p in wiki_index.pages:
                    selected_paths.append(clean_p)

        if not selected_paths:
            selected_paths = [h[0] for h in local_route_pages(question, top_k=3)]

        trace.append({
            "step": 2,
            "label": f"路由命中 {len(selected_paths)} 个 Wiki 页面",
            "files": [build_trace_file_info(p) for p in selected_paths],
            "detail": route_reason,
        })

        # 读取命中页面正文组装上下文
        context_blocks = []
        for p in selected_paths:
            page_obj = wiki_index.pages[p]
            context_blocks.append(
                f"=== 页面路径：{p} | 标题：{page_obj['title']} | 来源：{', '.join(page_obj['sources'])} ===\n"
                f"{page_obj['body'][:4500]}"
            )

        synth_prompt = (
            "你是严谨的企业级 LLM Wiki 只读问答助手。请严格依据下方提供的 Wiki 页面内容回答用户问题：\n"
            "1. 严禁编造文档未提及的条款或数字；若资料存在适用范围差异或存疑项，请明确指出。\n"
            "2. 在回答中引用 Wiki 页面时，必须使用 Markdown 链接格式 `[页面标题](相对路径)`（例如 `[某规范](concepts/xxx.md)`）。\n"
            "3. 引用原始文件页码时，请保留 `raw/文件名.pdf 第N页` 格式以便前端渲染可点击溯源徽章。\n"
            "4. 回答结构清晰、简洁专业。\n\n"
            + "\n\n".join(context_blocks)
            + f"\n\n【用户问题】\n{question}"
        )
        answer_md = call_deepseek([{"role": "user", "content": synth_prompt}], temperature=0.2)

        trace.append({
            "step": 3,
            "label": "综合生成可溯源回答（只读，不回写知识库）",
            "files": [build_trace_file_info(p) for p in selected_paths],
            "detail": f"模型：{DEEPSEEK_MODEL}",
        })

        return {
            "mode": "deepseek",
            "answer": answer_md,
            "trace": trace,
            "cited_pages": selected_paths,
        }
    except urllib.error.URLError as exc:
        raise HTTPException(status_code=502, detail=f"DeepSeek API 网络请求失败：{exc}")
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"问答生成异常：{exc}")


if __name__ == "__main__":
    import uvicorn

    print(f"[LLM Wiki] 知识库根目录：{ROOT_DIR}")
    print(f"[LLM Wiki] 已加载 Wiki 页面：{len(wiki_index.pages)} 篇 | 原件 PDF：{len(wiki_index.raw_files)} 份")
    print(f"[LLM Wiki] DeepSeek API 状态：{'已配置' if DEEPSEEK_API_KEY else '未配置（纯离线预览模式）'}")
    print("[LLM Wiki] 请在浏览器访问：http://127.0.0.1:8000")
    uvicorn.run(app, host="127.0.0.1", port=8000)
