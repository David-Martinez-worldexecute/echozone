# DESIGN_SYSTEM.md

<!-- echozone-status:phase5-session-create-core-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人原话读取与显式云保存授权的表达会话创建事务核心已验证，创建HTTP接口、真实数据库、内容写入和浏览器仍待完成；阶段6尚未启动。

54份前端源及既有页面原字节保持；本轮只有表达会话创建领域核心，无新增视觉、截图、响应式或缩放验收。

本轮实测：表达会话创建核心 45/45；全部既有后端回归 1912/1912；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-create-core-20261207/SCOPE.md>)、[说明](<qa/phase5-session-create-core-20261207/README.md>)、[校验原件](<qa/phase5-session-create-core-20261207/verification.json>)、[独立复核](<qa/phase5-session-create-core-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-expressions-read-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人原话、表达会话及账户资料只读GET、显式认证和既有授权边界已验证，内容写入、注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

54份前端源保持原字节；本轮仅新增原始表达后端读取，没有页面、截图、响应式或缩放的新验收。

本轮实测：原始表达HTTP/服务 40/40；原始表达仓储 35/35；全部既有后端回归 1837/1837；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-expressions-read-20261207/SCOPE.md>)、[说明](<qa/phase5-expressions-read-20261207/README.md>)、[校验原件](<qa/phase5-expressions-read-20261207/verification.json>)、[独立复核](<qa/phase5-expressions-read-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-sessions-read-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人表达会话与账户资料GET、显式会话认证及既有授权边界已验证，内容写入、注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

54份前端源保持原字节；本轮仅新增后端表达会话读取，没有页面、截图、响应式或缩放的新验收。

本轮实测：表达会话HTTP/服务 43/43；表达会话仓储 38/38；全部既有后端回归 1756/1756；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-sessions-read-20261207/SCOPE.md>)、[说明](<qa/phase5-sessions-read-20261207/README.md>)、[校验原件](<qa/phase5-sessions-read-20261207/verification.json>)、[独立复核](<qa/phase5-sessions-read-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-users-self-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人账户资料GET、显式会话HTTP与既有授权边界已验证，注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

54份前端源保持原字节；本轮是后端本人账户读取，无页面、截图、响应式或缩放新增验收。

本轮实测：本人资料HTTP/服务 62/62；用户仓储 47/47；全部既有后端回归 1647/1647；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-users-self-20261207/SCOPE.md>)、[说明](<qa/phase5-users-self-20261207/README.md>)、[校验原件](<qa/phase5-users-self-20261207/verification.json>)、[独立复核](<qa/phase5-users-self-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-login-http-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；显式账号ID/密码会话HTTP及共享准入已验证，注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

54份前端源保持原字节；本轮仅后端HTTP接线，没有新增页面、截图、响应式或缩放验收。

本轮实测：会话HTTP 47/47；登录服务 31/31；全部既有后端回归 1569/1569；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-login-http-20261207/SCOPE.md>)、[说明](<qa/phase5-session-login-http-20261207/README.md>)、[校验原件](<qa/phase5-session-login-http-20261207/verification.json>)、[独立复核](<qa/phase5-session-login-http-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-auth-admission-20261206 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；内部认证准入预算与固定429投影已验证，公开登录接线及真实数据库仍待完成；阶段6尚未启动。

54份前端源保持原字节；本轮是认证成本控制，无视觉、响应式、截图或缩放新增验收。

本轮实测：准入组合 8/8；准入边界 84/84；全部既有后端回归 1477/1477；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-auth-admission-20261206/SCOPE.md>)、[说明](<qa/phase5-auth-admission-20261206/README.md>)、[校验原件](<qa/phase5-auth-admission-20261206/verification.json>)、[独立复核](<qa/phase5-auth-admission-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-issuance-core-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；密码校验后的内部会话签发核心已验证，登录HTTP与真实数据库仍待完成；阶段6尚未启动。

54份前端源保持原字节；本轮新增后端签发核心，无视觉、响应式、缩放或截图验收。

本轮实测：签发核心 89/89；签发仓储 49/49；全部既有后端回归 1339/1339；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-issuance-core-20261206/SCOPE.md>)、[说明](<qa/phase5-session-issuance-core-20261206/README.md>)、[校验原件](<qa/phase5-session-issuance-core-20261206/verification.json>)、[独立复核](<qa/phase5-session-issuance-core-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-revocation-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；当前认证会话DELETE注销与受控数据库资源接线已验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

54份前端源保持原样；本轮仅后端注销入口、服务和资源接线，无新增视觉、响应式、缩放或截图验收。

本轮实测：注销服务与HTTP 45/45；注销仓储 42/42；全部既有后端回归 1252/1252；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-revocation-20261206/SCOPE.md>)、[说明](<qa/phase5-session-revocation-20261206/README.md>)、[校验原件](<qa/phase5-session-revocation-20261206/verification.json>)、[独立复核](<qa/phase5-session-revocation-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-database-composition-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；显式本机QA配置、真实pg资源构造与Fastify组合生命周期已验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

54份前端源保持原样；本轮仅后端配置、资源及组合生命周期，不新增视觉、响应式、缩放或截图验收。

本轮实测：配置与Fastify组合 70/70；资源生命周期 52/52；全部既有后端回归 1130/1130；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。默认真实驱动与合成查询边界分别标记。

本轮证据：[范围](<qa/phase5-database-composition-20261206/SCOPE.md>)、[说明](<qa/phase5-database-composition-20261206/README.md>)、[校验原件](<qa/phase5-database-composition-20261206/verification.json>)、[独立复核](<qa/phase5-database-composition-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-put-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；授权PUT已接入真实Fastify并通过显式合成数据边界验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

54份前端源保持原样；本轮仅后端PUT接线与响应结构，无新增视觉、响应式、缩放或截图验收。

本轮实测：授权PUT HTTP 100/100；全部既有后端回归 1030/1030；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-put-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-put-20261206/README.md>)、[校验原件](<qa/phase5-consent-put-20261206/verification.json>)、[独立复核](<qa/phase5-consent-put-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-write-core-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；授权修改事务核心与追加SQL适配的有限验证已通过，PUT、真实数据库与完整后端仍待完成；阶段6尚未启动。

54份前端源保持原样；本轮仅后端事务核心，不新增视觉、尺寸、缩放或截图验收。

本轮实测：事务核心 19/19；SQL事务适配合同 26/26；全部既有后端回归 985/985；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-write-core-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-write-core-20261206/README.md>)、[校验原件](<qa/phase5-consent-write-core-20261206/verification.json>)、[独立复核](<qa/phase5-consent-write-core-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-read-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；独立授权状态读取入口及本轮类型与回归测试已验证，真实数据库和完整后端仍待完成；阶段6尚未启动。

54份前端源保持原样；本轮未改页面、配色和布局，没有新增截图、连续尺寸、浏览器缩放或响应式验收，既有视觉合同保留原日期。

本轮实测：授权HTTP/服务 57/57；授权SQL读取合同 22/22；全部既有后端回归 906/906；各组失败/跳过/取消均为0。Node v24.23.0及TypeScript 6.0.3真实类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-read-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-read-20261206/README.md>)、[校验原件](<qa/phase5-consent-read-20261206/verification.json>)、[独立复核](<qa/phase5-consent-read-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-http-boundary-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；真实Fastify身份读取边界及本轮类型与回归测试已验证，数据库集成和完整后端仍待完成；阶段6尚未启动。

54份前端源保持原样；本轮没有新增页面、截图、缩放或响应式验收，继续沿用既有视觉合同。

本轮实测：HTTP 50/50；会话仓储合同 174/174；既有领域回归 682/682；各组失败/跳过/取消均为0。Node v24.23.0及TypeScript 6.0.3真实类型检查通过。

执行边界：复用已有隔离依赖；本轮无安装、数据库连接、真实SQL、Docker启动、镜像拉取、端口监听或真实用户数据。有限Node接口探针不等同操作系统级网络隔离。

本轮证据：[范围](<qa/phase5-http-boundary-20261206/SCOPE.md>)、[说明](<qa/phase5-http-boundary-20261206/README.md>)、[校验原件](<qa/phase5-http-boundary-20261206/verification.json>)、[独立复核](<qa/phase5-http-boundary-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-image-manifest-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；镜像清单离线守卫已验证，公开清单读取仍待完成，真实数据库及HTTP尚待实施；阶段6尚未启动。

54份前端源保持原样；本轮没有新增截图、窗口缩放或响应式验收，沿用既有视觉合同。

本轮公开Registry读取未完成；首个实际失败及已取得的公开字节按原样保留，没有把离线合成清单当成真实镜像身份。

本轮实测：清单守卫318/318，失败/跳过/取消均为0；66份生产源及原4份测试不变。

执行边界：未启动Docker/容器、拉取镜像层、创建QA密码、连接数据库、执行SQL/迁移或实现HTTP；数据库执行就绪保持false。

本轮证据：[范围](<qa/phase5-image-manifest-20261206/SCOPE.md>)、[说明](<qa/phase5-image-manifest-20261206/README.md>)、[校验原件](<qa/phase5-image-manifest-20261206/verification.json>)、[独立复核](<qa/phase5-image-manifest-20261206/INDEPENDENT_REVIEW.md>)。后续具体动作沿用[操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-database-preflight-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离运行环境与真实类型检查已完成，本轮完成Compose只读配置预检；真实数据库和HTTP仍待执行，阶段6尚未启动。

本轮54份前端生产源不变；窗口与真实浏览器缩放自适应要求继续沿用，没有新增响应式或截图验收。

本轮实测：Compose v5.8.1版本与config原生退出0；独立目标检查195/195，失败/跳过/取消均为0；生产66份及原4份测试不变。

执行边界：全零合成镜像digest及无凭据夹具仅供配置解析，真实镜像仍未验证，数据库执行就绪为false。未启动Docker/容器、拉取镜像、创建真实密码、连接数据库、执行SQL/迁移或实现HTTP；M-01真实数据库闭环仍开放。

本轮证据：[范围](<qa/phase5-database-preflight-20261206/SCOPE.md>)、[说明](<qa/phase5-database-preflight-20261206/README.md>)、[原生与测试绑定](<qa/phase5-database-preflight-20261206/verification.json>)、[后续操作清单](<qa/phase5-database-preflight-20261206/operation-plan.json>)、[独立复核](<qa/phase5-database-preflight-20261206/INDEPENDENT_REVIEW.md>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-runtime-execution-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离Node、固定依赖、真实类型检查与Prisma只读校验已完成，真实数据库和HTTP接线仍待实施；阶段6尚未启动。

复核结论：54份前端生产源保持原字节，设计系统和窗口/浏览器真实缩放要求继续沿用；本轮未运行新的响应式或视觉验收。

本轮运行环境：项目内Node v24.23.0；8项固定直接依赖已安装并核对锁版本，npm ls --all --json原生退出0。该检查未证明所有传递依赖节点逐项恒等。

本轮实测：TypeScript真实类型检查exit 0；领域回归682/682，BIGINT建议40/40，原模型32/32，各组无失败、跳过或取消。Prisma首次check因缺引擎触发TLS调用而exit 1，原件保留；独立引擎准备后单项只读校验exit 0，生产66份与原4份测试未变。

执行边界：Node接口探针只覆盖列出的JavaScript接口，成功复验观测到0次阻断，未验证操作系统网络隔离或全部DNS接口。未连接数据库、执行SQL/迁移、生成客户端、启动容器或实现HTTP；M-01尚未真实数据库闭环。

本轮证据：[范围](<qa/phase5-runtime-execution-20261206/SCOPE.md>)、[实现与结果](<qa/phase5-runtime-execution-20261206/README.md>)、[原始运行与绑定](<qa/phase5-runtime-execution-20261206/verification.json>)、[初轮审查](<qa/phase5-runtime-execution-20261206/REVIEW_ROUND1.json>)、[独立复核](<qa/phase5-runtime-execution-20261206/INDEPENDENT_REVIEW.md>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-runtime-plan-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离运行环境与数据库方案已完成离线核验，安装与真实数据库、HTTP接线仍待执行；阶段6尚未启动。

本轮审阅无视觉改动。窗口与浏览器缩放自适应要求继续约束后续界面，详见[响应式要求](<qa/FRONTEND_RESPONSIVE_REQUIREMENTS.md>)；本轮没有新页面、控件、断点或真实缩放验收。

本轮实测：方案限定检查 18/18；integer-boundary 340/340；auth-regression 225/225；foundation-regression 117/117；derived-candidate 40/40；old-model-regression 32/32。五组均无失败、跳过或取消；66份生产源未变，回归运行时为 v25.1.0，隔离推荐Node尚未运行。

执行边界：依赖安装、真实类型编译、Prisma/SQL/Compose、数据库连接、HTTP和新前端响应式验收均未执行。原有阶段4浏览器和键盘记录只保留历史身份。

本轮证据：[范围](<qa/PHASE5_RUNTIME_PLAN_SCOPE.md>)、[环境方案](<qa/phase5-runtime-plan-20261206/README.md>)、[运行与快照](<qa/phase5-runtime-plan-20261206/runs/1796524661729-15420/verification.json>)、[独立审查](<qa/phase5-runtime-plan-20261206/INDEPENDENT_REVIEW.md>)。下方旧文保留为历史，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-integer-boundary-20261206 -->
## 当前阶段5整数衔接 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；整数转换及BIGINT建议候选已通过有限离线验证，真实数据库与HTTP仍待建设；阶段6尚未启动。

### 本轮设计复核

前端54份源文件本轮保持原字节，三套视觉空间、统一Token和排版实现无新增。持续执行[窗口与真实缩放要求](<qa/FRONTEND_RESPONSIVE_REQUIREMENTS.md>)；本轮仅后端离线工作，没有新增视口、真实浏览器缩放或截图验收。

本轮原生运行按独立组计数：integer-boundary 340/340；auth-regression 225/225；foundation-regression 117/117；derived-candidate 40/40；old-model-regression 32/32。各组均exit 0且无跳过。新候选结构断言282项；66份当前生产源绑定前后摘要，原65份及三份旧后台测试保持不变。

本轮没有安装依赖、运行Prisma CLI、执行SQL、连接或迁移数据库、完成tsc编译、部署HTTP或接入真实AI。Node原生去类型执行不代替TypeScript编译。M-01仅增加文本兼容的建议方案，数据库验收保持开放。

[实施范围](<qa/PHASE5_INTEGER_BOUNDARY_SCOPE.md>)、[原始运行与快照](<qa/phase5-integer-boundary-20261206/runs/1796523289454-14508/verification.json>)、[独立审查](<qa/phase5-integer-boundary-20261206/INDEPENDENT_REVIEW.md>)、[转换说明](<qa/phase5-integer-boundary-20261206/README.md>)、[建议候选](<qa/phase5-integer-boundary-20261206/staging/README.md>)。下方旧段保留为历史；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-auth-session-boundary-20261206 -->
## 当前阶段5认证会话边界 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；认证会话边界函数已通过离线运行验证，HTTP与数据库执行仍待建设；阶段6尚未启动。

### 本轮设计复核

本轮仅新增后台认证边界，不改前端54份源文件。三套视觉空间、统一Token、排版、字体、对比度及响应式布局维持前轮实现，没有新增截图或视觉验收。

本轮原生运行：认证专项225/225，既有后台回归117/117，候选模型回归32/32；各组独立计数，均exit 0且无跳过。65份本轮生产源和测试绑定运行前后摘要，原62份生产源及旧两份后端测试不变。

本轮没有安装依赖、运行Prisma CLI、连接/迁移数据库、完成tsc编译、部署产品HTTP认证或开启云保存/真实AI。Node原生去除TS类型后的运行与语法检查不代替TypeScript编译。浏览器桥接仍按上轮连接记录阅读，本轮没有新增页面或视觉验收。

[实施范围](<qa/PHASE5_AUTH_SESSION_SCOPE.md>)、[运行与原件](<qa/phase5-auth-session-20261206/runs/1796521506838-3312/verification.json>)、[独立审查](<qa/phase5-auth-session-20261206/INDEPENDENT_REVIEW.md>)、[说明与接线边界](<qa/phase5-auth-session-20261206/README.md>)。下方旧段保留为历史；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-data-model-candidate-20261206 -->
## 当前阶段5数据模型进度 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；11表数据模型候选已完成离线核验，HTTP与数据库执行仍待建设；阶段6尚未启动。

### 设计系统复核

本轮只在QA隔离目录形成数据模型候选与离线检查，62份生产源保持原样。字体、色彩、主题与响应式版式没有调整；没有新视觉验收或截图，不把旧截图视为本轮重测。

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

### 本轮视觉影响复核

本轮只新增后台领域源与测试，54份前端源（含全部CSS）重算一致；没有视觉样式变更，也没有新截图或新响应式目视验收。后续接入认证与云保存时须沿用既有排版和反馈，不用演示状态冒充在线成功。

本轮新增8份后台生产/配置文件及独立测试，没有修改54份前端生产源；Node实际运行测试117/117通过。测试对象是权限前置条件、用途授权、UTF-16证据、确认投影和密码工具，不等同真实登录、API或数据库已验收。

尚待Fastify/Prisma依赖及锁定、PostgreSQL隔离实例、真实迁移、tsc类型检查、认证会话与HTTP接线、跨用户数据库测试及删除闭环。未安装依赖、未访问数据库、未启用云保存或产品监听。旧阶段4的浏览器与原生键盘证据仅作历史验证，不作为本轮新跑结果。

[本轮实际源码与测试原件](<qa/phase5-foundation-20261206/runs/1796500388341-18688/verification.json>)。当前结论优先，下方旧状态段按历史记录阅读；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase4-engineering-complete-20261206 -->
## 当前阶段4验收 · 2026-12-06（Asia/Shanghai）

状态：阶段4前端工程化与本阶段验收完成；阶段5尚未启动。

### 本轮设计系统复核

新增共用UI状态出口，复用现有Toast、屏幕阅读器播报和长卷空状态标记；状态正文转义，动作区域使用应用自有静态标记。处理中的`aria-busy`支持同步及Promise结束后的恢复与重试。23份CSS逐一保持原摘要，未新增配色、字体、尺寸或页面重设计。

真实浏览器表面/响应式100项及工程集成47项均通过；这些是结构与几何证据，本轮没有新增截图目视结论。

[本轮源码与证据核验](<qa/phase4-engineering-20261206/verification-final.json>)、[原生原件核验](<qa/phase4-native-records/c3d89df2-1b68-4c3f-90d5-48f80c179e40/disk-verification.json>)及[独立只读审查](<qa/phase4-engineering-20261206/INDEPENDENT_REVIEW.md>)。

本节为当前结论，下方既有状态段按历史记录阅读。每阶段同步八文档的维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase3-native-complete-20261206 -->
## 当前阶段验收闭合 · 2026-12-06（Asia/Shanghai）

状态：阶段3实现与本阶段验收完成；阶段4尚未启动。

### 视觉复核结论：实现无变化

本轮未修改设计Token、三套空间、章节响应式布局、共用交互样式或装饰框修复，也没有新增截图或重新测量对比度。继续沿用[阶段1实际交付](<qa/phase1-responsive/PHASE1_DELIVERY.md>)及[阶段3画面和几何索引](<qa/phase3-core/verification-final.json>)的原有范围与限制。

新增[独立原件核验](<qa/phase3-native-records/db6f431b-e936-4c94-ba32-fdfe49360a87/disk-verification.json>)补齐键盘焦点移动与选择行为的真实输入证据；它不替代视觉、触控设备或屏幕阅读器验收。

本轮只补齐阶段3原生输入证据；50份生产文件与冻结基线逐一一致。旧轮次的9项部分成功、422检查点、缺失事件与后续0项轮次原样保留，未拼接进入本轮12项。以下旧状态和人工接续步骤均按当时历史记录阅读，当前状态以本节为准。

后续仍逐阶段同步全部八份文档，并经[文档核验入口](<qa/check-project-docs.cjs>)检查。规则见[技术路线](<TECHNICAL_ROADMAP.md>)，统一状态见[阶段状态清单](<qa/project-stage-status.json>)。
<!-- /echozone-status -->

<!-- echozone-status:phase3-docsync-20261206 -->
## 当前设计基线 · 2026-12-06（Asia/Shanghai）

状态：阶段3实现完成；完整验收待补；阶段4尚未启动。

### 设计资产与最新界面

[设计变量](<src/design/tokens.css>)、[字体层级](<src/design/typography.css>)、[三套空间](<src/design/themes.css>)、[动效定义](<src/design/motion.css>)和[布局规则](<src/design/layout.css>)继续作为设计资产。Interface、Reflection、Archive保持统一语义颜色、编辑式排版与可增长网格；没有因后续交互开发替换整套视觉系统。

阶段1最新依据是[八章叙事与全站适配交付](<qa/phase1-responsive/PHASE1_DELIVERY.md>)：普通桌面尽量一章一屏，手机和短高窗口允许自然增长；内容与按钮保持可达，避免锁定高度和强制滚轮翻页。该轮90项几何与12项章节入场是历史分组结果，未在此次文档同步中重新执行。

阶段3的[共用交互样式](<assets/css/core.css>)新增以下约束：移除显影与镜像的重复装饰框、渐变和装饰线；保留输入、按钮、焦点与来源识别；宽屏候选双栏、窄屏单栏，阶段导航换行，操作区随组件宽度重排。它是局部交互布局层，不是第二套颜色系统。

### 视觉证据与适用范围

- [桌面候选分栏](<qa/phase3-core/layout-desktop.png>)是局部截图；[手机布局](<qa/phase3-core/layout-phone.png>)是长截图，原图保留固定元素部分覆盖的限制。
- [阶段3终版索引](<qa/phase3-core/verification-final.json>)记录100项表面检查，其中91次布局测量；七种尺寸的结果不等于所有文字、主题或真机性能均已验证。
- 阶段3完整原生键盘验收待补；颜色、几何和程序焦点通过不能代替真实按键或屏幕阅读器验收。

本次只同步文档，没有改变颜色、字体、断点或生产样式。下一阶段若改变组件结构，须重查三空间、长内容、窄屏、短屏、焦点和减少动态效果，并按[八文档维护要求](<TECHNICAL_ROADMAP.md>)同步。以下2026-12-04正文是历史设计说明；旧截图、色值实测及“通过”仅对应其原运行时点。
<!-- /echozone-status -->

> **2026-12-05 当前复核**：本轮视觉实现、真实 Chrome 截图和验收边界见[本轮追加交付记录](qa/phase1-responsive/PHASE1_DELIVERY.md)。下文保留 2026-12-04 的历史交付，旧文中的「全站通过」「隐私完全未修」等结论不代表本轮验收。
## ECHOZONE / 此间 — 视觉设计系统

| 项 | 值 |
|---|---|
| 阶段 | 计划书第三章「阶段 1 — 视觉设计系统」 |
| 日期 | 2026-12-04 |
| 设计方向 | Swiss International Typographic Style × Humanist Editorial Design |
| 事实来源 | `src/design/tokens.css` / `typography.css` / `themes.css` / `motion.css` / `layout.css` |

---

## 1. 交付物

### 1.1 设计系统五文件

计划书建议的目录结构已建立：

```
src/design/
  tokens.css      155 行  色板 / 字号 / 间距 / 栅格 / 动效时长 / 几何
  typography.css   约 130 行  8 级层级 + 中文排版保护
  themes.css       约 165 行  三套视觉空间 + 纸张质感
  motion.css       约 230 行  六个命名动效 + 降级策略
  layout.css       约 190 行  重置 / 12 列栅格 / 四种标准分栏 / 断点
```

### 1.2 接入方式（未更换架构）

`assets/css/tokens.css` 改为**转发层**，通过 `@import` 引入 `src/design/tokens.css` 与 `themes.css`。

这样做的理由：10 个 HTML 的 `<link>` 顺序保持不变，符合计划书第十三章第 9 条「不允许擅自更换项目架构」。已实测 `@import` 生效（`--mark` 从 4.40 的 `#a65d50` 变为 5.02 的 `#96503f`）。

### 1.3 截图

`qa/shots-phase1/` 内 10 页 × 2 视口 = 20 张，由 `qa/shoot.js` 生成，20/20 成功。

计划书第三章点名要求的四页：

| 页面 | 桌面 | 移动 |
|---|---|---|
| 首页 | `home-1440.png` | `home-390.png` |
| 倾听页 | `listen-1440.png` | `listen-390.png` |
| 自我镜像页 | `reflection-1440.png` | `reflection-390.png` |
| 长卷页 | `journal-1440.png` | `journal-390.png` |

---

## 2. 色彩系统

### 2.1 三档文字色（本次核心修正）

审计发现品牌灰 `#85847E` 仅 3.38:1，无法承载正文级信息。据此拆为三档：

| Token | 值 | 浅底对比度 | 用途 |
|---|---|---|---|
| `--text-primary` | `#222320` | **14.25** | 正文、标题 |
| `--text-secondary` | `#6b6a64` | **4.89** | 次级正文（`.caption` / `.index` / `.lead`） |
| `--text-tertiary` | `#7a7973` | **3.94** | 仅大字（≥24px 或 ≥18.66px bold） |
| `--text-placeholder` | `#6f6e68` | **4.61** | placeholder，正文级必须达标 |
| `--text-brand` | `#85847E` | 3.38 | **仅装饰**，不承载语义 |

### 2.2 强调色的文字级替代

`#A65D50` 在 `#F5F3EE` 上只有 **4.40:1**，差 0.1 不达标，却被用在 49 处文字（含多个 10px 小字）。处置：

| Token | 值 | 对比度 | 用途 |
|---|---|---|---|
| `--accent-text` → `--mark` | `#96503f` | **5.02** | 文字级强调：章节编号、徽章、链接 hover |
| `--accent-mark` → `--mark-deco` | `#a65d50` | 4.40 | **仅非文字**：线迹、边框、下划线 |

品牌强调色的原始取值得以保留（任务书规范值不动），只是不再让它承担小字文本。

### 2.3 可信度标签色（原为硬编码且双空间都不达标）

| 标签 | 原值（浅底） | 原值（深底） | 现值 | 浅底 | 深底 |
|---|---|---|---|---|---|
| `--tone-fact` | `#5a7a6a` 4.28 | `#8fb3a0` — | `#3f6151` / `#8fb3a0` | **5.86** | **7.40** |
| `--tone-feel` | `#8a6a4a` 4.47 | `#c9a37e` — | `#6d4e33` / `#d4ac83` | **6.21** | **8.66** |
| `--tone-guess` | `--accent` 4.40 | — | `#96503f` / `#d08a79` | **5.02** | **6.16** |

**取舍说明**：提高对比度会让「事实」的绿与「感受」的棕更沉、饱和度更低。这是必要的代价——这两个标签只有 10px，是全站最小文字，却承载「这段话是事实还是感受」这一核心判断。宁可少一点色彩愉悦，也要保证 10px 可读。语义区分由色相（绿/棕）+ 虚线边框（推测）+ 实底（确认）三重编码承担，不单靠颜色。

### 2.4 三套视觉空间

| 空间 | `data-space` | 背景 | 主文字 | 次级文字 | 最小对比度 |
|---|---|---|---|---|---|
| Interface 理性 | `interface` | `#f5f3ee` | 14.25 | 4.89 | **4.53** |
| Reflection 沉浸 | `reflection` | `#191a1c` | 14.50 | 8.62 | **4.96** |
| Archive 人文 | `archive` | `#f7f5f0` | 14.50 | 4.98 | **4.69** |

深色空间的强调色提亮到 `#d08a79`（6.16），因为暗底需要比浅底更亮的同色系；placeholder 用 `#8a8983`（4.96），不能沿用浅底值。

---

## 3. 字体系统

### 3.1 字体族

全部为本地字体栈，零外部请求：

```css
--font-serif: "Source Han Serif SC", "Noto Serif SC", "Songti SC",
              "STSong", "SimSun", Georgia, serif;
--font-sans:  "Helvetica Neue", Inter, "PingFang SC", "Hiragino Sans GB",
              "Microsoft YaHei", "Noto Sans SC", Arial, sans-serif;
--font-mono:  "SFMono-Regular", "JetBrains Mono", Consolas, monospace;
```

Windows 落到 `Microsoft YaHei` / `SimSun`，macOS 落到 `PingFang SC` / `Songti SC`，移动端用系统默认。

### 3.2 八级层级

| 级 | 字体 | 字号 | 行高 | 字距 | 实测渲染 |
|---|---|---|---|---|---|
| Display | 衬线 | `clamp(2.25rem, 5.5vw, 5rem)` | 1.04 | -0.025em | 80px @1440 |
| H1 | 衬线 | `clamp(2.1rem, 4.8vw, 3.9rem)` | 1.06 | -0.02em | 62px @1440 |
| H2 | 衬线 | `clamp(1.55rem, 2.9vw, 2.3rem)` | 1.2 | -0.012em | 37px @1440 |
| H3 | 无衬线 | `clamp(1.1rem, 1.5vw, 1.32rem)` | 1.4 | 0.005em | 21px @1440 |
| Lead | 无衬线 | `clamp(1.0625rem, 1.5vw, 1.3rem)` | 1.72 | — | 20.8px @1440 |
| Body | 无衬线 | `clamp(0.9688rem, 1.02vw, 1.0625rem)` | 1.88 | 0.006em | 16px @1440 |
| Caption | 无衬线 | 0.8125rem | 1.62 | 0.01em | 13px |
| Index | 等宽 | 0.6875rem | — | 0.14em | 11px |

字号级差实测：Display/H1 = 1.29，H1/H2 = 1.68，H2/H3 = 1.76，H3/Body = 1.31 —— 五级之间级差均大于 1.25，层级可辨。

### 3.3 中文排版

- 正文 ≥15.5px、行高 1.88（中文需比拉丁文更松）
- 行长由 `--measure: 34em` 限制
- 标题 `text-wrap: balance`，正文 `text-wrap: pretty`
- `line-break: strict` 避免标点出现在行首
- 新增 `.hang-punct` 类：用 `hanging-punctuation: allow-end` 让末标点墨迹对齐，不支持时回退 `text-indent: -0.08em`

---

## 4. 栅格与布局

### 4.1 12 列栅格

```css
--shell-max: 1360px;
--shell-pad: clamp(20px, 4.4vw, 76px);
--col: 12;
--gutter: clamp(16px, 1.6vw, 24px);
```

### 4.2 四种标准分栏（本次新增约束）

审计发现各页自创比例导致节奏割裂。现只允许四种：

| 类 | 比例 | 用途 |
|---|---|---|
| `.split-7-5` | 7 : 5 | 首页 Hero、地形图 + 侧栏、实验室演示台 |
| `.split-5-7` | 5 : 7 | 哲思章节、归档叙述 + 折页预览 |
| `.split-4-8` | 4 : 8 | 差异对比章节 |
| `.split-6-6` | 6 : 6 | 信任章节、等权对照 |

### 4.3 章节头

桌面 `120px / 1fr / 26em` 三段式（编号 / 标题 / 说明）。

**阶段 1 修正**：`.chapter` 内的标题现在是真实 `h2`，不再用 `.index` 冒充。

### 4.4 断点

`1080` 导航折叠 / `960` 双栏转单 / `900` 间距收紧 / `860` 栅格满宽 / `620` 按钮块级化。

移动端：单列、触控 ≥44px、无横向溢出（实测 390px 十页 `scrollWidth` 均 ≤ 视口）。

---

## 5. 动效系统

### 5.1 六个命名动效（计划书第四章）

| # | 名称 | 实现 | 状态 |
|---|---|---|---|
| 1 | **EchoThread** | `stroke-dasharray` → `dashoffset: 0`，四段路径各延迟 180ms | 已有，已迁入 `motion.css` |
| 2 | **ThoughtReveal** | 面板 `translateY(10px)` + 淡入 800ms | 已有，已迁入 |
| 3 | **NodeGrowth** | 节点 `scale(0.86)` → 1，连线同步淡入 | 已有，已迁入 |
| 4 | **TerrainMotion** | 等高线由内向外描出 1400ms，节点延迟 720ms 浮现 | **阶段 1 新增** |
| 5 | **TimeFold** | 左右两层从折痕向两侧展开（`rotateY(4deg)` + 位移），非 3D 翻转 | **阶段 1 新增** |
| 6 | **QuietTransition** | 留白区 1400ms 淡入 | 已有，已迁入 |

### 5.2 纪律

- 只用 `opacity` / `transform` / `stroke-dashoffset`，不触发布局重排
- 全部可被 `prefers-reduced-motion` 降级（两条路径：token 归零 + 选择器显式 `animation: none`）
- 无装饰性持续动画；仅保留两处语义明确的循环指示（加载、录音）

### 5.3 降级覆盖实测

| 检查项 | 结果 |
|---|---|
| `animation` 声明 | 19 条（迁入前统计） |
| 未被 reduced-motion 覆盖 | **0 条** |
| 新增 `TerrainMotion` / `TimeFold` | 均已带 `@media (prefers-reduced-motion: reduce)` 兜底 |

**阶段 2 更新**：`TerrainMotion` 与 `TimeFold` 已在阶段 2 完成接线并实测生效（详见 `MOTION_SYSTEM.md`）。阶段 1 当时的描述是准确的：那时只有 CSS 定义、没有触发逻辑。

---

## 6. 本次修复清单

### 6.1 对比度（核心）

**修正前后全站实测：**

| 页面 | 修正前最低 | 修正后最低 |
|---|---|---|
| index | 3.04 | **4.61** |
| listen | 4.96 | 4.96 |
| reflection | 4.96 | 4.96 |
| explore | 3.10 | **4.69** |
| journal | 3.44 | **4.98** |
| discover | 3.44 | **4.98** |
| lab | 3.04 | **4.53** |
| settings | 3.38 | **4.64** |
| landing | 3.38 | **4.60** |
| jury | 4.96 | 4.96 |

**全站 550 个含文字元素，0 个低于阈值**（正文 4.5 / 大字 3.0）。

测量方法：用 canvas 将任意 CSS 颜色（含 `color-mix()` 返回的 `color(srgb …)` 格式）解析为 RGBA，再逐层合成半透明祖先背景，按 WCAG 2.1 相对亮度公式计算。未用正则解析色值——早期版本用正则时把 `color-mix()` 结果误读为 0–255 整数，产生 30 处假失败，已修正。

### 6.2 其他修正

| 项 | 内容 |
|---|---|
| 标签色 | 从 `components.css` 硬编码收敛为 `--tone-*` 语义 token，随空间自动切换 |
| placeholder | 分三档：`.field` 用 `--text-placeholder`；首页大输入框桌面 24px 用 `--text-tertiary`（大字级 3.94 合规）、移动 18px 回 `--text-placeholder`（4.61 合规） |
| 首页输入标签 | 新增可见标签 `.entry__label`（「01 写下此刻的一句」），解决 24px 衬线 placeholder 被误读为小标题的问题 |
| 标题层级 | listen / reflection / explore / journal 四页补 `h2`（2/1/2/2 个） |
| 硬编码色值 | `5a7a6a` / `8a6a4a` / `8fb3a0` / `c9a37e` 全部收敛到 token，0 残留 |

### 6.3 一处 CSS 解析 bug

`src/design/tokens.css` 初次写入时，`--text-secondary` 等行在 `/* … */` 注释**后**直接跟了中文说明，导致 CSS 解析器把后续声明一并丢弃，`--text-tertiary` 解析为空字符串。

症状：placeholder 灰度失效、对比度异常升到 14.25（回退到继承色）。

修复：注释内容全部收进 `/* */` 内。已全站排查同类写法，未发现残留。

---

## 7. 视觉样板：首页

按计划书「先重构首页作为视觉样板」的要求，首页做了四处调整：

| 调整 | 内容 | 验证 |
|---|---|---|
| 显式输入标签 | 新增「01 写下此刻的一句」，让输入区有明确层级入口 | 对比度 4.61 |
| 标题两行等长 | 各 8 个全角字符，左右两缘同时齐平 | 墨迹左缘均 96、右缘均 716 |
| 首屏行动点 | 输入框与主按钮均在首屏内 | 1440×900 底 805 / 1280×800 底 768 / 390×844 底 570 |
| placeholder 分级 | 桌面大字级、移动正文级，各自达标 | 3.94 / 4.61 |

---

## 8. 未完成与遗留

| 项 | 状态 | 说明 |
|---|---|---|
| `TerrainMotion` / `TimeFold` 接线 | **未完成** | CSS 已定义，JS 触发逻辑属阶段 2 |
| 四页的**可见**标题层级 | **仅补语义** | 新增的 `h2` 有 3 个是 `sr-only`（屏幕阅读器可见、视觉不可见）。审计指出的「视觉层级空缺」**尚未真正解决**，这需要在阶段 3 重排页面结构时处理，本阶段不动版式 |
| 落地页行长 73 字 | **未修** | 属页面级排版，需在阶段 3 逐页处理 |
| 视觉回归基线 | 已建立 | `qa/shots-phase1/` 可作为后续比对的基线 |
| sessionStorage 隐私缺陷 | **未修** | 审计 §7.1 的 P0 项，不在阶段 1 范围内。**阶段 1 未触碰 JS 业务逻辑**，该缺陷仍然存在 |

---

## 9. 阶段 1 交付物核对

| 计划书要求 | 状态 | 证据 |
|---|---|---|
| `src/design/` 五文件 | 完成 | 5 个 CSS，约 870 行 |
| 12 列网格 | 完成 | `layout.css` `.grid` + `.c-1…12` |
| 编辑式排版 | 完成 | `typography.css` 8 级 + 悬挂标点 |
| 大面积留白 | 完成 | `--section-y` 最大 148px |
| 清晰明暗层次 | 完成 | 三档文字色，550 元素实测 0 失败 |
| 有意义非对称布局 | 完成 | 四种标准分栏，禁止自创比例 |
| 不依赖大量卡片 | 完成 | 沿用原设计，未新增卡片 |
| 不依赖大量圆角 | 完成 | `--r-1: 2px` / `--r-2: 4px` |
| 不使用无意义渐变 | 完成 | 仅保留纸张径向光晕（单层、无混合模式） |
| 不使用低对比度文字 | **完成** | 全站最低 4.53 |
| 三套视觉空间 | 完成 | interface / reflection / archive，各自定义强调色与标签色 |
| 颜色字体统一 Token | 完成 | 硬编码色值 0 残留 |
| 首页作为视觉样板 | 完成 | 四处调整，三视口验证 |
| `DESIGN_SYSTEM.md` | 完成 | 本文件 |
| 四页截图 | 完成 | `qa/shots-phase1/` 内 20 张 |
