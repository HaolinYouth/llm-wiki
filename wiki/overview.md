---
title: "知识库总览"
type: overview
tags:
  - 总览
updated: 2026-12-20
sources:
  - 北京理工大学关于硕士学位申请者发表学术论文的规定.pdf
  - 2024年计算机科学与技术学术型研究生(理工类)培养方案(全日制).pdf
  - 2024年电子信息专业学位研究生(工程类)培养方案(全日制).pdf
  - 北京理工大学关于硕士学位论文或实践成果匿名评阅的规定.pdf
  - 北京理工大学学位授予工作细则.pdf
  - 北京理工大学研究生学位论文答辩细则.pdf
---

# 知识库总览

## 知识范围

- 北京理工大学硕士学位申请相关管理规定：学位授予、论文发表、匿名评阅、答辩及研究生培养方案等（`raw/` 中 6 份来源已全部 ingest）。
- 解析层：`parsed/` 于 2026-12-20 起采用人工精修解析稿（parsed_at 2026-12-19；培养方案课程表由 PyMuPDF 2.2 的 get_text blocks + find_tables 坐标重建），并据此重建 wiki（计算机科学与技术学术型 57 门、电子信息专业学位 310 门课程设置表均已完整重建）。

## 已收录来源

- [北京理工大学关于硕士学位申请者发表学术论文的规定](sources/paper-publication-rules.md)（校学位[2016]12 号，2016 年印发）
- [2024年计算机科学与技术学术型研究生（理工类）培养方案(全日制)](sources/2024-cs-academic.md)（网页打印稿，页眉标注 2024/11/6）
- [2024年电子信息专业学位研究生（工程类）培养方案(全日制)](sources/2024-electronic-information-professional.md)（网页打印稿，页眉标注 2024/11/6）
- [北京理工大学关于硕士学位论文或实践成果匿名评阅的规定](sources/anonymous-review-rules.md)（校学位[2024]12 号，2024 年 12 月 17 日印发）
- [北京理工大学学位授予工作细则](sources/degree-conferral-rules.md)（校学位[2024]10 号，2024 年 12 月 17 日印发，2025 年 1 月 1 日起施行）
- [北京理工大学研究生学位论文答辩细则](sources/thesis-defense-rules.md)（研【2025】037 号，北京理工大学研究生院，2025 年 3 月 28 日）

## 主要主题与入口

- [硕士学位申请者发表学术论文要求](concepts/paper-publication-requirement.md)
- [研究生培养方案](concepts/graduate-training-program.md)
- [硕士学位论文或实践成果匿名评阅](concepts/anonymous-review.md)
- [学位授予](concepts/degree-conferral.md)
- [学位论文或实践成果答辩](concepts/thesis-defense.md)
- [学位审核异常情况的处理办法](concepts/degree-review-exceptions.md)
- [学术型硕士研究生](entities/academic-master.md)
- [专业学位硕士研究生](entities/professional-master.md)
- [计算机科学与技术（学术型）](entities/cs-academic-master.md)
- [电子信息（专业学位类别）](entities/electronic-information.md)
- [学位评定委员会](entities/degree-evaluation-committee.md)

## 尚存矛盾与数据缺口

- 页面间矛盾：暂无（当前 6 份来源之间未发现冲突；两份培养方案对「培养环节及学位论文相关工作」的规定一致；学位论文答辩细则与学位授予工作细则关于答辩委员会组成、表决比例、未通过处理等规定一致；两文件在答辩委员会秘书须为本校教职人员、建议授予硕士学位条件表述「本单位」/「本校」及「二次答辩」/「二次学位答辩」用语上存在差异，非冲突）。
- 数据缺口：`raw/` 中 6 份来源已全部 ingest。
- 引用但原文未收录：《北京理工大学学位授予工作细则》引用的《北京理工大学关于研究生申请学位创新成果的相关规定》《北京理工大学关于博士学位论文或实践成果预答辩的规定》《关于博士学位论文或实践成果匿名评阅的规定》等文件原文不在 `raw/` 中；《北京理工大学关于硕士学位论文或实践成果匿名评阅的规定》（校学位[2024]12 号）已收录，其第3页引用了《北京理工大学博士学位论文或实践成果匿名评阅的规定》（校学位[2024]11 号）（`raw/北京理工大学关于硕士学位论文或实践成果匿名评阅的规定.pdf` 第3页）。
- 待核对：
  - 计算机科学与技术学术型培养方案原 PDF 第6页「说明」2 的课程名称「学术道德与科研诚信」与第3页课程设置表课程代码 2200001 的「科学道德与学术诚信」表述不一致，详见 [2024-cs-academic 来源页](sources/2024-cs-academic.md)「矛盾与待核对事项」。
  - 学位论文答辩细则全文表述为「学位论文答辩」，未写明校学位[2024]10 号所称「实践成果答辩」是否参照该细则执行，详见 [thesis-defense-rules 来源页](sources/thesis-defense-rules.md)「矛盾与待核对事项」。
