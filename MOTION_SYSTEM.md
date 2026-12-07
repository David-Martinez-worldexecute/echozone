# MOTION_SYSTEM.md

<!-- echozone-status:phase5-session-create-core-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人原话读取与显式云保存授权的表达会话创建事务核心已验证，创建HTTP接口、真实数据库、内容写入和浏览器仍待完成；阶段6尚未启动。

动效和历史原生键盘证据原样保留；本轮事务核心不增加前端交互或动效验收。

本轮实测：表达会话创建核心 45/45；全部既有后端回归 1912/1912；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-create-core-20261207/SCOPE.md>)、[说明](<qa/phase5-session-create-core-20261207/README.md>)、[校验原件](<qa/phase5-session-create-core-20261207/verification.json>)、[独立复核](<qa/phase5-session-create-core-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-expressions-read-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人原话、表达会话及账户资料只读GET、显式认证和既有授权边界已验证，内容写入、注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

动效与原生键盘历史证据保持原样；本轮原话只读接口没有新增前端交互或动效验收。

本轮实测：原始表达HTTP/服务 40/40；原始表达仓储 35/35；全部既有后端回归 1837/1837；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-expressions-read-20261207/SCOPE.md>)、[说明](<qa/phase5-expressions-read-20261207/README.md>)、[校验原件](<qa/phase5-expressions-read-20261207/verification.json>)、[独立复核](<qa/phase5-expressions-read-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-sessions-read-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人表达会话与账户资料GET、显式会话认证及既有授权边界已验证，内容写入、注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

动效与原生键盘历史证据保持原样；本轮只读后端元数据，不引入前端交互或新的动效验收结论。

本轮实测：表达会话HTTP/服务 43/43；表达会话仓储 38/38；全部既有后端回归 1756/1756；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-sessions-read-20261207/SCOPE.md>)、[说明](<qa/phase5-sessions-read-20261207/README.md>)、[校验原件](<qa/phase5-sessions-read-20261207/verification.json>)、[独立复核](<qa/phase5-sessions-read-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-users-self-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人账户资料GET、显式会话HTTP与既有授权边界已验证，注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

既有动效和键盘行为保持原样；历史原生键盘证据保持其历史属性，本轮仅新增后端读取证据。

本轮实测：本人资料HTTP/服务 62/62；用户仓储 47/47；全部既有后端回归 1647/1647；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-users-self-20261207/SCOPE.md>)、[说明](<qa/phase5-users-self-20261207/README.md>)、[校验原件](<qa/phase5-users-self-20261207/verification.json>)、[独立复核](<qa/phase5-users-self-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-login-http-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；显式账号ID/密码会话HTTP及共享准入已验证，注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

既有动效、键盘与前端源保持原字节；本轮没有界面动效改动，历史原生按键证据不冒充新测。

本轮实测：会话HTTP 47/47；登录服务 31/31；全部既有后端回归 1569/1569；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-login-http-20261207/SCOPE.md>)、[说明](<qa/phase5-session-login-http-20261207/README.md>)、[校验原件](<qa/phase5-session-login-http-20261207/verification.json>)、[独立复核](<qa/phase5-session-login-http-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-auth-admission-20261206 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；内部认证准入预算与固定429投影已验证，公开登录接线及真实数据库仍待完成；阶段6尚未启动。

现有动效与原生键盘源保持原字节；准入门无定时器或界面动效，历史按键证据日期保留。

本轮实测：准入组合 8/8；准入边界 84/84；全部既有后端回归 1477/1477；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-auth-admission-20261206/SCOPE.md>)、[说明](<qa/phase5-auth-admission-20261206/README.md>)、[校验原件](<qa/phase5-auth-admission-20261206/verification.json>)、[独立复核](<qa/phase5-auth-admission-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-issuance-core-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；密码校验后的内部会话签发核心已验证，登录HTTP与真实数据库仍待完成；阶段6尚未启动。

现有动效与原生键盘实现保持原字节；本轮没有新增动效或按键验收，保留历史证据日期。

本轮实测：签发核心 89/89；签发仓储 49/49；全部既有后端回归 1339/1339；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-issuance-core-20261206/SCOPE.md>)、[说明](<qa/phase5-session-issuance-core-20261206/README.md>)、[校验原件](<qa/phase5-session-issuance-core-20261206/verification.json>)、[独立复核](<qa/phase5-session-issuance-core-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-revocation-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；当前认证会话DELETE注销与受控数据库资源接线已验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

动效与原生键盘实现保持原样；本轮无新增动效或原生按键验收，历史证据保留原日期。

本轮实测：注销服务与HTTP 45/45；注销仓储 42/42；全部既有后端回归 1252/1252；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-revocation-20261206/SCOPE.md>)、[说明](<qa/phase5-session-revocation-20261206/README.md>)、[校验原件](<qa/phase5-session-revocation-20261206/verification.json>)、[独立复核](<qa/phase5-session-revocation-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-database-composition-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；显式本机QA配置、真实pg资源构造与Fastify组合生命周期已验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

动效与原生键盘实现保持原样，本轮无新增视觉、动效或原生按键验收；历史证据保留原日期。

本轮实测：配置与Fastify组合 70/70；资源生命周期 52/52；全部既有后端回归 1130/1130；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。默认真实驱动与合成查询边界分别标记。

本轮证据：[范围](<qa/phase5-database-composition-20261206/SCOPE.md>)、[说明](<qa/phase5-database-composition-20261206/README.md>)、[校验原件](<qa/phase5-database-composition-20261206/verification.json>)、[独立复核](<qa/phase5-database-composition-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-put-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；授权PUT已接入真实Fastify并通过显式合成数据边界验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

本轮未改动效或键盘源，不新增动效、截图或原生按键验收，历史证据保留原日期。

本轮实测：授权PUT HTTP 100/100；全部既有后端回归 1030/1030；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-put-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-put-20261206/README.md>)、[校验原件](<qa/phase5-consent-put-20261206/verification.json>)、[独立复核](<qa/phase5-consent-put-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-write-core-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；授权修改事务核心与追加SQL适配的有限验证已通过，PUT、真实数据库与完整后端仍待完成；阶段6尚未启动。

本轮未改动效或键盘源，不新增动效或原生按键验收，历史证据保留原日期。

本轮实测：事务核心 19/19；SQL事务适配合同 26/26；全部既有后端回归 985/985；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-write-core-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-write-core-20261206/README.md>)、[校验原件](<qa/phase5-consent-write-core-20261206/verification.json>)、[独立复核](<qa/phase5-consent-write-core-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-read-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；独立授权状态读取入口及本轮类型与回归测试已验证，真实数据库和完整后端仍待完成；阶段6尚未启动。

动效和原生键盘源保持原样；本轮没有新增动效或原生按键验收，继续保留此前带时间与来源的历史结果。

本轮实测：授权HTTP/服务 57/57；授权SQL读取合同 22/22；全部既有后端回归 906/906；各组失败/跳过/取消均为0。Node v24.23.0及TypeScript 6.0.3真实类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-read-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-read-20261206/README.md>)、[校验原件](<qa/phase5-consent-read-20261206/verification.json>)、[独立复核](<qa/phase5-consent-read-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-http-boundary-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；真实Fastify身份读取边界及本轮类型与回归测试已验证，数据库集成和完整后端仍待完成；阶段6尚未启动。

交互动效与键盘源保持原样；本轮没有新增动效或原生按键测试，旧视觉与键盘结果保留原证据日期。

本轮实测：HTTP 50/50；会话仓储合同 174/174；既有领域回归 682/682；各组失败/跳过/取消均为0。Node v24.23.0及TypeScript 6.0.3真实类型检查通过。

执行边界：复用已有隔离依赖；本轮无安装、数据库连接、真实SQL、Docker启动、镜像拉取、端口监听或真实用户数据。有限Node接口探针不等同操作系统级网络隔离。

本轮证据：[范围](<qa/phase5-http-boundary-20261206/SCOPE.md>)、[说明](<qa/phase5-http-boundary-20261206/README.md>)、[校验原件](<qa/phase5-http-boundary-20261206/verification.json>)、[独立复核](<qa/phase5-http-boundary-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-image-manifest-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；镜像清单离线守卫已验证，公开清单读取仍待完成，真实数据库及HTTP尚待实施；阶段6尚未启动。

动效与键盘实现保持原样；本轮没有新增动态效果或原生按键验收，暂停/跳过与减少动态要求继续保留。

本轮公开Registry读取未完成；首个实际失败及已取得的公开字节按原样保留，没有把离线合成清单当成真实镜像身份。

本轮实测：清单守卫318/318，失败/跳过/取消均为0；66份生产源及原4份测试不变。

执行边界：未启动Docker/容器、拉取镜像层、创建QA密码、连接数据库、执行SQL/迁移或实现HTTP；数据库执行就绪保持false。

本轮证据：[范围](<qa/phase5-image-manifest-20261206/SCOPE.md>)、[说明](<qa/phase5-image-manifest-20261206/README.md>)、[校验原件](<qa/phase5-image-manifest-20261206/verification.json>)、[独立复核](<qa/phase5-image-manifest-20261206/INDEPENDENT_REVIEW.md>)。后续具体动作沿用[操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-database-preflight-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离运行环境与真实类型检查已完成，本轮完成Compose只读配置预检；真实数据库和HTTP仍待执行，阶段6尚未启动。

本轮动效源不变，没有新增动画或键盘验收；减少动态、暂停/跳过及输入保存合同继续保留。

本轮实测：Compose v5.8.1版本与config原生退出0；独立目标检查195/195，失败/跳过/取消均为0；生产66份及原4份测试不变。

执行边界：全零合成镜像digest及无凭据夹具仅供配置解析，真实镜像仍未验证，数据库执行就绪为false。未启动Docker/容器、拉取镜像、创建真实密码、连接数据库、执行SQL/迁移或实现HTTP；M-01真实数据库闭环仍开放。

本轮证据：[范围](<qa/phase5-database-preflight-20261206/SCOPE.md>)、[说明](<qa/phase5-database-preflight-20261206/README.md>)、[原生与测试绑定](<qa/phase5-database-preflight-20261206/verification.json>)、[后续操作清单](<qa/phase5-database-preflight-20261206/operation-plan.json>)、[独立复核](<qa/phase5-database-preflight-20261206/INDEPENDENT_REVIEW.md>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-runtime-execution-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离Node、固定依赖、真实类型检查与Prisma只读校验已完成，真实数据库和HTTP接线仍待实施；阶段6尚未启动。

复核结论：本轮未改动动效源或运行新的动效验收；暂停、跳过、减少动态效果及输入保存要求保持既有合同，后端检查不计入动效通过项。

本轮运行环境：项目内Node v24.23.0；8项固定直接依赖已安装并核对锁版本，npm ls --all --json原生退出0。该检查未证明所有传递依赖节点逐项恒等。

本轮实测：TypeScript真实类型检查exit 0；领域回归682/682，BIGINT建议40/40，原模型32/32，各组无失败、跳过或取消。Prisma首次check因缺引擎触发TLS调用而exit 1，原件保留；独立引擎准备后单项只读校验exit 0，生产66份与原4份测试未变。

执行边界：Node接口探针只覆盖列出的JavaScript接口，成功复验观测到0次阻断，未验证操作系统网络隔离或全部DNS接口。未连接数据库、执行SQL/迁移、生成客户端、启动容器或实现HTTP；M-01尚未真实数据库闭环。

本轮证据：[范围](<qa/phase5-runtime-execution-20261206/SCOPE.md>)、[实现与结果](<qa/phase5-runtime-execution-20261206/README.md>)、[原始运行与绑定](<qa/phase5-runtime-execution-20261206/verification.json>)、[初轮审查](<qa/phase5-runtime-execution-20261206/REVIEW_ROUND1.json>)、[独立复核](<qa/phase5-runtime-execution-20261206/INDEPENDENT_REVIEW.md>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-runtime-plan-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离运行环境与数据库方案已完成离线核验，安装与真实数据库、HTTP接线仍待执行；阶段6尚未启动。

本轮审阅无动效改动。阶段切换、减少动态偏好与已有动画合同保留；运行环境方案检查不计入动效验收或新浏览器证据。

本轮实测：方案限定检查 18/18；integer-boundary 340/340；auth-regression 225/225；foundation-regression 117/117；derived-candidate 40/40；old-model-regression 32/32。五组均无失败、跳过或取消；66份生产源未变，回归运行时为 v25.1.0，隔离推荐Node尚未运行。

执行边界：依赖安装、真实类型编译、Prisma/SQL/Compose、数据库连接、HTTP和新前端响应式验收均未执行。原有阶段4浏览器和键盘记录只保留历史身份。

本轮证据：[范围](<qa/PHASE5_RUNTIME_PLAN_SCOPE.md>)、[环境方案](<qa/phase5-runtime-plan-20261206/README.md>)、[运行与快照](<qa/phase5-runtime-plan-20261206/runs/1796524661729-15420/verification.json>)、[独立审查](<qa/phase5-runtime-plan-20261206/INDEPENDENT_REVIEW.md>)。下方旧文保留为历史，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-integer-boundary-20261206 -->
## 当前阶段5整数衔接 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；整数转换及BIGINT建议候选已通过有限离线验证，真实数据库与HTTP仍待建设；阶段6尚未启动。

### 本轮动效复核

本轮没有修改CSS、SVG或JavaScript动效，暂停、跳过和减少动态效果仍以既有阶段证据为准。整数转换是同步纯函数，不引入计时器、动画或页面阻塞流程。

本轮原生运行按独立组计数：integer-boundary 340/340；auth-regression 225/225；foundation-regression 117/117；derived-candidate 40/40；old-model-regression 32/32。各组均exit 0且无跳过。新候选结构断言282项；66份当前生产源绑定前后摘要，原65份及三份旧后台测试保持不变。

本轮没有安装依赖、运行Prisma CLI、执行SQL、连接或迁移数据库、完成tsc编译、部署HTTP或接入真实AI。Node原生去类型执行不代替TypeScript编译。M-01仅增加文本兼容的建议方案，数据库验收保持开放。

[实施范围](<qa/PHASE5_INTEGER_BOUNDARY_SCOPE.md>)、[原始运行与快照](<qa/phase5-integer-boundary-20261206/runs/1796523289454-14508/verification.json>)、[独立审查](<qa/phase5-integer-boundary-20261206/INDEPENDENT_REVIEW.md>)、[转换说明](<qa/phase5-integer-boundary-20261206/README.md>)、[建议候选](<qa/phase5-integer-boundary-20261206/staging/README.md>)。下方旧段保留为历史；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-auth-session-boundary-20261206 -->
## 当前阶段5认证会话边界 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；认证会话边界函数已通过离线运行验证，HTTP与数据库执行仍待建设；阶段6尚未启动。

### 本轮动效复核

本轮新增后台函数无页面接线，不改变CSS/SVG、暂停/跳过或减少动态效果机制。既有动效和原生键盘结论保留为历史结果，本轮没有将旧结果当成重测。

本轮原生运行：认证专项225/225，既有后台回归117/117，候选模型回归32/32；各组独立计数，均exit 0且无跳过。65份本轮生产源和测试绑定运行前后摘要，原62份生产源及旧两份后端测试不变。

本轮没有安装依赖、运行Prisma CLI、连接/迁移数据库、完成tsc编译、部署产品HTTP认证或开启云保存/真实AI。Node原生去除TS类型后的运行与语法检查不代替TypeScript编译。浏览器桥接仍按上轮连接记录阅读，本轮没有新增页面或视觉验收。

[实施范围](<qa/PHASE5_AUTH_SESSION_SCOPE.md>)、[运行与原件](<qa/phase5-auth-session-20261206/runs/1796521506838-3312/verification.json>)、[独立审查](<qa/phase5-auth-session-20261206/INDEPENDENT_REVIEW.md>)、[说明与接线边界](<qa/phase5-auth-session-20261206/README.md>)。下方旧段保留为历史；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-data-model-candidate-20261206 -->
## 当前阶段5数据模型进度 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；11表数据模型候选已完成离线核验，HTTP与数据库执行仍待建设；阶段6尚未启动。

### 动效系统复核

本轮候选与检查均未接入页面运行路径，CSS/SVG及减少动态效果逻辑保持原样。动效、输入和键盘的历史测试仍按阶段4证据阅读，没有新增动效结果。

本轮离线检查实测32/32项通过，结构断言260项，保护62份生产文件。候选与检查器均绑定运行前后摘要。

本轮没有安装依赖、运行Prisma CLI、连接或迁移PostgreSQL、完成TypeScript编译、部署HTTP认证接口或接入真实AI。候选SQL尚未执行，文本检查不代表数据库隔离、并发撤回授权或级联删除已经验证。上一轮领域117项与阶段4界面/键盘结果按各自历史证据保留，本轮未重新运行这些测试。

[候选与接线说明](<qa/phase5-data-model-20261206/staging/README.md>)、[本轮离线原件](<qa/phase5-data-model-20261206/runs/1796520079603-15704/verification.json>)、[独立只读审查](<qa/phase5-data-model-20261206/INDEPENDENT_REVIEW.md>)。当前结论优先，下方旧段落保留为历史；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。


### 本轮恢复证据与保留差异

首轮29项中25通过、4失败的原始记录完整保留。修复数字后缀列名识别、限定decision枚举的检查位置，并让关系负例删除真正持有外键的字段；原29项期望保留，新增3项回归，本轮独立运行32/32通过，260条有限结构断言通过。见[修复与字节核验](<qa/phase5-data-model-20261206/recovery-audit.json>)。

候选版本列仍为INTEGER，其非负范围上界2147483647低于领域安全整数上界9007199254740991；五类版本列及关联的范围适配列为真实迁移前待办。独立只读审查结论为PASS_WITH_LIMITATIONS，保留中等缺口M-01。详情见[整数范围说明](<qa/phase5-data-model-20261206/staging/README.md>)。有限文本通过不代表范围兼容、Prisma验证、数据库隔离或删除集成已完成。

已按指示通过DSH Browser Control桥接Chrome，插件与标签页读取成功；仅确认连接，本轮没有新增产品视觉验收。见[连接回执](<qa/phase5-data-model-20261206/browser-connection.json>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-foundation-progress-20261206 -->
## 当前阶段5首批进度 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；首批领域基础已验证，HTTP与数据库尚待建设；阶段6尚未启动。

### 本轮动效影响复核

后台基础不改动Toast、SVG、减少动态效果或页面动效实现。前端源保持冻结，本轮未重新测量动效时序、截图或键盘；旧阶段4记录保留。

本轮新增8份后台生产/配置文件及独立测试，没有修改54份前端生产源；Node实际运行测试117/117通过。测试对象是权限前置条件、用途授权、UTF-16证据、确认投影和密码工具，不等同真实登录、API或数据库已验收。

尚待Fastify/Prisma依赖及锁定、PostgreSQL隔离实例、真实迁移、tsc类型检查、认证会话与HTTP接线、跨用户数据库测试及删除闭环。未安装依赖、未访问数据库、未启用云保存或产品监听。旧阶段4的浏览器与原生键盘证据仅作历史验证，不作为本轮新跑结果。

[本轮实际源码与测试原件](<qa/phase5-foundation-20261206/runs/1796500388341-18688/verification.json>)。当前结论优先，下方旧状态段按历史记录阅读；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase4-engineering-complete-20261206 -->
## 当前阶段4验收 · 2026-12-06（Asia/Shanghai）

状态：阶段4前端工程化与本阶段验收完成；阶段5尚未启动。

### 本轮动效系统复核

全局Toast和播报函数改由共用UI提供，沿用原延迟与渐隐逻辑。动效CSS、七阶段与回声场实现保持原摘要；现有动画语言、减弱动效和页面布局沿用。

本轮以真实浏览器表面/响应式100项、工程集成47项和原生12项覆盖回归，不据此声称已重新测量全部历史动效时间或补齐全站目视录屏。

[本轮源码与证据核验](<qa/phase4-engineering-20261206/verification-final.json>)、[原生原件核验](<qa/phase4-native-records/c3d89df2-1b68-4c3f-90d5-48f80c179e40/disk-verification.json>)及[独立只读审查](<qa/phase4-engineering-20261206/INDEPENDENT_REVIEW.md>)。

本节为当前结论，下方既有状态段按历史记录阅读。每阶段同步八文档的维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase3-native-complete-20261206 -->
## 当前阶段验收闭合 · 2026-12-06（Asia/Shanghai）

状态：阶段3实现与本阶段验收完成；阶段4尚未启动。

### 动效复核结论：实现无变化

本轮未改六类CSS/SVG动效、统一暂停/继续/跳过、后台冻结恢复和减少动态效果策略。此前28项代表检查、10项实际路由以及原生按钮/可见性记录继续属于[阶段2原有交付](<qa/phase2-motion/PHASE2_DELIVERY.md>)，本次未重跑，也没有新增帧率或移动功耗测量。

[独立原件核验](<qa/phase3-native-records/db6f431b-e936-4c94-ba32-fdfe49360a87/disk-verification.json>)仅补齐阶段导航、标签、节点和编辑框的12项原生键盘行为，不据此扩大动效性能或辅助技术的通过范围。

本轮只补齐阶段3原生输入证据；50份生产文件与冻结基线逐一一致。旧轮次的9项部分成功、422检查点、缺失事件与后续0项轮次原样保留，未拼接进入本轮12项。以下旧状态和人工接续步骤均按当时历史记录阅读，当前状态以本节为准。

后续仍逐阶段同步全部八份文档，并经[文档核验入口](<qa/check-project-docs.cjs>)检查。规则见[技术路线](<TECHNICAL_ROADMAP.md>)，统一状态见[阶段状态清单](<qa/project-stage-status.json>)。
<!-- /echozone-status -->

<!-- echozone-status:phase3-docsync-20261206 -->
## 当前动效基线 · 2026-12-06（Asia/Shanghai）

状态：阶段3实现完成；完整验收待补；阶段4尚未启动。

### 已接入的控制链

当前权威交付是[阶段2动效控制报告](<qa/phase2-motion/PHASE2_DELIVERY.md>)。[页面共用控制器](<assets/js/app.js>)连接暂停、继续、跳过、Escape、后台冻结恢复及减少动态效果；[动效样式](<src/design/motion.css>)提供六类效果与终态策略。EchoThread、ThoughtReveal、NodeGrowth、TerrainMotion、TimeFold、QuietTransition沿用CSS与SVG，未增加动画库。

暂停期间内容保持可读，输入、修订和保存继续工作。用户暂停跨隐藏保持；减少动态效果、跳过和动画接口缺失时直接呈现终态。阶段3继续复用这条控制链，显影与回声场的共享状态没有成为动画播放进度的附属数据。

### 已有证据与未验部分

阶段2报告分别保留28项生产CSS代表样本检查、10项真实页面入口检查、原生控制按钮观测和真实隐藏恢复摘要。动画名称或playState单独出现不作为暂停成功；报告还记录非零动画时钟冻结与恢复增长。各组有覆盖交叠，既不相加，也不由此次文档修改生成新的通过结论。

阶段3的[终版功能与布局回归](<qa/phase3-core/verification-final.json>)证明限定流程下交互仍工作；它没有重新运行完整阶段2动效专项。阶段3完整原生键盘仍待补，详见[独立键盘说明](<qa/phase3-core/KEYBOARD_ACCEPTANCE.md>)。真实移动设备帧率、性能录制、系统级减少动态效果切换和屏幕阅读器朗读继续保留为待验证。

本次复核后动效实现无变化。今后任何阶段涉及动画入口、面板重建或生命周期，均须更新本文件并复验输入/保存不受阻、暂停/恢复/跳过及终态可读性；统一流程见[阶段文档门槛](<TECHNICAL_ROADMAP.md>)。以下2026-12-04原文只作历史，尤其不再采用“一次性播放等同可暂停”的旧口径。
<!-- /echozone-status -->

> 当前交付（2026-12-05）：请以[阶段 2 动效控制交付报告](<qa/phase2-motion/PHASE2_DELIVERY.md>)及其中的原始回执为准。新增统一暂停／继续／跳过、后台冻结恢复和真实 Chrome 验收；下方保留 2026-12-04 历史原文，其中一次性播放等同可暂停、仅看样式属性的通过口径及隐私状态描述不代表当前结论。[历史原件](<qa/phase2-motion/MOTION_SYSTEM.before.md>)已单独备份。
## ECHOZONE / 此间 — 动效系统

| 项 | 值 |
|---|---|
| 阶段 | 计划书第四章「阶段 2 — 动效系统」 |
| 日期 | 2026-12-04 |
| 事实来源 | `src/design/motion.css` + 各页面 JS 的触发逻辑 |
| 验证方式 | Playwright 实测正向播放与 `reduced-motion` 降级两条路径 |

---

## 1. 六个动效的实现状态

计划书第四章要求实现六个动效。阶段 1 只建立了 CSS 定义，**阶段 2 完成了全部触发接线**并逐项实测。

| # | 名称 | 触发源 | 实现 | 实测 |
|---|---|---|---|---|
| 1 | **EchoThread** | `app.js` `observe()` 加 `.is-in` | `stroke-dasharray` → `dashoffset: 0`，四段路径延迟 180/360/540ms | `anim: threadGrow`，`dash: 0px` |
| 2 | **ThoughtReveal** | `reveal.js` 阶段切换 | 面板 `translateY(10px)` + 淡入 800ms | `anim: rvIn` |
| 3 | **NodeGrowth** | `echo.js` `draw()` | 节点 `scale(0.86)` → 1，依次延迟 55ms | `anim: nodeGrow`，9 节点延迟 0/55/110…440ms |
| 4 | **TerrainMotion** | `terrain.js` `armTerrainDraw()` | 等高线描出 1400ms，节点 640ms 后浮现 | `anim: terrainDraw`，`dashOffset: 0px` |
| 5 | **TimeFold** | `journal.js` / `jury.js` 渲染 | 左右两层从折痕向两侧展开 | `anim: foldLeft`，`opacity` 过渡中 |
| 6 | **QuietTransition** | `listen.js` / `reflection.js` 退出 | 留白区 1400ms 淡入 | `anim: quietIn` |

### 1.1 降级验证（同一套探测在 `reducedMotion: 'reduce'` 下重跑）

| 动效 | 正常 | reduced-motion |
|---|---|---|
| EchoThread | `threadGrow` | `none`，`dash: 0px`（直接完成态） |
| ThoughtReveal | `rvIn` | `none`，`opacity: 1` |
| NodeGrowth | `nodeGrow` | `none`，`opacity: 1` |
| TerrainMotion | `terrainDraw` | `none`，`opacity: 1` |
| TimeFold | `foldLeft` | `fold-in` 类根本不添加，`opacity: 1` |
| QuietTransition | `quietIn` | `none`，`opacity: 1` |

**6/6 全部正确降级。** 降级不是「动画变快」，而是「直接呈现终态」，避免减少动效用户看到闪烁。

---

## 2. 三个真实 bug（阶段 2 接线过程中暴露并修复）

这三个都不是新引入的问题，而是**原有代码里一直存在的缺陷，因为从未被验证过所以没被发现**。

### 2.1 TimeFold / TerrainMotion 未接线

`src/design/motion.css` 定义了 `.tr-map.is-drawn` 与 `.fold-in`，但没有任何 JS 添加这两个类。CSS 写了等于没写。

更早的问题是：`motion.css` 与 `typography.css`、`layout.css` **都没有被任何页面加载**。`assets/css/tokens.css` 只 `@import` 了 `tokens` 和 `themes` 两个。所以阶段 1 建立的五个设计文件里，有三个是「存在但未生效」。

修复：`tokens.css` 补齐五个 `@import`。这一步同时让 `typography` / `layout` 生效，但因加载顺序在 `base.css` 之前，它们的同名规则会被 `base.css` 覆盖——这一点已在文件头注明，两者只承担「新增能力」，不承担覆盖职责。

### 2.2 EchoThread 选择器永不匹配

```css
/* 原：要求 .is-in 与 .thread--grow 在同一个元素上 */
.thread--grow.is-in path { ... }
```

但 `app.js` 的 `observe()` 把 `.is-in` 加在**外层容器** `[data-thread-grow]` 的 `<span>` 上，而 `.thread--grow` 在**内层 `<svg>`** 上。两者永不同元素，选择器从来匹配不到。

症状：线迹的属性停在 `dashoffset: 220px`，也就是**完全不可见**。它是品牌的核心视觉符号，在 jury / landing / listen 三页都应该出现，但一直没画出来。

修复：改为后代选择器 `.is-in .thread--grow path`。修复后 jury 与 landing 立即播放（`anim: threadGrow`），listen 页的线迹在留白时刻显示后也正常播放。

### 2.3 NodeGrowth 的三个连环错误

接线时连续踩了三个坑，每个都会让动效失效：

| 错误 | 症状 | 原因 |
|---|---|---|
| `offsetParent` 判断 | `_drawn` 一开始就是 `true`，动画被吃掉 | `SVGElement` 没有 `offsetParent`（那是 `HTMLElement` 专有），读它得到 `undefined`，`!== null` 恒为真 |
| `style` 属性多一个引号 | 属性解析错乱 | 字符串拼接时 `class` 少了结束引号，`style` 被吞进 class 值里 |
| 修引号时误删 `data-t` | 节点类型样式全部失效 | 替换 `class` 闭合引号时把 `data-t="' + n.type + '"` 一并删掉了 |

第三条是**我引入的真实回归**：`data-t` 是节点类型（原话/事实/感受/推测）的样式依据，删掉后五个类型视觉区分全部丢失。已在回归测试 `dbg1.js` 中发现（`types: [null]`）并修复，恢复为 `["quote","event","word","feel","pending"]`。

修完的判定改为读渲染尺寸：

```js
var box = this.$svg.getBoundingClientRect();
if (box.width > 0 && box.height > 0) this._drawn = true;
```

隐藏状态下（echo tab 未激活）绘制不消耗动画，切过去时才播放。

---

## 3. 设计纪律的落实

| 计划书要求 | 落实方式 | 证据 |
|---|---|---|
| 优先使用 CSS 和 SVG | 未引入任何动画库，6 个动效全部 CSS keyframes + SVG 属性 | 依赖仍为 0 |
| 可暂停或可跳过 | ThoughtReveal 有「暂停」按钮（`reveal.js`）；其余动效均为一次性、不阻塞 | 暂停按钮实测可切换 `is-paused` |
| 不阻塞输入 | 所有动效只动 `opacity` / `transform` / `stroke-dashoffset` | 无 `width`/`height`/`margin` 动画 |
| 不阻塞数据保存 | 动效与 `EZStore` 无耦合 | 保存路径不含动画代码 |
| 支持减少动态效果 | 双路径：token 归零 + 选择器显式 `animation: none` | 6/6 降级实测通过 |
| 避免频繁触发布局重排 | 只用合成层属性；`will-change` 仅在 `[data-reveal]` 一处 | — |
| 不引入三维引擎 | TimeFold 用 `rotateY(4deg)` 极浅透视，不用 WebGL | —— |

### 3.1 为什么 TimeFold 不用真正的翻转

计划书要求「时间折页支持过去与现在的双栏对照」。如果用 3D 翻转，翻转过程中文字会被压缩、模糊，用户在动画期间读不到内容——这违反「不阻塞阅读」。

所以用的是**极浅透视（4deg）+ 位移**：两层从中间折痕向两侧各展开约 8px，视觉上像把纸摊开，但文字全程可读。这是一个刻意的克制。

---

## 4. 性能

| 措施 | 说明 |
|---|---|
| 视口触发 | TerrainMotion 用 `IntersectionObserver`（阈值 0.15），用户滚到才播放，且只播一次 |
| 路径长度实测 | 等高线用 `getTotalLength()` 取真实长度，不用估算值，保证任意尺寸下都从「未画」开始 |
| 重绘保护 | NodeGrowth 只在首绘时加 `is-new`，选中节点触发的高频重绘不重放 |
| 一次性动画 | 除两处语义明确的循环指示（加载、录音）外，无持续动画 |
| 容器级监听 | 无 `scroll` 事件监听；`[data-reveal]` 用 `IntersectionObserver` 且触发后 `unobserve` |

---

## 5. 测试结果

### 5.1 动效验证

`qa/` 下的探测脚本在 `no-preference` 与 `reduce` 两种媒体偏好下各跑一遍，六个动效的 `animationName`、`strokeDashoffset`、`opacity` 逐项核对，**12/12 全部符合预期**。

### 5.2 交互回归（确认动效接线未破坏原有功能）

| 用例 | 结果 |
|---|---|
| 显影七阶段推进 | `words → layers → pattern → view → tune → card`，正常 |
| 校准后保存 | `entries: 1`，`cards: 1` |
| 回声场确认联动 | 待确认数 `4 → 3` |
| 长卷时间折页保存 | `folds: 2`，历史原话 `pastIntact: true` |
| 控制台错误 | **0** |

### 5.3 静态自检

`node qa/audit.js` → 258 项全部通过。

### 5.4 对比度未回退

550 个含文字元素，0 个低于阈值，最低 3.94（首页 24px placeholder，属大字级）。**动效接线未影响任何颜色。**

### 5.5 截图

`qa/shots-phase2/` 20 张，`qa/shoot.js` 20/20 成功。

---

## 6. 修改文件清单（阶段 2）

| 文件 | 改动 |
|---|---|
| `assets/css/tokens.css` | 补齐 `motion` / `typography` / `layout` 三个 `@import` |
| `src/design/motion.css` | EchoThread 选择器改为后代选择器 |
| `assets/css/signage.css` | 同上（保留旧文件同步，避免二选一失效） |
| `assets/js/terrain.js` | 新增 `armTerrainDraw()`；等高线路径长度与节点延迟注入 |
| `assets/js/journal.js` | 折页容器加 `fold-in`（两处渲染路径） |
| `assets/js/jury.js` | 折页容器加 `fold-in` |
| `assets/js/echo.js` | NodeGrowth 接线；修复 `offsetParent`、引号、`data-t` 三处 bug |
| `DESIGN_SYSTEM.md` | 更新阶段 1 的「未接线」说明 |

**未修改**：`store.js`（数据层）、`reveal.js`（显影引擎核心）、所有 HTML 页面结构、所有 CSS 的颜色值。

---

## 7. 未完成与遗留

| 项 | 状态 | 说明 |
|---|---|---|
| `qa/probe.js` | 废弃 | 阶段 0 遗留的探测脚本，逻辑不完整，不在任何验证链路上。保留未删 |
| 动效的实际观感 | **未人眼确认** | 截图是静态的，无法验证动画过程。上面所有结论都是 `getComputedStyle` 的数值验证，不是观感判断。若要验观感需录屏 |
| 移动端动效性能 | 未测 | 只在 1440 视口跑了动效探测，未在 390 视口或真机测帧率 |
| sessionStorage 隐私缺陷 | **仍未修** | 审计 §7.1 的 P0 项。阶段 2 按要求只做动效，未触碰 `listen.js` 的存储路径 |

---

## 8. 下一阶段建议

按计划书第五章「阶段 3 — 核心交互开发」，建议优先处理三件审计中确认的缺口：

1. **七阶段切分与计划书不一致** — 计划书要「02 事实 / 03 感受 / 04 判断 / 05 观察 / 06 多视角」，当前是「02 关键词 / 03 分层（事实+感受合并）/ 04 模式 / 05 视角 / 06 校准」。这是实质差异，需确认是否调整。
2. **回声场缺两项** — 「节点隐藏」（当前只有删除）与「字符级来源定位」（当前只有整句回显）。
3. **镜像卡缺两项操作** — 编辑与收藏均未实现。

另外建议在阶段 3 开始前先修掉 sessionStorage 隐私缺陷，因为阶段 3 会改动 `listen.js`，届时一并改更省事。
