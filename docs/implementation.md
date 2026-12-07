# 技术实现说明

---

## 1. 运行方式

零构建、零依赖、零外部网络请求。

```bash
# 方式一：直接双击 index.html
# 方式二：本地服务器（推荐，避免个别浏览器对 file:// 的限制）
python -m http.server 8000 --bind 127.0.0.1
# 访问 http://127.0.0.1:8000/index.html
```

浏览器要求：支持 CSS 自定义属性、Grid、`IntersectionObserver`、`color-mix()` 的现代版本（Chrome / Edge 111+、Safari 16.4+、Firefox 113+）。

---

## 2. 模块依赖关系

```
store.js        数据层与授权闸门（无依赖，唯一持久化出口）
  ↓
app.js          品牌符号、揭示动画、主题、Toast、无障碍播报
  ↓
nav.js          统一导航与页脚（依赖 EZ.esc / EZ.threadSVG）
  ↓
corpus.js       演示语料（无依赖）
reveal.js       显影引擎（依赖 EZ.esc / EZ.prefersReduced / EZCorpus）
echo.js         回声场（依赖 EZCorpus / EZ.esc）
  ↓
页面控制器     home.js / listen.js / reflection.js / journal.js
                terrain.js / discover.js / lab.js / settings.js
                landing.js / jury.js
```

全局命名空间：`EZ`（工具）、`EZStore`（数据）、`EZCorpus`（语料）、`EZReveal`（显影）、`EZEchoField`（回声场）、`EZNav`（导航）。

所有模块为 IIFE，不污染全局作用域，不使用打包器，不使用 `import`（保证 `file://` 直接打开可用）。

---

## 3. 数据层：EZStore

### 3.1 单一出口

`store.js` 是全站唯一允许触碰 `localStorage` 的文件。`qa/audit.js` 第 7 项强制校验：

```js
const ALLOWED_LS = ['store.js'];
// 其他任何 .js 出现 localStorage.setItem/removeItem → 自检失败
```

### 3.2 状态形状

```js
{
  version: 1,
  consent: { persist: false, terrain: false, anonymous: false },
  entries: [{ id, at, text, facts, feelings, hypotheses,
              perspectives, verdicts, edits, demo }],
  cards:   [{ id, at, entryId, title, line, keep, ask, demo }],
  folds:   [{ id, at, entryId, text }],
  theme: 'auto', reduceMotion: 'auto'
}
```

采用**白名单式** `normalize()`：只接受已知字段，未知字段丢弃；`consent.anonymous` 每次读取强制置 `false`，不信任任何持久化的匿名授权。

### 3.3 关键方法

| 方法 | 行为 |
|---|---|
| `init()` | 读取并归一化；若未授权 persist，清空并移除磁盘键 |
| `setConsent(patch)` | 关闭 persist 时**同时**清磁盘与内存副本，并连带关闭 terrain |
| `addEntry / updateEntry / removeEntry` | 记录增改删；删记录连带删其镜像卡 |
| `wipe()` | 全清 + 关闭全部授权 + 移除磁盘键 |
| `exportJSON()` | 导出含 consent / entries / cards / folds 的完整快照 |
| `subscribe(fn)` | 订阅变更，用于设置页统计联动 |

### 3.4 已修复缺陷

初版 `setConsent` 在关闭 persist 时只执行 `localStorage.removeItem(KEY)`，未清内存副本。后果：重新开启授权时，`commit()` 会把内存中的旧数据写回磁盘，与界面承诺的「关闭即刻删除，不留副本」不符。

修复：

```js
if (wasPersist && !state.consent.persist) {
  state.entries = [];
  state.cards = [];
  state.folds = [];
}
if (!state.consent.persist) {
  state.consent.terrain = false;
  localStorage.removeItem(KEY);
}
```

回归验证：写入 2 条 → 关闭 persist → 内存 0 条、磁盘键不存在、terrain 自动关闭 → 重新开启 persist → 内存仍 0 条、磁盘无旧文本。

### 3.5 存储失败降级

`commit()` 在 `setItem` 抛错（隐私模式、配额超限）时不崩溃，改为广播 `ez:persist-failed` 事件，状态保留在内存，界面继续可用。

---

## 4. 显影引擎：EZReveal

### 4.1 结构

```js
new EZReveal(rootEl, {
  demo: true,
  onComplete(data) {},   // 七阶段走完
  onSave(data) {},       // 点「保存到长卷」
  onSkip() {}            // 点「先不保存」
})
reveal.load(text)        // 装载一句话，重置到阶段 01
```

阶段渲染由 `render_quote` / `render_words` / `render_layers` / `render_pattern` / `render_view` / `render_tune` / `render_card` 七个方法分派，状态机通过 `root.dataset.stage` 暴露给 CSS。

### 4.2 阶段门禁

```js
if (i <= self.stage || i === self.stage + 1) self.go(i);
```

只允许回退到已到达阶段或前进一格。防止用户跳过阶段 06「校准」直接取得阶段 07 的镜像卡——那样会得到一个未经确认的结论。

### 4.3 语料匹配

`EZCorpus.match(text)` 按关键词命中长度加权打分，命中 `short` 短语额外 +8，情绪词 +1。无命中时回落到第一条（失败主题，最高频）。

这是**演示实现**，非真实语义理解。界面持续标注「演示模式」，落地页与实验室页均说明「AI 分析由人工撰写并审核的示例语料驱动，不调用外部模型」。

---

## 5. 回声场：EZEchoField

### 5.1 确定性布局

不使用力学导向图（会抖动、不稳定、信息位置每次不同）。改为三列固定分栏：

```js
var cols = { quote: 0, word: 1, event: 1, feel: 1, pending: 2 };
var colX = [pad + 12, w * 0.46, w - pad - 10];
```

同列节点在纵向均分。同一句话每次打开，节点位置完全一致——信息可被记住。

### 5.2 连线

贝塞尔曲线，控制点在两节点水平中点：

```js
'M' + a.x + ' ' + a.y + ' C ' + mx + ' ' + a.y + ', ' + mx + ' ' + b.y + ', ' + b.x + ' ' + b.y
```

推测连线加 `.echo__link--pending`（虚线）。

### 5.3 确认语义

```js
n.confirmed   // 用户是否确认过
n.origin      // 'user' | 'ai' | 'user-edited'
```

- `origin === 'user'`：用户自己的话，不可改写、不可删除（图的地基）
- `origin === 'ai' && !confirmed`：虚线 + 「待你确认」
- `origin === 'ai' && confirmed`：实线 + 勾 + 「你已确认」
- 改写后：`origin = 'user-edited'`，`confirmed = true`

统计栏每次操作后重算「仍待你确认」数量。

### 5.4 无障碍

SVG `<g>` 元素无原生按钮语义，手动补齐：

```js
g.setAttribute('tabindex', '0');
g.setAttribute('role', 'button');
g.setAttribute('aria-pressed', sel);
g.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); }
});
```

命中区 `.echo__hit` 半径 22px，保证触控面积。

---

## 6. 认知地形：terrain.js

### 6.1 数据闸门

```js
var authorized = s.consent.persist && s.consent.terrain;
var entries = authorized ? s.entries : [];
isDemo = entries.length === 0;
```

必须**双重授权**（persist + terrain）才使用真实数据。否则 `isDemo = true`，由语料库生成演示结构，并在顶部状态条区分三种情形：

1. 未开启 persist → 「没有你的任何数据」
2. 已 persist 但未开启 terrain → 「未授权汇集成地形」
3. 已授权但无记录 → 「还没有记录」

「按时间」维度**拒绝使用演示语料**（演示语料没有真实时间轴），直接返回说明文字。

### 6.2 主题归类

`regionFor(text)` 按六块地形的关键词命中长度打分取最高。这是可解释的规则匹配，不是黑箱——对应实验室页第 02 步「关键词」。

### 6.3 可信度分层渲染

三组分别渲染，视觉语法与全站一致：

- 事实 → 实心绿灰点
- 你已确认 → 实心墨点（`agree` / `part` / `edit` 的改写文本）
- AI 推测 → **虚线环**（`no` 与 `unsure` 不进入推测列表，`no` 直接丢弃）

### 6.4 等高线

三层同心椭圆，层数由内容量决定 `Math.min(3, Math.max(1, Math.ceil(all.length / 3)))`。密度即信息量，不随机。

---

## 7. 评审演示：jury.js

### 7.1 幕次门禁

八幕（七幕 + 结语）线性推进，但允许回看已到达的幕：

```js
if (b.dataset.locked === 'true') { EZ.toast('请先完成当前这一幕。'); return; }
```

且第 3 幕之后必须有选定语句，否则强制退回第 2 幕：

```js
if (k >= 3 && !picked) { k = 2; EZ.toast('先选一句话，或者自己写一句。'); }
```

### 7.2 演示数据隔离

演示数据只在内存（`picked` / `verdict` / `userRewrite` / `foldText` 四个模块级变量），**从不调用 `EZStore.addEntry`**。结语回顾明确显示「写入设备 0 条 — 未授权不保存」。

实测：走完七幕后 `Object.keys(localStorage)` 返回空数组。

### 7.3 修正流程的传递

第五幕用户改写后，第六幕镜像卡由 `paintCard()` 重新生成，优先使用 `userRewrite`：

```js
var confirmedLine = userRewrite ? userRewrite
  : (verdict && verdict !== '不认同' && verdict !== '暂不确定'
      ? picked.hypotheses[0].t : null);
```

实测：改写为「不是我不行，是我那天太累了。」后，镜像卡包含该改写，**不包含** AI 原判断「你可能把「表现」当成了「我是谁」的证据」。

### 7.4 演示身份可见性

页面顶部常驻 `.jr-bar`，粘性定位，含虚线徽章「演示模式」与说明「示例内容由人工撰写并审核，**不是真实用户数据**，不调用外部模型」。任何一屏都不会丢失该标识。

---

## 8. 危机识别：listen.js

### 8.1 保守匹配

```js
var RISK = ['自杀','不想活','想死','活不下去','结束自己',
            '伤害自己','自残','割腕','跳楼','了结自己','没有活下去的意义'];
```

只匹配**明确**的自伤 / 自杀表述，不做情绪推断（例如不会因为出现「难过」「崩溃」就触发）。这是刻意保守的设计：误报会让用户觉得被监视，漏报的代价更高，因此选词偏向明确性。

### 8.2 触发行为

- **不阻断**表达（输入框仍可用，不锁死）
- 提示块滚入视口，`role="alert"`
- 逐条给出：联系身边的人 / 当地急救 / 心理援助热线 **12356** / 急救 **120**
- 明确声明「此间不能处理紧急情况，也不能替代专业帮助」
- 用户确认后不再重复弹出（`safetyAck`）

### 8.3 全站兜底

每个页面页脚常驻：「此间不提供医疗或心理诊断，不能替代专业心理治疗与危机干预。」

---

## 9. 语音输入

使用 `webkitSpeechRecognition` / `SpeechRecognition`，`lang = 'zh-CN'`，`continuous = true`，`interimResults = true`。

不可用时**不静默失败**：按钮 `disabled`，文案改为「语音输入（本浏览器不支持）」，`title` 说明原因。
权限拒绝或识别出错时 `stopVoice()` 复位并按错误类型给出提示（`not-allowed` → 麦克风权限）。

---

## 10. 无障碍实现

| 机制 | 位置 |
|---|---|
| 跳转链接 | 每页首个可聚焦元素 |
| `aria-live` 播报 | `EZ.announce()`，驱动 `#ez-live` |
| 焦点环 | 全站 `:focus-visible`，2px 强调色 + 3px 偏移 |
| 开关语义 | `role="switch"` + `aria-checked` |
| 分段语义 | `role="radiogroup"` + `aria-checked` |
| 选项卡语义 | `role="tab"` + `aria-selected` + 不可达 `tabindex="-1"` |
| SVG 节点 | `role="button"` + `tabindex="0"` + Enter/Space |
| 导航抽屉 | `aria-expanded` 同步 + Esc 关闭 + 焦点归还 |
| 减少动效 | `prefers-reduced-motion` 全量降级 + JS 侧 `EZ.prefersReduced()` |
| 表单错误 | `aria-invalid` + `aria-describedby` |

---

## 11. 性能

| 措施 | 说明 |
|---|---|
| 无外部请求 | 不加载字体、图标库、CDN 脚本，首屏仅本地 CSS/JS |
| 无固定混合图层 | 纸感改为 `body` 背景渐变，移除 `position:fixed` + `mix-blend-mode` |
| 滚动节流 | 落地页进度条用 `requestAnimationFrame` 合并 |
| 重绘节流 | 回声场 / 地形 resize 用 160ms 防抖 |
| 动画隔离 | 只用 `opacity` / `transform` / `stroke-dashoffset`，不触发布局 |
| IntersectionObserver | 揭示动画一次性观察，触发后 `unobserve` |
| 事件委托 | 列表类操作绑定容器而非逐项重绑 |

---

## 12. 已知限制

| 限制 | 说明 |
|---|---|
| AI 为演示语料 | 不调用外部模型；`corpus.js` 为人工撰写并审核的 5 条样例。界面全程标注 |
| 无账号体系 | 数据只在本设备浏览器。换设备 / 清缓存即丢失。这是隐私设计的代价，已在设置页写明 |
| 主题归类为规则匹配 | `regionFor()` 按关键词命中，非语义模型。极端表述可能归错主题，用户可在长卷中看到原文自行判断 |
| 语音依赖浏览器 | 不支持 `SpeechRecognition` 的浏览器降级为纯文本输入 |
| 无服务端 | 不做跨端同步、不做多人协作。第一版明确不做社交功能 |
| 截图验证受限 | 交付期间浏览器截图接口出现协议层超时（`BROWSER_CAPTURE_TIMEOUT`），视觉验证改为 DOM 几何测量 + 计算样式核对 + 对比度计算。详见测试报告 |
