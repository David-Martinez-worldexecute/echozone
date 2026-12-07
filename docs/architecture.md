# ECHOZONE / 此间 V2.0 — 产品架构文档

> 版本 2.0 · 2026-12-04

---

## 0. Phase 0 产品审计结论

### 0.1 现有项目结构分析

执行审计时，工作目录 `C:\Users\lin\Desktop\此间` 的顶层内容为：

```
./.box-agent            （运行时内部目录）
./.box-agent-scratch    （运行时临时目录）
```

全目录递归搜索 `**/package.json` 返回 0 结果。

**结论：工作区不存在既有代码仓库、页面、组件、API、数据库或认证实现。**

因此任务书 PART 09 要求的前四步审计结果如下：

| 审计项 | 结论 |
|---|---|
| 现有代码仓库 | 不存在 |
| 现有页面与组件 | 不存在 |
| 现有 API / 数据库 / 认证 | 不存在 |
| 新旧功能映射表 | 无旧功能可映射，见 0.2 |
| 重构方案 | 不适用；本次为全新建设，无需评估框架替换或后端删除 |

这一结论直接满足了「不允许未经评估就更换框架或删除已有后端」与「不破坏原有可靠业务功能」两条红线：**没有任何既有实现被改动或删除。**

### 0.2 新旧功能映射表

| 旧功能 | 新功能 | 处置 |
|---|---|---|
| （无） | 01 HOME 首页 | 新建 |
| （无） | 02 LISTEN 倾听 | 新建 |
| （无） | 03 REFLECTION 自我镜像 | 新建 |
| （无） | 04 EXPLORE 自我探索 | 新建 |
| （无） | 05 JOURNAL 我的长卷 | 新建 |
| （无） | 06 DISCOVER 思想空间 | 新建 |
| （无） | 07 LAB 此间实验室 | 新建 |
| （无） | 08 SETTINGS 设置与隐私 | 新建 |
| （无） | 品牌落地页 | 新建 |
| （无） | 评审演示模式 | 新建 |

### 0.3 技术架构选型与理由

| 决策 | 选择 | 理由 |
|---|---|---|
| 运行形态 | 原生 HTML + CSS + JS（零构建、零依赖） | 无既有技术栈需要延续；评审场景要求「不依赖现场注册、不依赖现场配置 API Key」，静态站点双击即可运行，最大化可演示性与可审计性 |
| 框架 | 不使用框架 | 五个交互系统均为自绘 SVG 与 DOM 操作，框架带来的收益低于其引入的构建复杂度；且便于评委直接阅读源码核验 |
| 样式 | CSS 自定义属性（Design Tokens）+ 原生 Grid | 三大视觉空间通过切换 token 作用域实现，无需重复编写样式 |
| 数据层 | `localStorage`，经 `EZStore` 单一出口 | 不引入服务端，个人表达不出设备，从架构层面保证隐私承诺 |
| AI 层 | 人工撰写审核的演示语料（`corpus.js`） | 当前版本不接入外部模型；界面全程标注「演示模式」，不冒充真实 AI 输出，也不冒充真实用户数据 |
| 字体 | 系统字体栈 | 不加载外部字体，保证 Windows / macOS / 移动端首屏即可读，无 FOIT |

### 0.4 设计方向说明

见 `docs/design-system.md`。核心定位：
Swiss International Typographic Style（网格秩序、章节编号、精细分割线）
× Humanist Editorial Design（衬线大标题、适宜行长、纸张质感）
× Experimental Digital Interaction（分阶段显影、节点关系图、等高线地形）。

品牌标志性符号为 **THE THREAD / 一根线**：一条延伸、分叉、交汇并最终回到原点的红色细线，贯穿徽标、首页主视觉、落地页、留白时刻与页脚。它不画大脑，也不画机器人，表达的是「人在理解世界的过程中不断重新理解自己」。

---

## 1. 信息架构

### 1.1 八个一级空间

| 编号 | 空间 | 文件 | 视觉空间 | 任务 |
|---|---|---|---|---|
| 01 | HOME 首页 | `index.html` | Interface | 品牌 + 一句理念 + 主输入 + 一个主按钮 |
| 02 | LISTEN 倾听 | `listen.html` | Reflection | 自由 / 引导表达、语音输入、随时退出 |
| 03 | REFLECTION 自我镜像 | `reflection.html` | Reflection | 思想显影 + 回声场 + 留白时刻 |
| 04 | EXPLORE 自我探索 | `explore.html` | Archive | 认知地形，按主题 / 时间 / 可信度浏览 |
| 05 | JOURNAL 我的长卷 | `journal.html` | Archive | 时间轴、详情、原话回溯、时间折页、导出 |
| 06 | DISCOVER 思想空间 | `discover.html` | Archive | 五个方向专题 + 本周开放主题 |
| 07 | LAB 此间实验室 | `lab.html` | Interface | 六步流水线可视化 + 交互演示台 |
| 08 | SETTINGS 设置与隐私 | `settings.html` | Interface | 数据授权、导出、整份删除、能力边界 |

### 1.2 两个独立页面

| 页面 | 文件 | 说明 |
|---|---|---|
| 品牌落地页 | `landing.html` | 八章叙事，独立导航，不复用应用导航 |
| 评审演示 | `jury.html` | 七幕 + 结语，常驻「演示模式」标识 |

首页首屏严格只含：品牌、一句核心理念、主输入区、一个主行动按钮、少量快捷表达入口（折叠）。**首屏无功能卡片堆砌。**

---

## 2. 三大视觉空间

三者共享 `tokens.css` 的同一套基础 token 与 `components.css` 的同一套组件，仅通过 `body[data-space]` 切换语义色。

| 空间 | `data-space` | 背景 | 适用 |
|---|---|---|---|
| The Interface 理性 | `interface` | `#F5F3EE` | 首页、实验室、设置 |
| The Reflection 沉浸 | `reflection` | `#191A1C` | 倾听、自我镜像、评审演示 |
| The Archive 人文 | `archive` | `#F7F5F0` | 长卷、探索、思想空间 |

沉浸空间正文对比度实测 14.5:1，次级文字 6.19:1，暗色未牺牲可读性。

---

## 3. 五个原创交互系统

### 3.1 Thought Reveal / 思想显影 —— 主打创新

实现：`assets/js/reveal.js` + `assets/css/reveal.css`
复用位置：首页（内联预览）、自我镜像、评审演示第三幕、落地页第四章（阶段表同源）

七个阶段，每个阶段均可暂停、返回、修改：

| 阶段 | key | 内容 | 设计意图 |
|---|---|---|---|
| 01 | `quote` | 原话逐字呈现 | 所有理解的锚点，永不改写 |
| 02 | `words` | 关键词显现，可点击展开词性 | 让用户看见「判断」与「事实」混在一句里 |
| 03 | `layers` | 事实 / 感受分两栏 | 分开「发生的事」与「我的反应」 |
| 04 | `pattern` | AI 推测 + 依据 + 可展开的反例 | 有反例的推测才是镜子 |
| 05 | `view` | 三个不同位置的视角 | 不给建议，只给位置 |
| 06 | `tune` | 五档反馈 + 改写框 | 用户的判断进入记录，AI 的不进 |
| 07 | `card` | 镜像卡生成，可保存可不保存 | 结束而非延续 |

阶段轨道只允许跳到「已到达过的阶段」或「下一个阶段」，防止跳过校准直接取结论。

### 3.2 Echo Field / 回声场

实现：`assets/js/echo.js` + `assets/css/echo.css`

确定性三列放射布局（原话居左 → 关键词/情绪/事件居中 → 推测居右），不使用随机力导向，保证信息清晰。

节点类型：原话 / 关键词 / 情绪 / 事件 / **待确认的思考**。

| 操作 | 行为 |
|---|---|
| 点击节点 | 侧栏展开解释 |
| 查看来源 | 侧栏固定显示来源原话 |
| 修改解释 | 改写后 `origin` 置为 `user-edited` 并自动确认 |
| 删除节点 | 移除节点及其连线，可「复原本次结构」撤销 |
| 确认 / 撤回确认 | 虚线转实线并加勾；统计栏实时联动 |

**核心红线**：AI 节点在确认前恒为虚线 + 「待你确认」标签，统计栏持续显示「N 个仍待你确认」，不计入任何画像。

### 3.3 Cognitive Terrain / 认知地形

实现：`assets/js/terrain.js` + `assets/css/terrain.css`

六块地形对应任务书指定的六个主题：自我评价、人际关系、学习成长、未来选择、孤独与归属、自由与责任。等高线密度表达内容多寡。

三个浏览维度：按主题 / 按时间 / 按可信度。

**不虚构数据**：数据仅来自 `consent.persist && consent.terrain` 双重授权下的真实记录。未授权或无记录时，页面顶部状态条显式标注「演示样例」并说明原因，同时「按时间」维度拒绝使用演示语料（因为演示语料没有真实时间轴）。

### 3.4 Time Fold / 时间折页

实现：`assets/js/journal.js`（真实数据版）、`assets/js/jury.js`（演示版）

左层为历史原话（只读，永不改写），右层为现在的回应。多次回应累积显示在左层下方，形成时间叠层。

### 3.5 Quiet Moment / 留白时刻

实现：`assets/css/quiet.css`，接入 `listen.html` 与 `reflection.html`

独立视觉语言：近乎空白的版面、一条生长的线、一句「今天就到这里，也可以。」
不强制继续、不自动推荐、无连续天数、无完成度。只给两个等权选项：留下 / 让它过去。
未授权时明确告知「留下」只在本次会话有效，不伪装成已保存。

---

## 4. 数据模型与可信度分层

### 4.1 五层可信度

每条输出必须归属其中一层，对应 `tag--*` 视觉标注：

| 层 | 字段 | 是否进入长期记录 |
|---|---|---|
| 用户原话 | `entry.text` | 是（逐字，永不改写） |
| 明确的事实 | `entry.facts` | 是 |
| 表达的感受 | `entry.feelings` | 是 |
| AI 的可能解释 | `entry.hypotheses` | **否**，除非被确认 |
| 用户确认的内容 | `entry.verdicts` / `entry.edits` | 是 |

### 4.2 五档反馈

`agree` 认同 · `part` 部分认同 · `no` 不认同 · `edit` 需要修改 · `unsure` 暂不确定。

写入规则（`reveal.js` 与 `terrain.js` 共同遵守）：

- `agree` / `part` → 计入「你已确认」
- `edit` → 用户改写替换原推测，原推测不保留
- `no` → 丢弃，不追问、不换说法重提
- `unsure` → 保持待确认，不计入任何画像

---

## 5. 隐私与授权架构

### 5.1 单一数据出口

所有持久化操作必须经过 `assets/js/store.js` 的 `EZStore`。自检脚本 `qa/audit.js` 第 7 项强制校验：除 `store.js` 外，任何脚本直接调用 `localStorage.setItem/removeItem` 即判定失败。

### 5.2 三级授权

| 授权 | 默认 | 作用 |
|---|---|---|
| `consent.persist` | 关闭 | 长期保存记录到本设备浏览器 |
| `consent.terrain` | 关闭 | 允许已确认内容汇集成认知地形（依赖 persist） |
| `consent.anonymous` | 关闭且**不可开启** | 匿名化主题库，第一版不开放，代码层硬性拒绝 |

### 5.3 关闭即真删除

`setConsent({persist:false})` 的行为（已实测）：

1. 清空磁盘 `localStorage` 键
2. **同时清空内存副本**
3. 连带关闭 `consent.terrain`
4. 重新开启 persist 不会复活任何旧数据

> 开发过程中此处曾存在缺陷：仅清磁盘而保留内存副本，导致重新开启授权时旧数据被写回，与界面承诺的「不留副本」不符。已修复并回归验证。

`normalize()` 在每次读取时强制 `consent.anonymous = false`，不信任任何持久化的匿名授权。

### 5.4 危机优先

`listen.js` 维护一份保守的明确自伤 / 自杀表述列表（不做情绪推断，避免误判）。命中后：

- 不阻断用户表达
- 置顶现实支持渠道（心理援助热线 12356、急救 120，并提示其他地区查询当地号码）
- 明确声明「此间不能处理紧急情况，也不能替代专业帮助」

全站页脚常驻：「此间不提供医疗或心理诊断，不能替代专业心理治疗与危机干预。」

自检脚本第 9 项扫描诊断类措辞（`确诊`、`诊断为`、`治疗方案` 等），仅允许出现在否定性说明的上下文中。

---

## 6. 文件清单

```
index.html          01 首页
listen.html         02 倾听
reflection.html     03 自我镜像
explore.html        04 自我探索
journal.html        05 我的长卷
discover.html       06 思想空间
lab.html            07 此间实验室
settings.html       08 设置与隐私
landing.html        品牌落地页（八章叙事）
jury.html           评审演示（七幕）

assets/css/
  tokens.css        Design Tokens、三空间主题、动效变量
  base.css          重置、字体层级、12 列栅格、纸感
  components.css    导航、按钮、表单、编辑组件、可信度标签、反馈态
  signage.css       THE THREAD 品牌符号
  reveal.css        思想显影
  echo.css          回声场
  quiet.css         留白时刻
  home.css / listen.css / reflection.css / journal.css
  terrain.css / discover.css / lab.css / settings.css / landing.css / jury.css

assets/js/
  store.js          数据层与授权闸门（唯一持久化出口）
  corpus.js         演示语料（人工撰写审核，含免责声明）
  app.js            品牌符号注入、揭示动画、主题、Toast、无障碍播报
  nav.js            统一导航与页脚
  reveal.js         思想显影引擎（七阶段）
  echo.js           回声场引擎
  terrain.js        认知地形
  journal.js        长卷与时间折页
  listen.js         表达流程、语音输入、危机优先
  reflection.js     显影 → 回声场 → 留白时刻 串联
  discover.js       思想空间专题
  lab.js            实验室流水线与演示台
  settings.js       授权开关、导出、整份删除
  home.js / landing.js / jury.js

docs/
  architecture.md   本文件
  design-system.md  设计规范
  implementation.md 技术实现说明
  test-report.md    功能与测试报告

qa/
  audit.js          交付前静态自检（258 项）
```
