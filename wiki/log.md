# Wiki Log

## [2026-12-18] setup | 初始化 wiki 目录与 schema
- 新建：CLAUDE.md（schema 草案）；wiki/index.md；wiki/log.md；wiki/overview.md
- 创建目录：wiki/sources/；wiki/concepts/；wiki/entities/（wiki/comparisons/ 延后至首次归档对比结论时创建）

## [2026-12-18] ingest | 北京理工大学关于硕士学位申请者发表学术论文的规定
- 提取：pdftotext -layout -enc UTF-8 按页提取，共 3 页，文本清晰，无表格错位
- 新建：sources/paper-publication-rules.md；concepts/paper-publication-requirement.md；entities/academic-master.md
- 更新：index.md；log.md；overview.md
- 备注：附件仅含机械与运载、信息与电子、理学与材料三个学位评定分委员会的理工类学科要求，其他学科要求本 PDF 未载

## [2026-12-18] setup | 新增 parsed 解析中间层并补齐首份来源解析稿
- 更新：CLAUDE.md（新增 parsed/ 目录、parsed/<slug>.md 头部元数据与 <!-- page N --> 页码标记、复用/重跑规则、待核对原 PDF 标注、核对原文优先读 parsed）
- 新建：parsed/paper-publication-rules.md（pdftotext 4.00 -layout -enc UTF-8，共 3 页；此前该来源未生成解析稿，本次重跑提取补齐）
- 更新：sources/paper-publication-rules.md（基本信息补充「解析稿」）
- 备注：raw/ 未改动；解析稿只在 parsed/ 下，未写入 raw/

## [2026-12-18] lint | 修正 paper-publication-rules 解析漏页及相关页面
- 原因：首次解析探测时使用 `pdftotext -f 1 -l 3` 截断了页码范围，却用截断后的输出误判全文为 3 页；实际 PDF 共 4 页，第4页为人文与社科学位评定分委员会发表要求
- 重跑：parsed/paper-publication-rules.md 不带 -f/-l 全量重新提取（pdftotext 4.00 -layout -enc UTF-8，共 4 页），补齐 `<!-- page 4 -->`
- 更新：sources/paper-publication-rules.md；concepts/paper-publication-requirement.md；overview.md；index.md；CLAUDE.md（新增解析前确认实际总页数的规则）
- 备注：修正此前「PDF 共 3 页、其他学科要求未载」的错误内容；历史记录保留不改（日志只追加）

## [2026-12-18] setup | 精简 CLAUDE.md 的 PDF 解析规则
- 更新：CLAUDE.md（第 6 节移除 PDF 工具、分页批次、页数探测等实现细节，仅保留 parsed 契约、复用/核对与存疑标注；第 9 节 ingest 步骤同步简化）
- 备注：PDF 解析作为实现细节，不在 schema 中展开，schema 聚焦 wiki 构建

## [2026-12-18] ingest | 2024年计算机科学与技术学术型研究生（理工类）培养方案(全日制)
- 解析：新建 parsed/2024-cs-academic.md（pdftotext 4.00 -layout -enc UTF-8，共 7 页）
- 新建：sources/2024-cs-academic.md；entities/cs-academic-master.md；concepts/graduate-training-program.md
- 更新：entities/academic-master.md；index.md；overview.md
- 备注：第3–6页课程设置表在解析稿中行列错位，逐门课程行未录入正文，已在来源页与概念页标注【待核对原 PDF】；课程类别最低学分与总学分数值经对照原 PDF 确认

## [2026-12-18] ingest | 2024年电子信息专业学位研究生（工程类）培养方案(全日制)
- 解析：新建 parsed/2024-electronic-information-professional.md（pdftotext 4.00 -layout -enc UTF-8，共 22 页）
- 新建：sources/2024-electronic-information-professional.md；entities/electronic-information.md；entities/professional-master.md
- 更新：concepts/graduate-training-program.md；entities/academic-master.md；concepts/paper-publication-requirement.md；index.md；overview.md
- 备注：第4–20页课程设置表在解析稿中行列错位，逐门课程行未录入正文，已在来源页标注【待核对原 PDF】；课程类别最低学分与总学分数值经对照原 PDF 确认；第22页为空白页

## [2026-12-18] lint | 批次1审核（2024年培养方案）
- 核对：两份 2024 年培养方案的关键事实（学制、学分、领域代码、培养环节、页码与条款号）逐条与 raw/ 及 parsed/ 核对；parsed/2024-cs-academic.md（7 页）与 parsed/2024-electronic-information-professional.md（22 页）正文与 pdftotext -layout -enc UTF-8 输出逐页一致（仅页标记前加分隔空行），页码标记从 1 连续；raw/ 未改动
- 发现：sources/2024-cs-academic.md 适用对象引用页码（第1–2页）未覆盖本硕博贯通内容（见第6页）；核心要点缺少「一、学科简介与研究方向」的学科简介；培养目标将仅硕士目标包含的「具有良好的科研道德和敬业精神」与两类目标合并表述
- 发现：concepts/graduate-training-program.md 将两份方案表述为「2024 年发布」，与来源页「发布/施行日期：原文未载」不一致；概念页、cs-academic-master.md、electronic-information.md 与 overview.md 对课程表错位仅作描述，未使用【待核对原 PDF】标注
- 发现：sources/2024-electronic-information-professional.md 适用对象引用页码（第1–4页）偏宽，相关表述实际见第1、3页
- 修复：sources/2024-cs-academic.md 补充学科简介、按原文区分硕士/博士培养目标并更正适用对象页码；entities/cs-academic-master.md 补充学科简介；concepts/graduate-training-program.md 更正「发布」表述并在待核对事项补充【待核对原 PDF】标注；entities/cs-academic-master.md、entities/electronic-information.md、concepts/graduate-training-program.md、overview.md 统一补全【待核对原 PDF】标注；sources/2024-electronic-information-professional.md 更正适用对象页码；index.md 同步更新 2024-cs-academic 摘要
- 核对通过：index.md 总页数 10 与内容页面数一致；全部内容页 frontmatter 5 字段顺序及取值、title 与 H1 一致、type 与目录匹配、tags 非空、updated 一致、sources 与 raw/ 文件名逐字一致；相对链接均有效、无孤儿页；log.md 两份 ingest 条目齐全
- 备注：课程设置表逐门课程行列对应关系仍待核对原 PDF（parsed 表格错位），保留【待核对原 PDF】标注；本条目为审核追加

## [2026-12-18] ingest | 北京理工大学关于硕士学位论文或实践成果匿名评阅的规定
- 解析：新建 parsed/anonymous-review-rules.md（pdftotext 4.00 -layout -enc UTF-8，共 4 页）
- 新建：sources/anonymous-review-rules.md；concepts/anonymous-review.md
- 更新：entities/academic-master.md；entities/professional-master.md；index.md；overview.md
- 备注：校学位[2024]12 号，2024-12-17 印发，废止校学位[2017]07 号；文本清晰，无待核对项

## [2026-12-18] ingest | 北京理工大学学位授予工作细则
- 解析：新建 parsed/degree-conferral-rules.md（pdftotext 4.00 -layout -enc UTF-8，共 18 页）
- 新建：sources/degree-conferral-rules.md；concepts/degree-conferral.md；concepts/thesis-defense.md；concepts/degree-review-exceptions.md；entities/degree-evaluation-committee.md
- 更新：concepts/anonymous-review.md；sources/anonymous-review-rules.md；concepts/graduate-training-program.md；entities/academic-master.md；entities/professional-master.md；index.md；overview.md
- 备注：校学位[2024]10 号，2024-12-17 印发，2025-01-01 施行，废止校学位[2021]05 号；含附件《学位审核异常情况的处理办法》；文本清晰，无待核对项

## [2026-12-18] lint | 批次2审核（匿名评阅规定、学位授予工作细则）
- 核对：逐条核对两份来源的关键事实（文号、日期、分数段、评阅结果组合、出席与通过比例、缓授期限、复核时限、条款号与页码）与 `raw/` 及 `parsed/`；`parsed/anonymous-review-rules.md`（4 页）、`parsed/degree-conferral-rules.md`（18 页）正文与 `pdftotext -layout -enc UTF-8` 输出逐页一致，页码标记从 1 连续；`raw/` 未改动
- 发现：`entities/academic-master.md`「关联页面」出现重复的「实体」行（批次2更新遗留）
- 发现：`sources/degree-conferral-rules.md` 多条核心要点引用未含 `raw/<文件名>`（第五条、第六条、第九至十二、十五至十八、二十一至二十五条），不符 §5.2；且部分关键信息缺失或过简（继续教育学士要求与辅修学位条款、评阅人资格与评语要求、答辩委员审阅/提问/投票义务、学位授予程序第6步的上报与汇报、第二十一条第二款）
- 发现：`concepts/degree-review-exceptions.md` 缓授两种情形缺「需要明确缓授时间/期限」及第二种「重新申请评阅、答辩一次」，「缓授最长期限内评阅和申请学位不通过，则学位申请终止」未限定于第二种情形
- 发现：`concepts/degree-conferral.md`、`concepts/thesis-defense.md`、`entities/degree-evaluation-committee.md` 对第五条、第六条、第十条、第十六条、第十七条部分细节过简，且「三分之二或以上」的适用层级表述不精确；`overview.md`「引用但原文未收录」将校学位[2024]11 号文件的完整题名与文号混入《北京理工大学学位授予工作细则》原文引用
- 修复：删除 `academic-master.md` 重复行；`sources/degree-conferral-rules.md` 补全全部引用及上述关键细节；`concepts/degree-conferral.md`、`concepts/thesis-defense.md`、`concepts/degree-review-exceptions.md` 补充条款细节并更正出席比例与缓授期限/一次申请等表述；`entities/degree-evaluation-committee.md` 更正引用页码范围与表述；`overview.md` 更正被引文件题名/文号表述；`index.md` 同步更新 `academic-master`、`professional-master` 摘要
- 核对通过：17 个内容页 frontmatter 5 字段顺序及取值、title 与 H1 一致、type 与目录匹配、tags 非空、updated 一致、sources 与 `raw/` 文件名逐字一致；相对链接无死链、无孤儿页，16 个内容页互相可达；`index.md` 总页数 17 与内容页数一致；`log.md` 两条 ingest 条目齐全；`parsed/` 头部元数据与 `raw/` 文件名一致；`raw/` 未改动
- 备注：保留原有培养方案【待核对原 PDF】标注；本次审核未新增无法判断事项

## [2026-12-18] ingest | 北京理工大学研究生学位论文答辩细则
- 解析：新建 parsed/thesis-defense-rules.md（pdftotext 4.00 -layout -enc UTF-8，共 6 页）
- 新建：sources/thesis-defense-rules.md
- 更新：concepts/thesis-defense.md；entities/degree-evaluation-committee.md；entities/academic-master.md；entities/professional-master.md；sources/degree-conferral-rules.md；index.md；overview.md
- 备注：研【2025】037 号，北京理工大学研究生院 2025-03-28 发布；与校学位[2024]10 号答辩规定一致，未发现冲突；新增【待核对原 PDF】一项：全文称「学位论文答辩」，未写明「实践成果答辩」是否参照本细则执行

## [2026-12-18] lint | 批次3审核（学位论文答辩细则）
- 核对：逐条核对答辩细则关键事实（文号、发布机构与日期、制定依据、答辩申请前提、答辩委员会组成与调整、答辩委员/秘书职责、申请人要求、11 项答辩程序与时长、答辩决议、答辩结果及处理办法、其他与解释权）与 `raw/` 及 `parsed/`；`parsed/thesis-defense-rules.md`（6 页）正文与 `pdftotext -layout -enc UTF-8` 输出逐页一致，页码标记从 1 连续；`raw/` 未改动
- 发现：`sources/thesis-defense-rules.md` 核心要点「答辩委员会组成」「申请人要求」「答辩结果及其处理办法」三条中的多处页码/条款引用缺少 `raw/<文件名>`（仅写「第N页」），不符 §5.2
- 发现：`concepts/thesis-defense.md` 将答辩细则「答辩委员会设秘书一位，应为本校教职人员，没有表决权」置于「硕士学位论文或实践成果答辩」节内，博士节未体现该要求（答辩细则原文为「以上各类答辩委员会」共同规定）；答辩细则关于委员临时因紧急事项不能参加答辩会及调整人数不超过二位的规定亦未在概念页体现
- 发现：`sources/degree-conferral-rules.md`、`concepts/degree-conferral.md` 将校学位[2024]10 号原文「二次学位答辩」简写为「二次答辩」，与答辩细则中特定硕士通过答辩后由学院统一组织的「二次答辩」易混淆；`sources/thesis-defense-rules.md` 比较段落同样简写
- 修复：`sources/thesis-defense-rules.md` 上述三条引用补全 `raw/北京理工大学研究生学位论文答辩细则.pdf`；「矛盾与待核对事项」将校10号「二次答辩」更正为「二次学位答辩」，并补充与校10号的非冲突表述差异（秘书须为本校教职人员、建议授予硕士条件「本单位」/「本校」、「二次答辩」/「二次学位答辩」）；`concepts/thesis-defense.md` 新增「答辩细则共同规定」节（答辩委员会组成依据与分委员会调整权、委员紧急事项改期与调整人数上限、秘书须为本校教职人员且无表决权），硕士节移除秘书条款，博士节「相同规定」改为「基本一致的规定」；`sources/degree-conferral-rules.md`、`concepts/degree-conferral.md` 将相关「二次答辩」改为「二次学位答辩」；`overview.md` 补充差异说明；`index.md` 同步 `thesis-defense` 摘要
- 核对通过：18 个内容页 frontmatter 5 字段顺序及取值、title 与 H1 一致、type 与目录匹配、tags 非空、updated 一致、sources 与 `raw/` 文件名逐字一致；相对链接无死链、无孤儿页；`index.md` 总页数 18 与内容页数一致；`log.md` 本批 ingest 条目齐全；`parsed/` 头部元数据与 `raw/` 文件名一致；`raw/` 未改动
- 备注：既有【待核对原 PDF】（答辩细则未写明「实践成果答辩」是否参照执行）及培养方案课程表错位标注保留；本次审核未新增无法判断事项

## [2026-12-20] setup | 以人工精修 parsed 版本重建 wiki（快照与解析层替换）
- 快照：新建分支 rebuild-manual-parsed 并提交 2e49772（重建前状态，不含 parsed_doubao/）
- 替换：以 parsed_doubao/ 覆盖 parsed/ 全部 6 份解析稿（人工精修 parsed 版本，parsed_at 2026-12-19；培养方案 tool 为 PyMuPDF 2.2 get_text blocks + find_tables 坐标重建课程表，其余为 PyMuPDF 2.2 get_text blocks/sort=True 段落合并重建），随后删除 parsed_doubao/
- 校验：6 份 parsed 的 source_file 与 raw/ 文件名一致，<!-- page N --> 标记从 1 连续覆盖全部页面（7/22/4/18/4/6）
- 备注：raw/ 与 CLAUDE.md 未改动；本次重建以人工精修 parsed 版本为解析层依据

## [2026-12-20] ingest | 2024年计算机科学与技术学术型研究生（理工类）培养方案(全日制)（人工精修 parsed 重建）
- 重建：基于人工精修 parsed/2024-cs-academic.md（parsed_at 2026-12-19）重新 ingest
- 更新：sources/2024-cs-academic.md（新增「课程设置」章节，完整收录 57 门课程并按类别分节，更正课程类别页码，移除【待核对原 PDF】标注）；entities/cs-academic-master.md；concepts/graduate-training-program.md；overview.md；index.md
- 备注：课程设置表经与原 PDF 第3–6页逐行核对一致；本篇无遗留待核对项

## [2026-12-20] ingest | 2024年电子信息专业学位研究生（工程类）培养方案(全日制)（人工精修 parsed 重建）
- 重建：基于人工精修 parsed/2024-electronic-information-professional.md（parsed_at 2026-12-19）重新 ingest
- 更新：sources/2024-electronic-information-professional.md（新增「课程设置」章节，完整收录 310 门课程并按类别分节，更正课程类别页码为第4–20页，移除【待核对原 PDF】标注）；entities/electronic-information.md；concepts/graduate-training-program.md；overview.md；index.md
- 备注：课程设置表经与原 PDF 第4–20页逐行核对一致；第22页空白页说明保留；本篇无遗留待核对项

## [2026-12-20] lint | 批次1审核（人工精修 parsed 重建：2024年培养方案）
- 核对：以 PyMuPDF 2.2 对 `raw/` 两份 2024 年培养方案重新提取文本块与表格，逐行核对 `sources/2024-cs-academic.md`（57 门，5 类）与 `sources/2024-electronic-information-professional.md`（310 门，7 类）课程代码、名称、学时、学分、开课学期、是否必修、课程层次、备注，以及类别页码、门数统计、跨页合并单元格前向填充，结果与 `raw/` 及新版 `parsed/` 完全一致；其他事实、数值、页码、领域代码与章节/说明编号核对无误；`index.md` 总页数 18、全部内容页及 updated/摘要一致；frontmatter、互链、`parsed/` 头部与页码标记、`raw/` 未改动均核对通过
- 发现：`concepts/graduate-training-program.md`「待核对事项」与 `overview.md`「尚存矛盾与数据缺口」仍保留原课程表行列错位/【待核对原 PDF】的旧状态描述（虽注明已移除，仍属残留）
- 发现：`sources/2024-cs-academic.md` 核心要点「课程类别及最低学分」「总学分」「选课说明」及课程设置引言，`sources/2024-electronic-information-professional.md` 同类子项及「必修环节」硕/博子项，页码引用未含 `raw/<文件名>`；两份来源「选课说明」对原「说明」中免修、珠海校区课程替代及本硕博课程贯通等要点记载过简或缺失（EI 珠海校区替代未列明具体课程）；CS 来源「适用对象」仅写学术型硕士研究生，未将学术型博士研究生并列
- 修复：移除 `concepts/graduate-training-program.md`、`overview.md` 中旧状态与警示残留表述（`overview.md` 在「知识范围」注明两份课程设置表已完整重建为 57/310 门）；两来源页全部页码引用补全 `raw/<文件名>`（含 EI 第22页空白页说明及 `overview.md` 被引文件页码），并补全「说明」要点；`sources/2024-cs-academic.md` 适用对象更正为学术型硕士研究生与学术型博士研究生（引用第1–7页）；两来源页「矛盾与待核对事项」简化为「无。」（保留 EI 第22页空白页说明）
- 核对通过：18 个内容页 frontmatter 5 字段顺序及取值、title 与 H1 一致、type 与目录匹配、tags 非空、updated 一致、sources 与 `raw/` 文件名逐字一致；相对链接无死链、无孤儿页；`index.md` 总页数 18 与内容页数一致；`parsed/` 6 份头部元数据、页码标记及 `raw/` 页数（7/22/4/18/4/6）一致；`raw/` 与 CLAUDE.md 未改动
- 备注：本批培养方案课程设置表已无【待核对原 PDF】遗留；仅保留既有与培养方案无关的答辩细则「实践成果答辩」待核对项；本次审核未新增无法判断事项

## [2026-12-20] lint | 补充标注：计算机科学与技术学术型培养方案原文课程名称不一致
- 发现：`raw/2024年计算机科学与技术学术型研究生(理工类)培养方案(全日制).pdf` 第6页「说明」2 所列课程名称「学术道德与科研诚信」与第3页课程设置表课程代码 2200001 的课程名称「科学道德与学术诚信」不一致（同一文件不同页表述不一致）
- 处理：在 sources/2024-cs-academic.md「矛盾与待核对事项」按 §6.4 添加【待核对原 PDF】标注；overview.md「待核对」列表同步补充；暂不判定孰是

## [2026-12-20] ingest | 北京理工大学关于硕士学位论文或实践成果匿名评阅的规定（人工精修 parsed 重建）
- 重建：基于人工精修 parsed/anonymous-review-rules.md（parsed_at 2026-12-19，tool: PyMuPDF 2.2 get_text blocks/sort=True 段落合并重建）重新 ingest；逐条对照新版 parsed 复核，正文与引用页码一致，无内容性差异
- 更新：sources/anonymous-review-rules.md（标注解析稿为人工精修版，updated 更新）；concepts/anonymous-review.md；entities/academic-master.md；entities/professional-master.md；entities/degree-evaluation-committee.md；concepts/thesis-defense.md；index.md
- 备注：校学位[2024]12 号；无遗留待核对项

## [2026-12-20] ingest | 北京理工大学学位授予工作细则（人工精修 parsed 重建）
- 重建：基于人工精修 parsed/degree-conferral-rules.md（parsed_at 2026-12-19，tool: PyMuPDF 2.2 get_text blocks/sort=True 段落合并重建）重新 ingest；逐条对照新版 parsed 复核，正文与引用页码一致，无内容性差异
- 更新：sources/degree-conferral-rules.md（标注解析稿为人工精修版，updated 更新）；concepts/degree-conferral.md；concepts/degree-review-exceptions.md；concepts/thesis-defense.md；entities/degree-evaluation-committee.md；index.md（与上一条共同涉及页面统一刷新 updated）
- 备注：校学位[2024]10 号，含附件《学位审核异常情况的处理办法》；无遗留待核对项

## [2026-12-20] lint | 批次2审核（人工精修 parsed 重建：匿名评阅规定、学位授予工作细则）
- 核对：以 PyMuPDF 2.2 与 pdftotext 4.00 提取 `raw/` 两份 PDF 逐页文本，与新版 `parsed/anonymous-review-rules.md`（4 页）、`parsed/degree-conferral-rules.md`（18 页）逐页比对：除页脚页码被去除、段落重排外正文逐字一致，无缺失或错误；`<!-- page N -->` 从 1 连续覆盖全部页面，头部 `source_file`/`tool`/`parsed_at` 正确；逐条核对文号、日期、分数段、评阅结果组合、出席与通过比例、缓授期限、复核时限、条款号与页码，均与 `raw/` 及新版 parsed 一致；匿名评阅规定相关页面（`sources/anonymous-review-rules.md`、`concepts/anonymous-review.md`）核对无误；`raw/` 未改动
- 发现：`sources/degree-conferral-rules.md` 核心要点缺博士培养方案（第十四条），硕士培养方案（第八条）省略「根据硕士学位学术水平或实践能力的要求」「结合学科、专业特点」；第五条第一段引文页码仅写第2页（该句跨第2–3页）；硕士、博士授予程序缺「评阅通过后可申请学位答辩」「由培养单位统一负责受理」及分委员会/校委员会可作出的决议类型
- 发现：`concepts/degree-conferral.md` 硕士、博士授予程序同样缺「结业转毕业期限」「评阅通过后可申请学位答辩」「统一负责受理」「主管研究生教学的院长（副院长）审核」及第6步「留学生中心」
- 发现：`entities/degree-evaluation-committee.md` 概述将校学位评定委员会办公室一并称为「审议与决策机构」不准确；「学位论文评阅」仅列硕士评阅，缺博士评阅（第十六条）；「学位审核异常情况」缺「可不予受理其学位申请」（第14页）
- 发现：`concepts/degree-review-exceptions.md` 一处引文「第12页第二十五条」缺逗号分隔，格式与 §5.2 示例不一致
- 修复：`sources/degree-conferral-rules.md` 补全硕士培养方案并新增博士培养方案要点，第五条首段页码改为第2–3页，硕士/博士授予程序补全上述环节与决议类型；`concepts/degree-conferral.md` 同步补全硕士/博士授予程序细节及留学生中心；`entities/degree-evaluation-committee.md` 概述改为「相关机构」，补博士评阅主体与「不予受理学位申请」；`concepts/degree-review-exceptions.md` 规范引文标点
- 核对通过：18 个内容页 frontmatter 5 字段顺序及取值、title 与 H1 一致、type 与目录匹配、tags 非空、updated 与 `index.md` 一致、sources 与 `raw/` 文件名逐字一致；相对链接无死链、无孤儿页；`index.md` 总页数 18 覆盖全部内容页且摘要无需变更；`log.md` 含重建 setup 条目、批次 1 lint 条目与本批两条 ingest 条目；`parsed/` 6 份头部元数据、页码标记及 `raw/` 页数（7/22/4/18/4/6）一致；`raw/` 与 CLAUDE.md 未改动
- 备注：保留 `sources/2024-cs-academic.md` 与 `overview.md` 中课程名称不一致的【待核对原 PDF】标注（原 PDF 第6页「说明」2「学术道德与科研诚信」与第3页课程设置表 2200001「科学道德与学术诚信」），以及答辩细则未写明「实践成果答辩」参照执行的既有【待核对原 PDF】标注；本批未新增无法判断事项

## [2026-12-20] ingest | 北京理工大学研究生学位论文答辩细则（人工精修 parsed 重建）
- 重建：基于人工精修 parsed/thesis-defense-rules.md（parsed_at 2026-12-19，tool: PyMuPDF 2.2 get_text blocks/sort=True 段落合并重建）重新 ingest；逐条对照新版 parsed 复核，正文与引用页码一致，无内容性差异
- 更新：sources/thesis-defense-rules.md（标注解析稿为人工精修版，updated 更新）；concepts/thesis-defense.md；entities/degree-evaluation-committee.md；entities/academic-master.md；entities/professional-master.md；sources/degree-conferral-rules.md；index.md
- 备注：研【2025】037 号；与校学位[2024]10 号答辩规定一致；保留【待核对原 PDF】一项（新版 parsed 全文仍表述为「学位论文答辩」，未写明「实践成果答辩」是否参照本细则执行）

## [2026-12-20] ingest | 北京理工大学关于硕士学位申请者发表学术论文的规定（人工精修 parsed 重建）
- 重建：基于人工精修 parsed/paper-publication-rules.md（parsed_at 2026-12-19，tool: PyMuPDF 2.2 get_text blocks/sort=True 段落合并重建）重新 ingest；逐条对照新版 parsed 复核，正文与引用页码一致，无内容性差异
- 更新：sources/paper-publication-rules.md（标注解析稿为人工精修版，updated 更新）；concepts/paper-publication-requirement.md；entities/academic-master.md；index.md
- 备注：校学位[2016]12 号；无遗留待核对项

## [2026-12-20] lint | 批次3审核（人工精修 parsed 重建：学位论文答辩细则、论文发表规定）
- 核对：以 PyMuPDF 2.2 提取 `raw/` 两份 PDF 逐页文本，与新版 `parsed/thesis-defense-rules.md`（6 页）、`parsed/paper-publication-rules.md`（4 页）逐页比对：除页脚页码被去除、段落重排外正文逐字一致，无缺失或错误；`<!-- page N -->` 从 1 连续覆盖全部页面，头部 `source_file`/`tool`/`parsed_at` 正确；逐条核对答辩细则关键事实（文号、发布机构与日期、制定依据、答辩申请前提、答辩委员会组成与调整、答辩委员/秘书职责、申请人要求、11 项答辩程序与时长、答辩决议、答辩结果及处理办法、其他与解释权）与论文发表规定关键事实（文号、审议通过、印发日期、说明 1–6、理工类与人文社科类附件要求、实施时间、解释权），均与 `raw/` 及新版 parsed 一致；`raw/` 未改动
- 发现：`sources/paper-publication-rules.md` 对人文社科类附件要求与实施时间记载不全（缺教育学、设计学/美术学的「第一作者（或导师第一，本人第二）」署名条件、教育学「会议或检索源期刊检索」及政策专报「含导师第一、本人第二」、人文与社科分会其它学科 2015 年及以前入学「发文高于本规定的可采用本规定执行」的过渡、同等学力 2015 年及以前报到人员的过渡，适用对象亦未写明同等学力人员系通过论文答辩后申请硕士学位时参照执行）；`entities/academic-master.md` 实施时间仅引第3页且未含人文与社科分会其它学科过渡；`sources/thesis-defense-rules.md` 博士答辩委员会五项条件仅列类别、将「申请人导师不能作为答辩委员，但需依规全程参加答辩」简写为「导师不得作为委员」，答辩程序第 4 项未写「针对预答辩意见（博士）和评阅意见」、第 5 项将「应当具有承担专业实践工作的能力」写作「应体现」
- 修复：`sources/paper-publication-rules.md` 补全人文社科类附件要求、署名条件、过渡办法与适用对象表述，并同步关键条款表；`entities/academic-master.md` 实施时间补全过渡并改引第3–4页；`sources/thesis-defense-rules.md` 按原文列明博士答辩委员会五项条件并更正答辩程序第 4–5 项表述；`index.md` 对应摘要无需变更（updated 仍为 2026-12-20）
- 核对通过：18 个内容页 frontmatter 5 字段顺序及取值、title 与 H1 一致、type 与目录匹配、tags 非空、updated 与 `index.md` 一致、sources 与 `raw/` 文件名逐字一致；相对链接无死链、无孤儿页，页面互达；`index.md` 总页数 18 覆盖全部内容页；`log.md` 含重建 setup、全部 6 条 ingest 重建条目及各批 lint 条目；`parsed/` 6 份（7/22/4/18/4/6 页）头部元数据与页码标记核对通过，正文为人工精修版本且与 `raw/` 一致；`raw/` 与 `CLAUDE.md` 未改动；`parsed_doubao/` 已不存在，未发现临时文件遗留
- 保留：`sources/thesis-defense-rules.md`、`concepts/thesis-defense.md` 与 `overview.md` 中答辩细则未写明「实践成果答辩」是否参照执行的【待核对原 PDF】标注（新版 parsed 仍全文表述为「学位论文答辩」，未载「实践成果」）；`sources/2024-cs-academic.md` 与 `overview.md` 中课程名称「学术道德与科研诚信」/「科学道德与学术诚信」不一致的【待核对原 PDF】标注；「二次答辩」与「二次学位答辩」在页面中已区分，未发现张冠李戴或矛盾
- 备注：本批审核未新增无法判断事项
