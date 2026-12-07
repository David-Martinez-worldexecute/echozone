# ECHOZONE / 此间 V2.0 — 设计规范

---

## 1. 艺术指导

**Swiss International Typographic Style × Humanist Editorial Design × Experimental Digital Interaction**

| 原则 | 具体落法 | 反例（明确不做） |
|---|---|---|
| 国际主义网格 | 12 列 + 固定最大宽 + 充足边距 | 居中单栏的模板化落地页 |
| 非对称排版 | 7:5 / 5:7 分栏、章节编号占首列 | 六卡片等分宫格 |
| 大字号字体 | Display 最大 7.5rem，衬线 | 卡片标题 24px 封顶 |
| 编辑式结构 | 章节编号 `01 /`、精细分割线、图注 | 图标 + 标题 + 描述的卡片 |
| 克制的几何 | 直角为主，圆角仅 1–2px | 大圆角、玻璃拟态、渐变按钮 |
| 大面积留白 | `--section-y` 最大 148px | 密集堆叠卖点 |
| 纸张质感 | 极轻径向高光，画在 body 背景 | 全屏 fixed 混合模式图层（性能） |
| 有意义的动效 | 文字显影、线条生长、节点连接 | 粒子、持续呼吸光、弹跳 |

---

## 2. 色彩系统

### 2.1 品牌色板（规范值）

| Token | 值 | 用途 |
|---|---|---|
| `--paper` | `#F5F3EE` | 主背景（理性空间） |
| `--ink` | `#222320` | 主要文字 |
| `--ink-2` | `#85847E` | 品牌次级灰（装饰、大字） |
| `--ink-3` | `#B3B1A9` | 最浅灰 |
| `--rule` | `#DFDDD6` | 分割线 |
| `--accent` | `#A65D50` | 强调色 |
| `--void` | `#191A1C` | 深色空间 |

### 2.2 语义映射

```css
--bg: var(--paper);
--fg: var(--ink);
--fg-muted: #6b6a64;        /* 正文级次级文字，AA 达标 */
--fg-muted-brand: var(--ink-2);  /* 品牌灰，仅用于装饰与大字 */
--fg-faint: #8d8c85;
--line: var(--rule);
--mark: var(--accent);
```

### 2.3 强调色的使用纪律

`--accent` 只用于：THE THREAD 线迹、章节编号、当前导航项下划线、推测类标签、镜像卡竖线、关键交互选中态。

**不用于**：正文、大面积背景填充、主按钮默认态（主按钮默认是 `--ink`，hover 才转强调色）。

### 2.4 深色空间调色

| Token | 值 | 实测对比度 |
|---|---|---|
| 背景 | `#191A1C` | — |
| 主文字 | `#EDEAE3` | **14.50:1** |
| 次级文字 | `#9C9A94` | **6.19:1** |
| 最浅 | `#8A8983` | **4.96:1** |
| 强调 | `#C4796A` | 提亮以适应暗底 |

### 2.5 可访问性修正记录

初版直接以 `--ink-2`（`#85847E`）作为正文级次级文字，实测对比度仅 **3.38:1**，低于 WCAG AA 要求的 4.5:1。

处置：保留 `#85847E` 作为品牌灰（`--fg-muted-brand`，用于装饰与大字号），正文级次级文字改用压深一档的 `#6B6A64`。

| 场景 | 修正前 | 修正后 |
|---|---|---|
| 浅色页 `.caption` | 3.38 | **4.89** |
| Archive 页 `.caption` | 3.44 | **4.98** |
| 深色页 `.caption` | 3.22 | **6.19** |

---

## 3. 字体系统

### 3.1 字体族

```css
--font-serif: "Source Han Serif SC", "Noto Serif SC", "Songti SC",
              "STSong", "SimSun", Georgia, serif;
--font-sans:  "Helvetica Neue", Inter, "PingFang SC", "Hiragino Sans GB",
              "Microsoft YaHei", "Noto Sans SC", Arial, sans-serif;
--font-mono:  "SFMono-Regular", "JetBrains Mono", Consolas, monospace;
```

全部为本地字体栈，**不加载外部字体**：Windows 落到 `Microsoft YaHei` / `SimSun`，macOS 落到 `PingFang SC` / `Songti SC`，移动端落到系统默认。首屏即可读，无 FOIT，无网络依赖。

### 3.2 层级

| 层级 | 字体 | 尺寸 | 行高 | 字距 | 用途 |
|---|---|---|---|---|---|
| Display | 衬线 | `clamp(3rem, 8.6vw, 7.5rem)` | 1.04 | -0.025em | 品牌大标题 |
| H1 | 衬线 | `clamp(2.1rem, 4.8vw, 3.9rem)` | 1.06 | -0.02em | 页面标题 |
| H2 | 衬线 | `clamp(1.55rem, 2.9vw, 2.3rem)` | 1.2 | -0.012em | 章节标题 |
| H3 | 无衬线 | `clamp(1.1rem, 1.5vw, 1.32rem)` | 1.4 | 0.005em | 模块标题 |
| Lead | 无衬线 | `clamp(1.0625rem, 1.5vw, 1.3rem)` | 1.72 | — | 导语 |
| Body | 无衬线 | `clamp(0.9688rem, 1.02vw, 1.0625rem)` | 1.88 | 0.006em | 正文 |
| Caption | 无衬线 | 0.8125rem | 1.62 | 0.01em | 说明 |
| Index | 等宽 | 0.6875rem | — | **0.14em** | 章节编号、数据标识 |

### 3.3 中文排版规则

- 正文字号不低于 15.5px，行高 1.88（中文需要比拉丁文更松）
- 阅读行长由 `--measure: 34em` 限制（约 30–36 中文字符）
- 标题使用 `text-wrap: balance`，正文使用 `text-wrap: pretty`
- 章节编号统一 `01 / SECTION` 格式，等宽字体 + 0.14em 字距，全大写
- 标题不使用伪斜体（初版首页曾用 `font-style: italic` 导致左对齐轴出现 15px 锯齿，已移除，改用颜色强调）

---

## 4. 栅格与布局

### 4.1 桌面端

```css
--shell-max: 1360px;
--shell-pad: clamp(20px, 4.4vw, 76px);
--col: 12;
--gutter: clamp(16px, 1.6vw, 24px);
```

跨列工具类：`.c-1` … `.c-12`、`.start-2` … `.start-9`。

常用非对称构图：

| 构图 | 用途 |
|---|---|
| 7 / 5 | 首页 Hero、实验室演示台、地形图 + 侧栏 |
| 5 / 7 | 哲思章节、归档叙述 + 折页预览 |
| 4 / 8 | 差异对比章节 |
| 章节头 `120px / 1fr / 26em` | 编号 + 标题 + 说明三段式 |

### 4.2 移动端

断点：`1080px`（导航折叠）、`960px`（Hero 单列）、`900px`（多数双栏转单栏）、`760px`（列表转单列）、`620px`（按钮全宽）。

移动端原则：

- 单列，视觉装饰缩小或隐藏（`.hide-sm`）
- 触控区最小 44px（`.btn` 的 `min-height`）
- 无横向溢出（实测 390px 下十页 `scrollWidth` 均 ≤ 视口）
- 导航改为抽屉，`aria-expanded` 同步，Esc 可关
- 表格转块级：`thead` 隐藏，单元格前置标签（差异对比表）

---

## 5. 动效系统

### 5.1 变量

```css
--ease: cubic-bezier(0.22, 0.61, 0.36, 1);
--ease-out: cubic-bezier(0.16, 1, 0.3, 1);
--t-fast: 180ms;   /* 状态反馈 */
--t-mid: 420ms;    /* 面板切换 */
--t-slow: 800ms;   /* 阶段入场 */
--t-reveal: 1100ms;/* 文字显影、线条生长 */
```

### 5.2 允许的动效

| 动效 | 实现 | 目的 |
|---|---|---|
| 文字显影 | `[data-reveal]` + IntersectionObserver 上移 14px 淡入 | 引导阅读节奏 |
| 线条生长 | `stroke-dasharray` → `dashoffset: 0` | THE THREAD 的隐喻：思路展开 |
| 节点连接 | 回声场节点延迟逐个出现 | 让用户看见结构生成顺序 |
| 阶段过渡 | 面板 `rvIn`（上移 10px + 淡入） | 标记处理推进 |
| 时间层叠 | 时间折页左右两栏并置 | 对照而非动画 |

### 5.3 明确禁止

- 无意义的持续动画（无呼吸光、无漂浮）
- 粒子系统
- 影响阅读的位移（正文不做视差）
- 过度的弹性 / 弹跳缓动（全站无 `cubic-bezier` 回弹）

### 5.4 尊重系统设置

```css
@media (prefers-reduced-motion: reduce) {
  :root { --t-fast: 1ms; --t-mid: 1ms; --t-slow: 1ms; --t-reveal: 1ms; }
  [data-reveal] { opacity: 1; transform: none; transition: none; }
  .thread--grow path { stroke-dashoffset: 0; animation: none !important; }
}
```

所有 JS 动画在启动前均检查 `EZ.prefersReduced()`：线迹直接置为完成态，不播放生长；滚动行为降级为 `auto`。

### 5.5 性能处置记录

初版纸感使用 `body::before { position: fixed; inset: 0; mix-blend-mode: soft-light }`。该图层强制整页合成，在长页面上明显拖慢绘制。

处置：改为直接绘制在 `body` 的 `background-image`（径向渐变），无 fixed 图层、无混合模式。验证 `document.body` 的 `background-image` 已生效且 `::before` 的 `position` 为 `static`。

---

## 6. 组件库

### 6.1 导航

`nav.js` 统一渲染，八个空间 + 品牌页（用分隔线明确区分于编号体系，避免破坏 01–08 的编号逻辑）。当前页用 `aria-current="page"` + 强调色下划线。

### 6.2 按钮

| 类 | 用途 |
|---|---|
| `.btn` | 默认描边 |
| `.btn--primary` | 主行动（`--ink` 填充，hover 转强调色） |
| `.btn--accent` | 罕见，仅破坏性确认 |
| `.btn--ghost` | 文字型 |
| `.btn--sm` / `.btn--lg` / `.btn--block` | 尺寸 |

最小高度 44px，`:focus-visible` 用 2px 强调色描边 + 3px 偏移，`:active` 下沉 1px，`:disabled` 降透明度并禁用指针。

### 6.3 可信度标签

五个标签对应用户必须能分辨的五种信息性质，是产品的核心视觉语言：

| 类 | 视觉 | 含义 |
|---|---|---|
| `.tag--quote` | 实线灰 | 用户原话 |
| `.tag--fact` | 实线绿灰 | 可核对的事实 |
| `.tag--feel` | 实线棕 | 表达的感受 |
| `.tag--guess` | **虚线**强调色 | AI 推测 |
| `.tag--confirm` | 实底 | 用户已确认 |

虚线是「未确认」的统一视觉语法，回声场节点、地形节点、实验室演示一致沿用。

### 6.4 反馈与状态

每页均具备：加载（`.loader` / `.spinner`）、空（`.state`）、错误（`.notice`）、成功（`.toast` + `EZ.announce`）。

### 6.5 无障碍

- 跳转链接 `.skip-link`（每页首个可聚焦元素）
- `aria-live` 播报区（`#ez-live`）由 `EZ.announce()` 驱动
- 回声场 / 地形 SVG 节点用 `role="button"` + `tabindex="0"` + Enter/Space 激活
- 显影阶段轨道用 `role="tab"` + `aria-selected`，非可达阶段 `tabindex="-1"`
- 开关用 `role="switch"` + `aria-checked`
- 分段控件用 `role="radiogroup"` + `aria-checked`
- 全站 `:focus-visible` 可见焦点环，暗色空间同样成立
