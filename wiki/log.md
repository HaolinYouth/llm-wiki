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
