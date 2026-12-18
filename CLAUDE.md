# CLAUDE.md — LLM Wiki 项目 Schema

本文件是本项目的 schema，规定目录结构、命名规则、页面格式、引用规范与操作流程。每次会话开始先完整阅读并严格遵守。修改本文件前必须先与用户确认。

## 1. 项目概述

- 本项目按 LLM Wiki 模式维护个人知识库：在用户与原始资料之间，由 Claude 持续构建并维护一个持久化、互相链接的 Markdown wiki。
- 结构分层：
  - `raw/` — 原始来源（PDF 等），**只读**，是事实的唯一来源；
  - `parsed/` — 解析中间层：从 `raw/` 中 PDF 忠实提取的文本，按 `parsed/<slug>.md` 存放，供按页查阅与核对原文；
  - `wiki/` — 由 Claude 撰写和维护的全部页面；
  - 本文件 — schema，约定工作方式。
- 分工：用户负责提供来源、提出问题和确认结论；Claude 负责摘要、交叉引用、归档与索引等全部维护工作。
- 语言：wiki 正文一律使用中文；文号、年份、专有名词（含机构名、文件名）保持原文写法。

## 2. 目录结构（固定）

`wiki/` 下只允许**单层子目录**，不继续嵌套；除下列文件外不得在 `wiki/` 放其他文件或目录：

```
llm_wiki_test/
├── CLAUDE.md                     # 本文件（schema）
├── raw/                          # 原始资料，只读
├── parsed/                       # 解析中间层：每个 PDF 一份忠实提取文本（单层）
│   └── <slug>.md                 # 与 wiki/sources/<slug>.md 同 slug
└── wiki/
    ├── index.md                  # 全站目录（机器可解析，见第 8 节）
    ├── log.md                    # 追加式操作日志
    ├── overview.md               # 总览 / 综述页（type: overview）
    ├── sources/                  # 每份原始文件一个摘要页（type: source）
    ├── concepts/                 # 概念 / 规则 / 流程页（type: concept）
    ├── entities/                 # 实体页：学科、学位类型、机构等（type: entity）
    └── comparisons/              # 经用户确认后归档的对比、辨析与综合问答结论（type: comparison）
```

固定映射（`type` ↔ 存放位置），不得混放：

| type | 路径 |
| --- | --- |
| `source` | `wiki/sources/<slug>.md` |
| `concept` | `wiki/concepts/<slug>.md` |
| `entity` | `wiki/entities/<slug>.md` |
| `comparison` | `wiki/comparisons/<slug>.md` |
| `overview` | `wiki/overview.md`（仅此一个文件） |

- 不新建上述之外的子目录（例如不建 `raw/assets/`、`wiki/notes/` 等）。
- `parsed/` 为单层目录，只存放 `<slug>.md`，不建子目录；slug 与对应来源页 `wiki/sources/<slug>.md` 一致（如 `parsed/paper-publication-rules.md` ↔ `wiki/sources/paper-publication-rules.md`）。
- `parsed/`、`sources/`、`concepts/`、`entities/` 在首次 ingest 时创建；`comparisons/` 可延后到首次归档对比结论时再创建。

## 3. 文件命名

- 所有 wiki 页面文件名统一使用**简洁、无括号和特殊符号的英文 slug**：
  - 仅允许小写字母、数字和连字符 `-`，以字母或数字开头结尾，不含空格、下划线、括号、点（`.md` 扩展名除外）；
  - 建议 2–5 个单词，如 `2024-cs-academic.md`、`paper-publication-requirement.md`；
  - 全库唯一，不含拼音；同一主题不同来源可用年份或限定词区分。
- 中文标题不体现在文件名中，写在：
  1. YAML frontmatter 的 `title` 字段；
  2. 正文第一行的一级标题 `# <title>`（与 `title` 保持一致）。
- `parsed/` 下的文件名同样遵循英文 slug 规则，并与对应来源页 `wiki/sources/<slug>.md` 使用同一 slug。
- `index.md`、`log.md`、`overview.md` 为保留文件名，不得复用为其他页面。

## 4. YAML Frontmatter（wiki 内容页面必填；除 index.md / log.md 外）

固定包含以下 5 个字段，顺序一致，不得增删改名：

```yaml
---
title: "2024年计算机科学与技术学术型研究生(理工类)培养方案(全日制)"
type: source
tags:
  - 培养方案
  - 学术型硕士
  - 计算机科学与技术
updated: 2026-12-18
sources:
  - 2024年计算机科学与技术学术型研究生(理工类)培养方案(全日制).pdf
---
```

| 字段 | 取值规则 |
| --- | --- |
| `title` | 中文（或原文）标题，用双引号包裹；与该文件 H1 完全一致 |
| `type` | 只能取 `source` / `concept` / `entity` / `comparison` / `overview`，且与所在目录匹配（见第 2 节） |
| `tags` | YAML 列表，中文或专有名词标签，至少 1 个，全库尽量复用已有标签 |
| `updated` | 最后修改日期，格式 `YYYY-MM-DD`，每次修改页面时更新 |
| `sources` | YAML 列表，填写该页依据的 `raw/` 文件名（仅文件名，不含 `raw/` 前缀，必须与 `raw/` 中实际文件名逐字一致）；overview 可列出全部已 ingest 的来源 |

- 以上 5 字段仅适用于 `wiki/` 内容页面；`parsed/` 文件的头部元数据格式见第 6.2 节。

## 5. 链接与引用

### 5.1 页面间链接

- 一律使用**标准相对路径 Markdown 链接**，写 title 或自然名称作链接文字，不使用 `[[wikilink]]`：

| 从 | 到 | 写法示例 |
| --- | --- | --- |
| `wiki/index.md` | 子目录页面 | `[2024年计算机…培养方案](sources/2024-cs-academic.md)` |
| `wiki/overview.md` | 子目录页面 | `[学位授予条件](concepts/degree-conferral.md)` |
| `wiki/sources/x.md` | 概念页 | `[学位授予条件](../concepts/degree-conferral.md)` |
| `wiki/concepts/x.md` | 来源页 | `[学位授予工作细则摘要](../sources/degree-conferral-rules.md)` |
| `wiki/concepts/x.md` | 实体页 | `[计算机科学与技术（学术型）](../entities/cs-academic-master.md)` |

- 新增或修改任何页面时，同步补全双向链接：相关概念页、实体页、来源页互相可达；不得产生无入链的孤儿页（overview 与 index 除外）。

### 5.2 引用 raw/ 原件与 parsed/ 核对

- 引用原始文件时，使用行内代码写 `raw/` 下的完整文件名，并紧跟页码或条款号：

  - `（见 raw/北京理工大学学位授予工作细则.pdf 第3页，第五条）`
  - `（见 raw/2024年计算机科学与技术学术型研究生(理工类)培养方案(全日制).pdf 第5页「课程设置」表）`

- **不得**把 raw 文件伪装成 wiki 页面：不为 raw 文件创建 Markdown 链接，不为其建 wiki 页面，不列入 `index.md`。
- 页码：以 PDF 文件页序（PDF 第 1 页 = 文件第 1 页）为准，与 `parsed/<slug>.md` 中 `<!-- page N -->` 的 N 一致；若原件有印刷页码，写成「第N页（原件页码 M）」。
- 核对原文时优先读 `parsed/<slug>.md` 的对应页码（见第 6 节）；不得把 parsed 文本当作可链接的 wiki 页面。
- 每一条事实性陈述都必须能追溯到 `raw/` 的具体页码或条款号；没有出处的信息不得作为事实写入。

## 6. 读写边界、parsed 中间层与 PDF 处理

### 6.1 读写边界

- `raw/` **严格只读**：不得在 `raw/` 中新建、修改、重命名、移动或删除任何文件，包括提取后的文本、缓存和任何中间文件。
- 解析产出的文本只写入 `parsed/<slug>.md`（见 6.2）；知识库页面只写入 `wiki/`；本文件须经用户确认后才可修改。
- 除 `parsed/` 与 `wiki/` 外，不在项目内其他位置创建或遗留中间文件。
- 若确需辅助脚本，放在项目外（如系统临时目录），用完后清理；脚本不得位于 `raw/` 内。

### 6.2 parsed 解析中间层

- 每个 PDF 对应一个 `parsed/<slug>.md`，slug 与 `wiki/sources/<slug>.md` 相同。
- 顶部以 YAML frontmatter 记录三项元数据（字段名与顺序固定）：

```markdown
---
source_file: 北京理工大学关于硕士学位申请者发表学术论文的规定.pdf
tool: pdftotext 4.00 (-layout -enc UTF-8)
parsed_at: 2026-12-18
---

<!-- page 1 -->
<第 1 页提取文本>

<!-- page 2 -->
<第 2 页提取文本>
```

| 字段 | 含义 |
| --- | --- |
| `source_file` | 来源文件名：`raw/` 下的文件名（仅文件名，不含 `raw/` 前缀，与实际文件名逐字一致） |
| `tool` | 解析工具及版本与关键参数（如 `pdftotext 4.00 (-layout -enc UTF-8)`；脚本则写脚本用途与版本） |
| `parsed_at` | 提取日期，格式 `YYYY-MM-DD` |

- 正文：每页以 `<!-- page N -->` 标记开头（N 从 1 起，等于 PDF 文件页序），其后为**忠实提取**的原始文本；保留原文的条款序号、数字、文号、专名与版面换行。标记必须从 1 连续覆盖全部页面（含空白页），不得缺页。
- **解析阶段只做忠实提取**：不补全、不改写、不纠正数字与条款，不调整顺序，不添加摘要、解读或修订注释。提取有疑点也原样保留，由后续环节标注。
- **复用规则**：`parsed/<slug>.md` 已存在时默认直接读取复用，**不重复解析**；除非用户明确要求重跑或更换解析工具（重跑时更新 `tool` / `parsed_at`，并在 `log.md` 记录）。
- 禁止把解析文本、缓存或任何中间文件写入 `raw/`。

### 6.3 读取 PDF 与生成 parsed

- 先检查 `parsed/<slug>.md` 是否存在：存在则直接复用（见 6.2）。
- 不存在时，先在对话中明确说明：
  1. 拟使用的**本地工具或脚本**（如 `pdftotext -layout`、Python 的 `pdfplumber` / `pypdf` / `PyMuPDF`，以本机实际可用为准）；
  2. 提取方式（**按页分批**提取，给出页码范围）；
  3. 提取结果将写入 `parsed/<slug>.md`（绝不写入 `raw/`）。
- 说明后再执行；需要安装新工具时先征得用户同意。
- 首次解析前必须先确定**实际总页数**：对全文做一次不带 `-f` / `-l` 的完整提取（按换页符 `\f` 计数），或从 PDF 元数据读取页数；**不得用被 `-f` / `-l` 截断后的输出推断总页数**。生成 parsed 后应校验页码标记 `1..N` 与总页数一致，缺页须重跑。
- 核对原文时**优先读 `parsed/<slug>.md` 的对应页码**（按 `<!-- page N -->` 定位）；仅当 parsed 缺失、内容存疑或需要确认版面时，才直接查看 `raw/` 原 PDF。

### 6.4 存疑与禁止猜测

遇到以下情况，一律在对应位置显式标注 `【待核对原 PDF：原因；raw/文件名 第N页】`（示例：`【待核对原 PDF：表格跨页错位；raw/北京理工大学学位授予工作细则.pdf 第3页】`），**绝不猜测、不补造**，且**不得直接当作确凿事实写入 `wiki/`**（可在页面「矛盾与待核对事项」中列明，但不进入正文事实陈述）：

- 表格错位、串行或跨页断裂，无法可靠还原行列关系；
- 缺字、扫描模糊、OCR / 文本提取识别不清或字符可疑；
- 语义不通、原文未写明、表述含糊，或条款编号 / 文号无法确认；
- 不同文件之间（或同一文件不同页之间）存在冲突且无法判定孰是；
- 页码、条款号对应关系不确定。

不得凭记忆或外部知识补全原文内容；外部背景信息（如有必要）必须明确标注为「外部信息」且不作为原文事实陈述。

## 7. 页面模板

### 7.1 source（`wiki/sources/<slug>.md`）

```markdown
---
title: ""
type: source
tags: []
updated: YYYY-MM-DD
sources: []
---

# <title>

## 基本信息
- 原件：`raw/<文件名>`（文号、发布/施行日期、适用对象；原文未载则标注「原文未载」）
- 解析稿：`parsed/<slug>.md`

## 核心要点
- 要点一（`raw/<文件名>` 第N页，第X条）

## 关键条款
| 条款 | 内容摘要 | 位置 |
| --- | --- | --- |

## 关联页面
- [概念/实体标题](../concepts/<slug>.md)

## 矛盾与待核对事项
- 无 / 逐条列出
```

### 7.2 concept（`wiki/concepts/<slug>.md`）

包含：定义 / 适用范围、规则要点（逐条注明出处）、与其他概念或实体的关系（相对链接）、关联来源页、待核对事项。

### 7.3 entity（`wiki/entities/<slug>.md`）

包含：概述、属性或规定要点（注明出处）、关联概念 / 来源页（相对链接）、待核对事项。

### 7.4 comparison（`wiki/comparisons/<slug>.md`）

**仅在用户明确确认归档后创建**。包含：问题或背景、确认日期、对比 / 辨析正文（表格或分节）、结论、证据来源（`raw/` 引用 + 相关 wiki 页面链接）。

### 7.5 overview（`wiki/overview.md`）

全库总览与当前综述：知识范围、主要结论、各主题入口（相对链接）、尚存矛盾与数据缺口。随 ingest 与已归档的结论持续更新。

## 8. 特殊文件格式（供前端解析）

### 8.1 `wiki/index.md`

- 固定结构：顶部标题与统计行，随后按 `## sources`、`## concepts`、`## entities`、`## comparisons` 四个二级标题分节（空节保留标题），每节一张固定 5 列的表格。
- 每次 ingest、新增或重命名 / 删除页面后必须同步更新；页面标题为 `title` 值。
- 统计行中的「总页数」仅统计 `wiki/` 内容页面（`overview.md` + 四个子目录中的页面），不含 `index.md`、`log.md` 与 `parsed/`。

```markdown
# Wiki Index

> 总页数：N ｜ 最后更新：YYYY-MM-DD ｜ 总览：[overview](overview.md)

## sources

| 页面 | 标题 | tags | updated | 摘要 |
| --- | --- | --- | --- | --- |
| [2024-cs-academic](sources/2024-cs-academic.md) | 2024年计算机科学与技术学术型研究生(理工类)培养方案(全日制) | 培养方案, 学术型硕士 | 2026-12-18 | 一句话摘要 |

## concepts

| 页面 | 标题 | tags | updated | 摘要 |
| --- | --- | --- | --- | --- |

## entities

| 页面 | 标题 | tags | updated | 摘要 |
| --- | --- | --- | --- | --- |

## comparisons

| 页面 | 标题 | tags | updated | 摘要 |
| --- | --- | --- | --- | --- |
```

### 8.2 `wiki/log.md`

- 只追加、不回改。每条记录以统一前缀开头，保证 `grep "^## \[" wiki/log.md | tail -5` 可用：

```markdown
# Wiki Log

## [YYYY-MM-DD] ingest | <来源标题>
- 解析：新建 parsed/<slug>.md（<工具>，共N页）或复用已有 parsed/<slug>.md
- 新建：sources/<slug>.md；concepts/<slug>.md
- 更新：entities/<slug>.md；index.md；overview.md
- 备注：<待核对原 PDF/矛盾等>

## [YYYY-MM-DD] query | <问题标题>
- 结论摘要：…
- 归档：comparisons/<slug>.md（经用户确认）

## [YYYY-MM-DD] lint | <范围>
- 发现：…
- 处理：…
```

- 操作类型固定为 `ingest` / `query` / `lint` / `setup`。

## 9. 操作流程

### 9.1 Ingest（摄入来源）

默认逐份处理：

1. 确认来源文件，检查 `parsed/<slug>.md`：已存在则直接复用；不存在则说明提取工具与分页计划（见第 6 节）并生成 `parsed/<slug>.md`。
2. 基于 `parsed/<slug>.md` 按页阅读（需要确认版面或存疑时查看 `raw/` 原 PDF），整理核心要点与出处；遇存疑按 6.4 节标注 `【待核对原 PDF：…】`。
3. 向用户汇报：关键要点、疑似矛盾或缺口、拟新建 / 拟更新的页面清单，经确认后落盘。
4. 写入：新建 `sources/` 摘要页；新建或更新相关 `concepts/`、`entities/` 页面并加双向链接；更新 `overview.md`；更新 `index.md`；向 `log.md` 追加 `ingest` 条目。一份来源可能触及 10–15 个页面，属正常。
5. 如产生跨来源的对比结论，仅向用户提出归档建议，经确认后才写入 `comparisons/`。

### 9.2 Query（提问）

1. 先读 `wiki/index.md`，定位并阅读相关页面，必要时沿链接继续深入。
2. 用中文作答，并给出引用：wiki 页面相对链接 + `raw/` 文件名与页码 / 条款号；核对原文时优先读 `parsed/<slug>.md` 对应页码。遇表格错位、缺字、语义不通或跨文件冲突，按 6.4 节显式标注 `【待核对原 PDF：…】`，不得直接当作确凿事实。
3. 若回答属于有价值的对比、辨析或综合结论，询问用户是否归档；**经用户确认后**才写入 `comparisons/<slug>.md`（`type: comparison`），并同步 `index.md` 与 `log.md`。未确认的结论只停留在对话中，不落盘。

### 9.3 Lint（健康检查）

按要求检查并先汇报、经用户确认后再修复，最后追加 `lint` 日志：

- 页面间或条款间的矛盾；
- 被新来源推翻或取代的过期陈述；
- 无入链的孤儿页；
- 反复被提及但缺少独立页面的概念；
- 缺失的交叉链接；
- 可由补充资料填补的数据缺口（可建议新问题或新来源）；
- frontmatter 字段缺失、命名违规、链接失效、`sources` 与 `raw/` 不一致等技术性问题；
- `parsed/` 相关问题：缺失对应解析稿、slug 与来源页不一致、头部元数据缺失，以及是否存在误写入 `raw/` 的中间文件。

## 10. 质量原则

- 宁可标注「待核对原 PDF」，也不写入不确定的内容；不虚构条款、数字、日期和文号。
- 解析层只做忠实提取；核对原文先读 `parsed/` 对应页码（按 `<!-- page N -->` 定位），存疑时再看原 PDF。
- 结论必须可溯源；引用格式严格遵循第 5.2 节。
- 任何页面修改同步更新 `updated`、`index.md`、`log.md`，并维护互链。
- wiki 是纯 Markdown + YAML 文件集合，保持格式统一、可被程序解析。
