# P2 — CET-4 诊断驱动的自适应学习系统

Status: **Proposal / stacked on P1**  
Target executor: **ChatGPT Work / Sites**  
Repository: `oy-Moscato/oy-english-lab`  
Base: Draft PR #2 / `proposal/p1-cn-native-learning`  
Deployment permission: **Preview only — do not deploy production**

---

## 0. 为什么现在要做这一轮

P1 已经解决了 Oy English Lab 的核心学习交互问题：

- 中文母语者优先的 80% 中文脚手架；
- 英语学习目标保持突出；
- Recognition / Production 双向复习；
- 场景化 Speaking；
- D1 跨设备持久化；
- 真实学习数据，而不是假进度。

P2 不应该继续堆更多卡片、更多统计或更多“看起来像学习”的页面。

现在有一条新的真实诊断信息可以进入系统：一次 CET-4 成绩快照。

当前可用基线（仅保留分数，不记录姓名、学校、准考证号等个人识别信息）：

- 总分：398
- 听力：163 / 248.5，约 65.6%
- 阅读：96 / 248.5，约 38.6%
- 写作和翻译：139 / 213，约 65.3%

这说明当前最值得优先验证和补强的不是“整体英语很差”，而是：

> **阅读能力明显落后于听力与写译，OEL 应从平均分配学习时间，升级为“诊断 → 证据采集 → 自适应分配”的系统。**

注意：一次考试成绩只能作为先验（prior），不能当作永久真相。P2 的目标是让系统用后续真实练习数据不断修正这个判断。

---

# 1. P2 一句话目标

把 Oy English Lab 从“有多个学习模块的英语工具”，升级成：

> **会根据真实考试基线和持续学习证据，动态决定今天最值得练什么的个人英语学习系统。**

第一阶段以“阅读优先”为默认策略，但必须允许后续证据推翻这个默认。

---

# 2. 产品原则

## 原则 A — 考试成绩是诊断输入，不是学习目标本身

OEL 不应变成纯 CET-4 刷题网站。

CET-4 成绩的作用是：

1. 给不同能力域一个初始优先级；
2. 发现明显短板；
3. 为后续学习数据提供校准点。

实际学习仍然围绕长期可迁移的英语能力：理解、词块、句法解析、信息定位、输出与表达。

## 原则 B — 阅读弱，不等于只背更多单词

P2 必须把“阅读失败”拆成更细的原因，而不是统一归因于词汇量。

推荐阅读技能标签：

- `lexical_access`：词汇 / 词块能否快速提取意义；
- `syntax_chunking`：长句切分、主干识别、从句关系；
- `reference_resolution`：代词、指代、同义替换；
- `discourse_logic`：转折、因果、让步、举例、段落关系；
- `evidence_location`：题目要求的信息定位；
- `inference`：根据文本做有限推断；
- `reading_speed`：在有限时间内保持理解。

一次做错题，系统应尽量回答：

> “为什么错？”

而不仅仅是：

> “错了几题？”

## 原则 C — 只展示可追溯的真实指标

继续遵守 P1 的 Real Progress 原则。

允许展示：

- 最近 7 / 30 天阅读正确率；
- 某技能标签下的真实样本数与正确率；
- 阅读题平均 / 中位耗时；
- 使用提示次数；
- 复习后再次答对率；
- 最近一次模拟测试分数。

不要在没有校准模型的情况下展示：

- “你的英语水平 72%”；
- “预计下次 CET-4 437 分”；
- AI 随机生成的掌握度百分比；
- 没有样本支持的能力雷达图。

如果未来要做分数预测，必须单独设计校准机制，并明确标注为估计值。

## 原则 D — 80% 中文脚手架继续成立

阅读训练页面可以大部分是中文操作说明，但真正的阅读文本必须保持英语。

典型角色分工：

- 中文：任务说明、错误诊断、句法解释、策略提示；
- 英文：原文、题干中的必要英语、学习目标词块；
- 中文翻译：首次作答前默认隐藏，避免把阅读训练变成翻译阅读。

---

# 3. 新的学习闭环：Reading Micro-loop

P2 最重要的新功能不是“阅读题库”，而是一个短、可重复、会产出诊断证据的阅读闭环。

建议每次 8–15 分钟。

## 步骤 1 — 首次限时阅读

显示一小段英语材料。

默认：

- 不显示全文中文翻译；
- 不自动高亮生词释义；
- 记录开始 / 结束时间；
- 允许 learner 主动请求提示，但记录 hint usage。

目标：先测真实阅读，而不是测“在帮助下能不能读懂”。

## 步骤 2 — 主旨判断

只问一个很短的问题：

- 这段主要在说什么？
- 作者最主要的观点是什么？

用于检测整体语义是否建立，而不是只做局部找词。

## 步骤 3 — 证据定位

加入 1–3 个问题，让 learner 指向支撑答案的原句 / 句子区域。

这一步非常重要，因为它把“猜对”与“真的理解并找到证据”区分开。

## 步骤 4 — 困难句拆解

从文本中选 0–1 个真正影响理解的句子。

中文解释按以下顺序：

1. 先找主干；
2. 标从句 / 修饰块；
3. 解释逻辑连接；
4. 最后给自然中文意思。

不要一上来只给整句翻译。

## 步骤 5 — 错因归类

系统提供少量可选原因：

- 不认识关键词 / 词块；
- 认识词但句子没读懂；
- 找错了信息位置；
- 没看出转折 / 因果关系；
- 推断过头；
- 时间不够；
- 其他。

系统可基于题目和行为给一个建议标签，但 learner 能修改。

## 步骤 6 — 抽取到现有词库

把真正影响理解的 1–2 个词 / chunk 加入 P1 词库，而不是把整篇文章生词全部塞进复习系统。

这样 P2 阅读训练与 P1 Recognition / Production 复习形成闭环。

## 步骤 7 — 二次快速阅读

解释完成后重新读一遍原文。

记录：

- 第二次是否更快；
- 是否能重新回答关键问题；
- 是否还需要中文帮助。

这提供比“看完答案”更有价值的学习证据。

---

# 4. CET-4 只是一个入口：支持目标模式

建议增加 `learning_goal` / `exam_profile` 概念，但不要让整个数据库被 CET-4 绑死。

初始支持：

- `general_english`
- `cet4`

未来可扩展：

- CET-6
- TOEFL
- IELTS
- 自定义目标

同一个 learner 可以长期保留 general English 能力数据，同时临时切换考试目标。

---

# 5. 成绩快照模型

新增 `exam_snapshots`。

建议字段：

- `id`
- `userKey`
- `examType`：`cet4 | cet6 | toefl | ielts | custom`
- `examDate`（可为空）
- `totalScore`
- `listeningScore`
- `readingScore`
- `writingTranslationScore`
- `sourceType`：`manual | verified_import`
- `createdAt`

对于 CET-4，可在代码中定义 section max，不需要每行重复存最大分。

重要约束：

- 不保存姓名、学校、准考证号、身份证件信息；
- 上传成绩截图不是 P2 必需项；
- 首版允许 learner 手工录入成绩即可。

Dashboard 可以显示：

`最近一次诊断：阅读明显低于其他分项，当前优先补阅读。`

但不要把一次快照写成不可改变的人格标签。

---

# 6. 自适应优先级：先用可解释规则，不上黑盒 AI

P2 不需要机器学习推荐模型。

先用一个透明、可测试的规则系统。

## 6.1 初始先验

根据最近一次考试快照计算各 section 的标准化表现：

`sectionRate = sectionScore / sectionMax`

当前基线约为：

- Listening ≈ 0.656
- Reading ≈ 0.386
- Writing/Translation ≈ 0.653

因此新用户第一阶段应明显提高 Reading 权重。

建议初始学习资源分配，不作为永久硬编码：

- 阅读能力：55–60%
- 词汇 / 输出复习：20–25%
- 听力保持：10–15%
- 写译保持：10–15%

注意：这是启动先验，不是固定课程表。

## 6.2 后续用真实证据修正

随着练习积累，scheduler 使用：

- 最近正确率；
- 题目耗时；
- 提示使用；
- 连续失败；
- 最近是否已经高强度练过该技能；
- spaced review due；
- exam snapshot prior。

推荐优先级概念：

`priority = baselineNeed + recentErrorNeed + dueNeed - saturationPenalty`

不要求前端展示这个公式，也不要求实现一个伪精确分数。

关键是规则必须：

- deterministic；
- 可测试；
- 可解释；
- 不依赖 LLM 才能运行。

---

# 7. 阅读题型支持

P2 首版不需要完整复刻 CET-4 全套考试。

建议按两层处理。

## Layer A — 通用阅读能力

- micro reading
- 主旨
- 证据定位
- 句法解析
- discourse / inference

这是长期能力层。

## Layer B — CET-4 题型映射

逐步支持标签：

- `word_bank`
- `matching`
- `careful_reading`

题型只是表层形式；底层仍映射到前面的阅读技能标签。

避免把 OEL 变成“只会记某种题型技巧”的系统。

---

# 8. Dashboard 改造：从统计页变成学习调度页

P1 Dashboard 已经回答“今天还差哪一步”。

P2 继续升级为：

1. **当前最值得补什么？**
2. **系统凭什么这么判断？**
3. **今天做哪个最小动作？**

推荐卡片：

### 当前重点

`阅读优先`

解释：

`最近一次 CET-4 阅读分项明显低于听力和写译。接下来先用短阅读训练验证：主要瓶颈是词汇、句法、信息定位还是速度。`

### 今日最小闭环

1. 1 个 Reading Micro-loop
2. 到期的理解复习
3. 到期的输出复习
4. 1 次开口或学习笔记

### 最近证据

只展示真实数据，例如：

- 最近 10 题：7 / 10
- 长句解析：样本 4，答对 2
- 信息定位：样本 6，答对 5
- 最近阅读中位耗时：xx 秒 / 题

样本太少时明确写：

`数据还不够，继续练几次后再判断。`

---

# 9. 数据模型建议

P2 优先复用现有 P1 表，不破坏已有复习数据。

推荐新增：

## `exam_snapshots`

保存考试诊断快照。

## `reading_passages`

如果内容需要入库：

- `id`
- `sourceType`
- `title`
- `bodyEn`
- `difficultyTag`
- `taskType`
- `createdAt`

注意版权：不要把受版权保护的大规模真题 / 文章直接提交进仓库。首版使用原创、授权、公共领域或 learner 自己输入的材料。

## `reading_questions`

- `id`
- `passageId`
- `questionType`
- `prompt`
- `answerKey`
- `skillTagsJson`
- `explanationZh`

## `reading_attempts`

- `id`
- `userKey`
- `questionId`
- `isCorrect`
- `elapsedMs`
- `hintCount`
- `selfErrorTag`
- `systemSuggestedTag`
- `createdAt`

如果不想在 P2 首版过度建模，可以先将 attempt 事件设计为最小可扩展结构。

---

# 10. API 建议

新增或扩展：

- `/api/exam-snapshots`
  - GET latest/history
  - POST manual snapshot

- `/api/reading/session`
  - 获取今天推荐的一次 micro-loop

- `/api/reading/attempt`
  - 提交答案、耗时、hint usage、错因标签

- `/api/dashboard`
  - 返回当前 focus domain
  - 返回 focus reason
  - 返回真实 skill evidence summary

所有 write routes 继续：

- server-derived `userKey`；
- client 不得选择任意 user；
- 校验字段长度与合法枚举；
- 不信任客户端传来的“正确答案判定”。

---

# 11. P2 实施顺序

## P2.0 — Diagnostic snapshot

先实现：

- exam snapshot data model；
- 手工录入；
- dashboard 基于 snapshot 给出“阅读优先”解释。

这一步很小，但让 OEL 第一次真正根据 learner 数据改变策略。

## P2.1 — Reading Micro-loop MVP

实现：

- 英文短文；
- 首次阅读计时；
- 主旨 + 证据题；
- 一次困难句解释；
- 错因标签；
- 真实 attempt persistence。

不要先做大型题库。

## P2.2 — Reading → Vocabulary feedback loop

允许从阅读错因中把 1–2 个关键词块送入现有词库。

必须复用 P1 Recognition / Production，而不是再造一套单独单词系统。

## P2.3 — Explainable adaptive scheduler

用 snapshot prior + recent evidence 调整今天的任务优先级。

## P2.4 — CET-4 calibration set

在积累足够通用阅读功能后，再加：

- word bank；
- matching；
- careful reading；
- 小型阶段测试。

不要反过来从真题页面开始建产品。

---

# 12. Acceptance criteria

## Diagnostic

- [ ] learner 可手工保存 CET-4 分项成绩；
- [ ] 不保存姓名、学校、准考证号等识别信息；
- [ ] dashboard 能根据最近 snapshot 显示可解释的优先学习方向；
- [ ] 一次 snapshot 仅作为 prior，后续学习数据可以改变 focus。

## Reading Micro-loop

- [ ] 首次作答前默认不显示全文中文翻译；
- [ ] 记录真实 elapsed time；
- [ ] 记录 hint usage；
- [ ] 至少包含主旨 + 证据定位；
- [ ] 错题能映射到一个或多个阅读 skill tags；
- [ ] learner 可修改错因归类；
- [ ] 可从阅读中抽取少量关键词块进入 P1 词库；
- [ ] 二次阅读 / 修正结果可被记录。

## Adaptive behavior

- [ ] scheduler 是 deterministic / testable；
- [ ] 当前 focus 必须有自然语言解释；
- [ ] 不展示无证据的 fluency / mastery / predicted score；
- [ ] 样本不足时明确显示“数据不足”；
- [ ] learner 可覆盖系统推荐，手动选择其他学习模块。

## Regression

- [ ] P1 80% 中文脚手架保持；
- [ ] Recognition / Production scheduling 不被破坏；
- [ ] Speaking / Notes 保留；
- [ ] D1 user scoping 继续 server-derived；
- [ ] 现有 learner data 不丢失；
- [ ] lint / typecheck / tests pass；
- [ ] Preview only；
- [ ] production deployment requires a later Gate。

---

# 13. 明确不做的事情

P2 首轮不要做：

- 大规模爬取 CET-4 真题；
- 未经授权把真题全文提交到仓库；
- LLM 自动生成一个“英语能力 0–100 分”；
- 没有校准数据的 CET 分数预测；
- 为了“自适应”引入复杂机器学习推荐模型；
- 完整听力平台重做；
- 把所有学习时间都改成考试刷题；
- 破坏 P1 已经稳定的词库和双向复习。

---

# 14. Work execution contract

1. 从 Draft PR #2 当前 head / `proposal/p1-cn-native-learning` 作为实现基线。
2. P2 首先实现 **diagnostic snapshot + Reading Micro-loop MVP**，不要扩大范围。
3. 继续遵守 P1.1 的 80% 中文脚手架设计。
4. Reading 页面中，英语原文是学习目标，中文是操作与解释脚手架。
5. 所有用户行为数据真实持久化到 D1；不要用前端假数据替代。
6. 自适应策略必须 deterministic、可解释、可测试。
7. 优先复用 P1 词库 / Recognition / Production，不建立第二套重复系统。
8. Preview 桌面与移动端，运行 lint / typecheck / tests。
9. 报告所有 deferred items 和数据模型变化。
10. 把真实 implementation diff 导回 GitHub 供下一轮 code-level Gate。
11. **Do not deploy production.**

---

## 最终产品判断

如果 P2 做对了，OEL 的变化不应该只是“多了一个阅读页面”。

真正的变化是：

> learner 每完成一次真实任务，系统就多获得一点关于“当前卡在哪里”的证据；下一次打开 OEL 时，系统会因此更聪明地决定先练什么。

当前 CET-4 快照给出的第一条先验很明确：**先验证并解决阅读瓶颈，同时维护已经相对更稳的听力与写译能力。**
