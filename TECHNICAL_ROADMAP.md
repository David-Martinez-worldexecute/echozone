# TECHNICAL_ROADMAP.md

<!-- echozone-status:phase5-session-create-core-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人原话读取与显式云保存授权的表达会话创建事务核心已验证，创建HTTP接口、真实数据库、内容写入和浏览器仍待完成；阶段6尚未启动。

阶段5新增显式云保存授权的表达会话创建事务核心，后续才实现同锁序PostgreSQL适配器及POST /sessions。实际内容保存、注册登录、真实数据库和浏览器仍待验收。参赛提交由用户本人处理。

本轮实测：表达会话创建核心 45/45；全部既有后端回归 1912/1912；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-create-core-20261207/SCOPE.md>)、[说明](<qa/phase5-session-create-core-20261207/README.md>)、[校验原件](<qa/phase5-session-create-core-20261207/verification.json>)、[独立复核](<qa/phase5-session-create-core-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-expressions-read-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人原话、表达会话及账户资料只读GET、显式认证和既有授权边界已验证，内容写入、注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

阶段5增加本人原始表达读取，复用20000 UTF-16码元投影边界，超限拒绝且不截断。默认应用显式expressionReader，PostgreSQL组合沿受控端口接线；创建/写入、真实数据库和浏览器仍待验。

本轮实测：原始表达HTTP/服务 40/40；原始表达仓储 35/35；全部既有后端回归 1837/1837；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-expressions-read-20261207/SCOPE.md>)、[说明](<qa/phase5-expressions-read-20261207/README.md>)、[校验原件](<qa/phase5-expressions-read-20261207/verification.json>)、[独立复核](<qa/phase5-expressions-read-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-sessions-read-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人表达会话与账户资料GET、显式会话认证及既有授权边界已验证，内容写入、注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

阶段5增加本人表达会话只读元数据边界，作为后续expressions的基础。默认应用须显式expressionSessionReader；PostgreSQL组合沿受控端口接线。创建/内容写入、真实数据库、浏览器仍待验。

本轮实测：表达会话HTTP/服务 43/43；表达会话仓储 38/38；全部既有后端回归 1756/1756；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-sessions-read-20261207/SCOPE.md>)、[说明](<qa/phase5-sessions-read-20261207/README.md>)、[校验原件](<qa/phase5-sessions-read-20261207/verification.json>)、[独立复核](<qa/phase5-sessions-read-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-users-self-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人账户资料GET、显式会话HTTP与既有授权边界已验证，注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

阶段5补齐本人账户元数据读取；直接应用需显式userReader，PostgreSQL组合通过既有端口接线。读取后的复核不冒充SQL原子性；注册、浏览器、真实数据库仍待验。

本轮实测：本人资料HTTP/服务 62/62；用户仓储 47/47；全部既有后端回归 1647/1647；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-users-self-20261207/SCOPE.md>)、[说明](<qa/phase5-users-self-20261207/README.md>)、[校验原件](<qa/phase5-users-self-20261207/verification.json>)、[独立复核](<qa/phase5-users-self-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-login-http-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；显式账号ID/密码会话HTTP及共享准入已验证，注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

阶段5补充显式账号ID/密码POST会话HTTP；默认关闭，显式预算后开启。用户名/邮箱注册、浏览器会话运输、逐账户策略与真实数据库仍待验，阶段6未启动。

本轮实测：会话HTTP 47/47；登录服务 31/31；全部既有后端回归 1569/1569；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-login-http-20261207/SCOPE.md>)、[说明](<qa/phase5-session-login-http-20261207/README.md>)、[校验原件](<qa/phase5-session-login-http-20261207/verification.json>)、[独立复核](<qa/phase5-session-login-http-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-auth-admission-20261206 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；内部认证准入预算与固定429投影已验证，公开登录接线及真实数据库仍待完成；阶段6尚未启动。

阶段5补充内部认证工作的显式有界准入；共享门实例仍需后续公开登录组合层接入。用户名/浏览器令牌、逐IP账户策略及真实数据库待验，阶段6未启动。

本轮实测：准入组合 8/8；准入边界 84/84；全部既有后端回归 1477/1477；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-auth-admission-20261206/SCOPE.md>)、[说明](<qa/phase5-auth-admission-20261206/README.md>)、[校验原件](<qa/phase5-auth-admission-20261206/verification.json>)、[独立复核](<qa/phase5-auth-admission-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-issuance-core-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；密码校验后的内部会话签发核心已验证，登录HTTP与真实数据库仍待完成；阶段6尚未启动。

阶段5补入内部会话签发核心；用户名策略、登录HTTP及限流/浏览器令牌方案仍待独立设计，真实PostgreSQL迁移、并发与持久化待验，阶段6未启动。

本轮实测：签发核心 89/89；签发仓储 49/49；全部既有后端回归 1339/1339；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-issuance-core-20261206/SCOPE.md>)、[说明](<qa/phase5-session-issuance-core-20261206/README.md>)、[校验原件](<qa/phase5-session-issuance-core-20261206/verification.json>)、[独立复核](<qa/phase5-session-issuance-core-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-revocation-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；当前认证会话DELETE注销与受控数据库资源接线已验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

阶段5新增当前会话注销并接入真实pg资源组合；下一步仍需确认后的真实PostgreSQL迁移、锁等待、并发与持久化，再继续注册登录及剩余模块；阶段6未启动。

本轮实测：注销服务与HTTP 45/45；注销仓储 42/42；全部既有后端回归 1252/1252；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-revocation-20261206/SCOPE.md>)、[说明](<qa/phase5-session-revocation-20261206/README.md>)、[校验原件](<qa/phase5-session-revocation-20261206/verification.json>)、[独立复核](<qa/phase5-session-revocation-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-database-composition-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；显式本机QA配置、真实pg资源构造与Fastify组合生命周期已验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

阶段5新增显式本机QA资源组合，尚无部署监听入口。下一步仍需确认后的真实PostgreSQL迁移、锁等待、并发撤回和持久化验证，再继续剩余后端模块；阶段6未启动。

本轮实测：配置与Fastify组合 70/70；资源生命周期 52/52；全部既有后端回归 1130/1130；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。默认真实驱动与合成查询边界分别标记。

本轮证据：[范围](<qa/phase5-database-composition-20261206/SCOPE.md>)、[说明](<qa/phase5-database-composition-20261206/README.md>)、[校验原件](<qa/phase5-database-composition-20261206/verification.json>)、[独立复核](<qa/phase5-database-composition-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-put-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；授权PUT已接入真实Fastify并通过显式合成数据边界验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

阶段5推进到显式授权PUT接线；下一步仍需真实PostgreSQL迁移、锁等待、并发撤回及持久化验证，再继续剩余后端模块。阶段6未启动。

本轮实测：授权PUT HTTP 100/100；全部既有后端回归 1030/1030；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-put-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-put-20261206/README.md>)、[校验原件](<qa/phase5-consent-put-20261206/verification.json>)、[独立复核](<qa/phase5-consent-put-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-write-core-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；授权修改事务核心与追加SQL适配的有限验证已通过，PUT、真实数据库与完整后端仍待完成；阶段6尚未启动。

下一步继续阶段5：真实数据库迁移/锁与撤回并发测试、PUT接线、注册登录、其余模块和真实删除；当前事务合同通过不代表真实数据库验收。

本轮实测：事务核心 19/19；SQL事务适配合同 26/26；全部既有后端回归 985/985；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-write-core-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-write-core-20261206/README.md>)、[校验原件](<qa/phase5-consent-write-core-20261206/verification.json>)、[独立复核](<qa/phase5-consent-write-core-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-read-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；独立授权状态读取入口及本轮类型与回归测试已验证，真实数据库和完整后端仍待完成；阶段6尚未启动。

下一步仍在阶段5：真实PostgreSQL、参数化SQL、授权撤回事务、数据删除及注册登录/其余模块待独立验收。当前读取与最终会话复核不是原子事务；数据库操作方案的具体确认边界保持原状。

本轮实测：授权HTTP/服务 57/57；授权SQL读取合同 22/22；全部既有后端回归 906/906；各组失败/跳过/取消均为0。Node v24.23.0及TypeScript 6.0.3真实类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-read-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-read-20261206/README.md>)、[校验原件](<qa/phase5-consent-read-20261206/verification.json>)、[独立复核](<qa/phase5-consent-read-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-http-boundary-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；真实Fastify身份读取边界及本轮类型与回归测试已验证，数据库集成和完整后端仍待完成；阶段6尚未启动。

下一步仍需独立完成隔离PostgreSQL镜像/数据库环境及真实SQL、owner、会话撤销、同意和删除事务测试，再渐进补齐注册登录及其余模块；数据库操作方案的具体确认边界保持原状，阶段6未启动。

本轮实测：HTTP 50/50；会话仓储合同 174/174；既有领域回归 682/682；各组失败/跳过/取消均为0。Node v24.23.0及TypeScript 6.0.3真实类型检查通过。

执行边界：复用已有隔离依赖；本轮无安装、数据库连接、真实SQL、Docker启动、镜像拉取、端口监听或真实用户数据。有限Node接口探针不等同操作系统级网络隔离。

本轮证据：[范围](<qa/phase5-http-boundary-20261206/SCOPE.md>)、[说明](<qa/phase5-http-boundary-20261206/README.md>)、[校验原件](<qa/phase5-http-boundary-20261206/verification.json>)、[独立复核](<qa/phase5-http-boundary-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-image-manifest-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；镜像清单离线守卫已验证，公开清单读取仍待完成，真实数据库及HTTP尚待实施；阶段6尚未启动。

下一步仍需具体确认Docker启动、镜像层拉取和新QA容器/卷/secret，再执行真实PostgreSQL边界、owner、撤回及删除事务测试；阶段6未启动。

本轮公开Registry读取未完成；首个实际失败及已取得的公开字节按原样保留，没有把离线合成清单当成真实镜像身份。

本轮实测：清单守卫318/318，失败/跳过/取消均为0；66份生产源及原4份测试不变。

执行边界：未启动Docker/容器、拉取镜像层、创建QA密码、连接数据库、执行SQL/迁移或实现HTTP；数据库执行就绪保持false。

本轮证据：[范围](<qa/phase5-image-manifest-20261206/SCOPE.md>)、[说明](<qa/phase5-image-manifest-20261206/README.md>)、[校验原件](<qa/phase5-image-manifest-20261206/verification.json>)、[独立复核](<qa/phase5-image-manifest-20261206/INDEPENDENT_REVIEW.md>)。后续具体动作沿用[操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-database-preflight-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离运行环境与真实类型检查已完成，本轮完成Compose只读配置预检；真实数据库和HTTP仍待执行，阶段6尚未启动。

下一步需确认Docker启动、真实镜像验证/拉取、隔离QA容器及新QA数据库迁移/合成数据测试；停止或删除资源另行确认。M-01和HTTP仍开放。

本轮实测：Compose v5.8.1版本与config原生退出0；独立目标检查195/195，失败/跳过/取消均为0；生产66份及原4份测试不变。

执行边界：全零合成镜像digest及无凭据夹具仅供配置解析，真实镜像仍未验证，数据库执行就绪为false。未启动Docker/容器、拉取镜像、创建真实密码、连接数据库、执行SQL/迁移或实现HTTP；M-01真实数据库闭环仍开放。

本轮证据：[范围](<qa/phase5-database-preflight-20261206/SCOPE.md>)、[说明](<qa/phase5-database-preflight-20261206/README.md>)、[原生与测试绑定](<qa/phase5-database-preflight-20261206/verification.json>)、[后续操作清单](<qa/phase5-database-preflight-20261206/operation-plan.json>)、[独立复核](<qa/phase5-database-preflight-20261206/INDEPENDENT_REVIEW.md>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-runtime-execution-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离Node、固定依赖、真实类型检查与Prisma只读校验已完成，真实数据库和HTTP接线仍待实施；阶段6尚未启动。

下一步：在另行确认数据库环境动作后，核对固定PostgreSQL镜像、隔离QA数据库与迁移；完成真实数据库往返、约束及撤销/删除事务，再接入Fastify /api/v1。正式迁移选型与M-01仍开放，阶段6继续未启动。

本轮运行环境：项目内Node v24.23.0；8项固定直接依赖已安装并核对锁版本，npm ls --all --json原生退出0。该检查未证明所有传递依赖节点逐项恒等。

本轮实测：TypeScript真实类型检查exit 0；领域回归682/682，BIGINT建议40/40，原模型32/32，各组无失败、跳过或取消。Prisma首次check因缺引擎触发TLS调用而exit 1，原件保留；独立引擎准备后单项只读校验exit 0，生产66份与原4份测试未变。

执行边界：Node接口探针只覆盖列出的JavaScript接口，成功复验观测到0次阻断，未验证操作系统网络隔离或全部DNS接口。未连接数据库、执行SQL/迁移、生成客户端、启动容器或实现HTTP；M-01尚未真实数据库闭环。

本轮证据：[范围](<qa/phase5-runtime-execution-20261206/SCOPE.md>)、[实现与结果](<qa/phase5-runtime-execution-20261206/README.md>)、[原始运行与绑定](<qa/phase5-runtime-execution-20261206/verification.json>)、[初轮审查](<qa/phase5-runtime-execution-20261206/REVIEW_ROUND1.json>)、[独立复核](<qa/phase5-runtime-execution-20261206/INDEPENDENT_REVIEW.md>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-runtime-plan-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离运行环境与数据库方案已完成离线核验，安装与真实数据库、HTTP接线仍待执行；阶段6尚未启动。

下一步先具体确认隔离Node下载/校验与隔离依赖安装，随后解析锁文件并完成真实编译；Docker服务、镜像拉取、测试容器与SQL迁移分别确认。当前方案未采用BIGINT正式迁移，M-01仍待真实数据库往返与事务验证；阶段6继续未启动。

本轮实测：方案限定检查 18/18；integer-boundary 340/340；auth-regression 225/225；foundation-regression 117/117；derived-candidate 40/40；old-model-regression 32/32。五组均无失败、跳过或取消；66份生产源未变，回归运行时为 v25.1.0，隔离推荐Node尚未运行。

执行边界：依赖安装、真实类型编译、Prisma/SQL/Compose、数据库连接、HTTP和新前端响应式验收均未执行。原有阶段4浏览器和键盘记录只保留历史身份。

本轮证据：[范围](<qa/PHASE5_RUNTIME_PLAN_SCOPE.md>)、[环境方案](<qa/phase5-runtime-plan-20261206/README.md>)、[运行与快照](<qa/phase5-runtime-plan-20261206/runs/1796524661729-15420/verification.json>)、[独立审查](<qa/phase5-runtime-plan-20261206/INDEPENDENT_REVIEW.md>)。下方旧文保留为历史，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-integer-boundary-20261206 -->
## 当前阶段5整数衔接 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；整数转换及BIGINT建议候选已通过有限离线验证，真实数据库与HTTP仍待建设；阶段6尚未启动。

### 阶段5当前接线顺序

整数转换现有可执行实现；BIGINT方案仅为保留原领域范围的隔离建议，尚未选为正式迁移。下一步须明确项目依赖与隔离数据库环境，选择和校验Prisma版本，再实现真实repository/HTTP、事务授权与删除。M-01需真实数据库边界验收后才关闭。阶段6不提前接入。

### 每阶段八文档维护

本轮备份状态和八文档，新增最新状态段，继续使用原文档门逐字节还原旧正文。前端仍遵循[响应式与真实缩放要求](<qa/FRONTEND_RESPONSIVE_REQUIREMENTS.md>)，新增界面需另行实测。

本轮原生运行按独立组计数：integer-boundary 340/340；auth-regression 225/225；foundation-regression 117/117；derived-candidate 40/40；old-model-regression 32/32。各组均exit 0且无跳过。新候选结构断言282项；66份当前生产源绑定前后摘要，原65份及三份旧后台测试保持不变。

本轮没有安装依赖、运行Prisma CLI、执行SQL、连接或迁移数据库、完成tsc编译、部署HTTP或接入真实AI。Node原生去类型执行不代替TypeScript编译。M-01仅增加文本兼容的建议方案，数据库验收保持开放。

[实施范围](<qa/PHASE5_INTEGER_BOUNDARY_SCOPE.md>)、[原始运行与快照](<qa/phase5-integer-boundary-20261206/runs/1796523289454-14508/verification.json>)、[独立审查](<qa/phase5-integer-boundary-20261206/INDEPENDENT_REVIEW.md>)、[转换说明](<qa/phase5-integer-boundary-20261206/README.md>)、[建议候选](<qa/phase5-integer-boundary-20261206/staging/README.md>)。下方旧段保留为历史；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-auth-session-boundary-20261206 -->
## 当前阶段5认证会话边界 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；认证会话边界函数已通过离线运行验证，HTTP与数据库执行仍待建设；阶段6尚未启动。

### 阶段5当前接线顺序

认证令牌与会话身份边界已增加可执行模块；下一步仍需明确项目依赖安装与隔离数据库环境，随后实现真实repository、HTTP认证与会话撤销入口。数据库版本整数范围M-01仍待决策与真实边界测试，不以本轮认证通过消除该缺口。AI Provider属于阶段6，当前不启动。

### 每阶段八文档维护

本轮在当前旧正文前新增状态段，建立独立文档快照并运行原文档门；保留旧失败、候选原件、阶段4结果和上轮封存，不修改历史统计。

本轮原生运行：认证专项225/225，既有后台回归117/117，候选模型回归32/32；各组独立计数，均exit 0且无跳过。65份本轮生产源和测试绑定运行前后摘要，原62份生产源及旧两份后端测试不变。

本轮没有安装依赖、运行Prisma CLI、连接/迁移数据库、完成tsc编译、部署产品HTTP认证或开启云保存/真实AI。Node原生去除TS类型后的运行与语法检查不代替TypeScript编译。浏览器桥接仍按上轮连接记录阅读，本轮没有新增页面或视觉验收。

[实施范围](<qa/PHASE5_AUTH_SESSION_SCOPE.md>)、[运行与原件](<qa/phase5-auth-session-20261206/runs/1796521506838-3312/verification.json>)、[独立审查](<qa/phase5-auth-session-20261206/INDEPENDENT_REVIEW.md>)、[说明与接线边界](<qa/phase5-auth-session-20261206/README.md>)。下方旧段保留为历史；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-data-model-candidate-20261206 -->
## 当前阶段5数据模型进度 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；11表数据模型候选已完成离线核验，HTTP与数据库执行仍待建设；阶段6尚未启动。

### 阶段5当前路线

本轮为11表数据模型隔离候选，既有Node/TypeScript领域代码保持原样，目标技术栈仍是Fastify/PostgreSQL/Prisma。下一步先确认项目内依赖安装范围，再按实际兼容版本验证候选、生成客户端、在明确指定的隔离数据库测试迁移、事务和删除。此前项目安装方案仍待具体确认；自动续轮不视为安装许可。

### 每阶段八文档维护

本轮先备份八文档与阶段状态，使用新快照目录，新增当前状态段后逐字节还原核对旧正文。文档门代码及62份生产清单均保持原样，候选不加入生产清单。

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

### 阶段5当前进度与接线次序

[后台结构合同](<server/ARCHITECTURE.md>)细分模块、数据表、复合所有者关联和事务规则。先接auth/users/sessions/expressions/consent真实垂直链路，再接reflections与journal；认证会话与表达会话分开建模，AI引擎保持阶段6独立验收。

文档门新增受限后台生产根，前端54份与后台8份一并核对。每阶段继续同步八文档、冻结清单和保留历史。依赖与数据库环境须先明确范围，完成真实类型、迁移、权限和删除测试后，才将阶段5标记验收。

本轮新增8份后台生产/配置文件及独立测试，没有修改54份前端生产源；Node实际运行测试117/117通过。测试对象是权限前置条件、用途授权、UTF-16证据、确认投影和密码工具，不等同真实登录、API或数据库已验收。

尚待Fastify/Prisma依赖及锁定、PostgreSQL隔离实例、真实迁移、tsc类型检查、认证会话与HTTP接线、跨用户数据库测试及删除闭环。未安装依赖、未访问数据库、未启用云保存或产品监听。旧阶段4的浏览器与原生键盘证据仅作历史验证，不作为本轮新跑结果。

[本轮实际源码与测试原件](<qa/phase5-foundation-20261206/runs/1796500388341-18688/verification.json>)。当前结论优先，下方旧状态段按历史记录阅读；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase4-engineering-complete-20261206 -->
## 当前阶段4验收 · 2026-12-06（Asia/Shanghai）

状态：阶段4前端工程化与本阶段验收完成；阶段5尚未启动。

### 阶段4决策与下一阶段

本轮保留原生多页技术栈，窄改10份HTML和5份旧JS，新增4份共用JS；其余35份旧生产源（含23份CSS、模型和Store）摘要保持原样。当前冻结54份生产文件。

页面控制器负责界面事件，共用服务负责保存门与错误合同，既有模型和Store保留业务投影及本地状态职责；API边界只预留显式启用后的同源`/api/v1/`请求。下一阶段按既定目标审计并建设Node/TypeScript、Fastify、PostgreSQL/Prisma及认证、会话、表达等真实后台模块，阶段5尚未启动。

### 每阶段八文档维护

每轮先冻结文件清单与备份，完成源码及分组验证，再同步全部八份文档。统一状态保存于[阶段清单](<qa/project-stage-status.json>)；[文档门](<qa/check-project-docs.cjs>)以递归清单覆盖嵌套JS，按配置绑定本阶段54份生产源及真实验收原件，移除新增状态段后逐字节核对历史正文。

新阶段必须使用新的文档快照目录，先执行`snapshot`，同步后执行`check`和一次性`seal`；保留旧失败、旧原件及旧封存，不覆盖同名排他写入产物。

[本轮源码与证据核验](<qa/phase4-engineering-20261206/verification-final.json>)、[原生原件核验](<qa/phase4-native-records/c3d89df2-1b68-4c3f-90d5-48f80c179e40/disk-verification.json>)及[独立只读审查](<qa/phase4-engineering-20261206/INDEPENDENT_REVIEW.md>)。

本节为当前结论，下方既有状态段按历史记录阅读。每阶段同步八文档的维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase3-native-complete-20261206 -->
## 当前阶段验收闭合 · 2026-12-06（Asia/Shanghai）

状态：阶段3实现与本阶段验收完成；阶段4尚未启动。

### 阶段交付点与下一步

阶段3的原生键盘剩余项由[独立原件核验](<qa/phase3-native-records/db6f431b-e936-4c94-ba32-fdfe49360a87/disk-verification.json>)闭合，本轮完成该阶段证据收尾。阶段4仍未开始；下一轮先按既定总计划明确阶段4范围与验收合同，再实施，不自动迁移框架或接入真实AI。隐私专项的遗留审计项继续保留。

### 八份文档维护继续执行

每个后续阶段依次：冻结实际生产文件与证据 → 更新阶段状态、证据字段映射和新的快照目录 → 为八份文档建立独立原件备份 → 各写相关变化或明确无变化 → 执行文档check → 用新文件名seal。当前使用[独立原件核验](<qa/phase3-native-records/db6f431b-e936-4c94-ba32-fdfe49360a87/disk-verification.json>)的passed/planned/nativeKeyboardAccepted字段；历史浏览器记录中的nativeKeyboardAccepted=false仍表示当时捕获时的边界。

本次新快照位于[文档基线](<qa/docs-native-complete-20261206/baseline.json>)。旧快照和首败记录均保留。

本轮只补齐阶段3原生输入证据；50份生产文件与冻结基线逐一一致。旧轮次的9项部分成功、422检查点、缺失事件与后续0项轮次原样保留，未拼接进入本轮12项。以下旧状态和人工接续步骤均按当时历史记录阅读，当前状态以本节为准。

后续仍逐阶段同步全部八份文档，并经[文档核验入口](<qa/check-project-docs.cjs>)检查。规则见[技术路线](<TECHNICAL_ROADMAP.md>)，统一状态见[阶段状态清单](<qa/project-stage-status.json>)。
<!-- /echozone-status -->

<!-- echozone-status:phase3-docsync-20261206 -->
## 当前路线与阶段文档合同 · 2026-12-06（Asia/Shanghai）

状态：阶段3实现完成；完整验收待补；阶段4尚未启动。

### 现状与下一步

阶段0已有审计，阶段1视觉与自适应、阶段2动效控制已分别交付限定证据；阶段3核心交互实现与功能/布局回归已交付，完整原生键盘保留待补。当前是10 HTML、17生产JS、23 CSS的原生静态多页产品。没有产品后端、认证、数据库、真实AI、构建配置或框架迁移。

阶段3先按[键盘接续说明](<qa/phase3-core/KEYBOARD_ACCEPTANCE.md>)补齐同一轮次的真实事件及独立验证；不合并旧9项、新轮次0项和参数诊断。用户要求的文档同步与其余独立核验可以继续，不把未完成输入验收标为通过。

阶段4的准备决策是优先保留已能运行的原生技术栈，梳理页面入口、共享模型、授权存储、视图及错误/空态职责；先建立[新旧功能映射](<FUNCTION_MATRIX.md>)和回归入口，再做局部抽离。Vite、React、TypeScript在下方属于历史建议，不是已批准或已执行的整栈迁移。先解决实际维护问题，再据证据决定是否提交迁移方案。

后端、真实AI、认证、数据库和隐私专项按总目标后续阶段建设。尤其要保留候选生成与长期认知写入分离、用户明确确认、原话逐字依据、授权撤回与删除合同；前端不直接持有或调用模型凭据。

### 每阶段必须同步的八份文档

| 文档 | 每次收尾至少核对的内容 |
|---|---|
| [CORE_INTERACTIONS.md](<CORE_INTERACTIONS.md>) | 用户路径、状态、确认/否决、原话/修订及保存语义 |
| [DESIGN_SYSTEM.md](<DESIGN_SYSTEM.md>) | 变量、三空间、布局、焦点、响应式及实际截图 |
| [MOTION_SYSTEM.md](<MOTION_SYSTEM.md>) | 动效入口、暂停/跳过/减少动态效果和输入保存独立性 |
| [PROJECT_AUDIT.md](<PROJECT_AUDIT.md>) | 架构、实现/缺失、风险与本阶段增量 |
| [PROJECT_AUDIT_APPENDIX_A.md](<PROJECT_AUDIT_APPENDIX_A.md>) | 画面与日志的原件、摘要、失败和采集限制 |
| [PROJECT_AUDIT_REVALIDATION.md](<PROJECT_AUDIT_REVALIDATION.md>) | 实际命令、结果、首败、修补与未验项 |
| [TECHNICAL_ROADMAP.md](<TECHNICAL_ROADMAP.md>) | 当前阶段、下一阶段门槛、决策与依赖 |
| [FUNCTION_MATRIX.md](<FUNCTION_MATRIX.md>) | 需求到入口、源码、行为、测试和遗留的对应关系 |

八份都要复核；无相关实现变化的文档也记录“已复核、无变化”及依据，避免只更新时间而内容失真。历史审计、原始失败和旧计数按时点保留，新结论置于当前区块，不覆盖原件。

### 同步、验证、归档的固定顺序

1. 读取本阶段产品改动和实际回执，更新[阶段状态清单](<qa/project-stage-status.json>)中的阶段、日期、修订号、验收状态、证据与备份目录。在状态清单中指定本阶段生产基线与验收原件字段映射，保留旧阶段快照；不可继续引用已过时的源码摘要。
2. 使用[文档检查器](<qa/check-project-docs.cjs>)的snapshot模式，在新的QA目录保存八份原文与生产清单。原有baseline或verification存在时不覆盖。
3. 逐份写本阶段变化、对应证据、未完成事项与下一步；全部携带相同修订标记与阶段状态。阶段3当前统一修订为phase3-docsync-20261206。
4. 运行`node qa/check-project-docs.cjs check`。当前检查器验证八份同步、当前区块链接、历史正文可还原及50份生产源码一致；生产基线、文件数量及当前键盘验收由状态清单与指定原件核对；历史终版回执仍按原采集时点保留。更换证据结构时更新字段映射，不改写旧证据。
5. 检查通过后用seal模式在本阶段新目录保存回执；同阶段复核修订可指定新的JSON文件名，已有回执不覆盖。之后可重复check只读复核。文档门槛通过只代表文档与证据一致，不代替产品测试、完整阶段验收或整个V2.0完成。

本次修改前快照见[八份原文与源码基线](<qa/docs-sync-20261206/baseline.json>)。回滚前先核对当前文档，再按基线恢复对应before副本。以下2026-12-04迁移成本、旧行号与技术建议保留为历史评估，不作为当前代码统计或默认迁移许可。
<!-- /echozone-status -->
## ECHOZONE / 此间 — 技术迁移路线

| 项 | 值 |
|---|---|
| 依据 | `PROJECT_AUDIT.md` + `FUNCTION_MATRIX.md` 的实测结论 |
| 日期 | 2026-12-04 |
| 状态 | 方案待确认。**未执行任何迁移** |

---

## 1. 起点：现状的准确描述

| 维度 | 实际 |
|---|---|
| 代码量 | 10 HTML + 17 CSS（4,518 行）+ 16 JS（3,821 行） |
| 依赖 | 0 |
| 构建 | 无 |
| 后端 | 无 |
| 数据库 | 无 |
| 认证 | 无 |
| AI | 5 条固定语料 + 关键词匹配 |
| 部署 | 静态文件 |

**这不是一个需要"修 bug"的项目，而是一个需要"长出后端"的项目。** 前端的交互模型、数据语义、可信度分层都是对的；缺的是服务端、模型能力和多用户。

---

## 2. 迁移成本实测（决定路线的关键数据）

对 16 个 JS 文件逐个统计 DOM 耦合方式：

| 文件 | 行数 | `document.*` 直接调用 | `root.querySelector`（注入式） | 判定 |
|---|---|---|---|---|
| `store.js` | 251 | 0 | 0 | **纯逻辑，可直接移植** |
| `corpus.js` | 324 | 0 | 0 | **纯逻辑，可直接移植** |
| `app.js` | 253 | 0 | 0 | **纯逻辑，可直接移植** |
| `reveal.js` | 451 | 0 | 7 | **注入 root，可改造为组件** |
| `echo.js` | 319 | 0 | 7 | **注入 root，可改造为组件** |
| `home.js` | 217 | 10 | 0 | 强 DOM 耦合，需重写 |
| `journal.js` | 324 | 5 | 0 | 强 DOM 耦合，需重写 |
| `terrain.js` | 327 | 4 | 0 | 强 DOM 耦合，需重写 |
| `jury.js` | 297 | 4 | 0 | 强 DOM 耦合，需重写 |
| `listen.js` | 174 | 4 | 0 | 强 DOM 耦合，需重写 |
| `reflection.js` | 188 | 4 | 0 | 强 DOM 耦合，需重写 |
| `settings.js` | 121 | 4 | 0 | 强 DOM 耦合，需重写 |
| `discover.js` | 180 | 1 | 0 | 强 DOM 耦合，需重写 |
| `lab.js` | 195 | 1 | 0 | 强 DOM 耦合，需重写 |
| `nav.js` | 123 | 7 | 0 | 强 DOM 耦合，需重写 |
| `landing.js` | 77 | 5 | 0 | 强 DOM 耦合，需重写 |

**关键发现：核心引擎已经具备可移植性。**

`reveal.js` 与 `echo.js` 从不调用 `document.*`，全部通过构造时注入的 `root` 元素操作——这正是组件化的前提。加上 `store.js` / `corpus.js` / `app.js` 三个零 DOM 依赖文件，**1,598 行（占总 JS 41.8%）可以原样移植，不需要理解就能搬走。**

其余 2,223 行（58.2%）是页面控制器，职责是"把引擎挂到 DOM 上"，恰恰是组件化后由框架接管的部分。**所以迁移的工作量集中在这 2,223 行的重写，而非全量重写。**

CSS 侧同理：`tokens.css`（155 行）+ `base.css`（299）+ `components.css`（614）= 1,068 行是完整的资产，与具体页面无关，可整体移植。

文案量：JS 内中文 9,518 字符，CSS 内 808 字符。若做 i18n 抽离，这是需要搬的字符串总量。

---

## 3. 技术栈建议

### 3.1 前端

| 选择 | 理由 |
|---|---|
| **Vite** | 计划书推荐。当前零构建的最大代价是「无依赖声明」——`landing.html` 漏载 `reveal.js` 导致阶段表空白这类问题只能靠人工发现 |
| **React + TypeScript** | 计划书推荐。真正的收益不是 React 本身，而是 TS 能锁住「五档反馈」这类核心枚举（现在硬编码在三处：`reveal.js:270`、`jury.js:134`、`journal.js:20`） |
| **不使用 UI 组件库** | 现有设计系统是自成体系的，引入 Tailwind/Antd 会破坏它 |

### 3.2 后端

计划书建议 Node + TS + Fastify + PostgreSQL + Prisma。**这个建议在技术上是合理的，但需要指出一个迁移风险：**

现有数据层 `store.js` 是**同步内存操作 + JSON 序列化**（251 行，零异步）。迁移到 PostgreSQL + Prisma 后，所有数据操作变成异步。`store.js` 的 8 个公开方法（`addEntry` / `updateEntry` / `removeEntry` / `addCard` / `removeCard` / `addFold` / `wipe` / `setConsent`）**全部要改成 Promise**，所有调用点都要加 `await`。

这不是障碍，但必须预期：**`store.js` 虽然"零 DOM 依赖可移植"，但接口签名一定会变。** 直接搬运会拿到一个编译不过的文件。正确做法是搬**数据结构与业务规则**（哪些字段、什么条件下才落盘、关闭即删的语义），重写实现。

### 3.3 数据库

使用 PostgreSQL 而非沿用 SQLite 的理由：需要多用户并发写、需要行级权限。

计划书附件给出的 18 张表结构与产品语义高度吻合，建议采纳，仅作两点补充：

**补充 1：`evidence_spans` 的偏移量必须约定编码。**

计划书已指出这点（"统一采用 UTF-16 或明确约定的 Unicode 索引体系"）。当前项目**完全没有偏移量概念**，只有整句回显，所以这不构成"迁移bug"，而是全新实现。建议：

- 数据库存 **UTF-16 code unit 偏移**（与 JavaScript `String.length` 一致，前端 `slice()` 可直接用）
- Python 侧计算偏移需先 `s.encode('utf-16-le')` 长度除以 2，不能直接用 `len(s)`
- 中文、emoji（代理对）在两种计数下都不同，必须有单元测试覆盖
- 存冗余 `quote` 字段，读取时校验 `content[start:end] === quote`，不一致则丢弃该证据（防止原话被编辑后偏移失效）

**补充 2：`deletion_jobs` 表应记录「删除了什么」，而非只记录「删过」。**

当前实测发现的最严重问题就是删除不完整（sessionStorage 草稿残留）。云端版必须能做到"证明删干净了"，建议该表记录每次删除覆盖的表名与行数，作为可审计凭证。

---

## 4. 迁移次序

原则：**每个阶段结束时产品都必须是可运行的**，不允许出现"迁移到一半打不开"的状态。

### 阶段 A：先修隐私缺陷（0.5 天，不依赖任何新架构）

在动架构之前先堵住 `PROJECT_AUDIT.md §7.1` 的 P0 缺陷，否则后面的迁移会把它带进新系统。

| 动作 | 文件 |
|---|---|
| 草稿纳入授权或改为内存 + 单页内切换 | `listen.js:146-148` |
| 消费后清理草稿 | `reflection.js:181` 读取后 `removeItem` |
| `wipe()` 覆盖 sessionStorage | `store.js:218-228` |
| 设置页统计覆盖 sessionStorage | `settings.js:19-25` |
| 自检脚本正则扩至 sessionStorage | `qa/audit.js` 第 7 项 |

这一阶段**不改变任何视觉与交互**，纯粹修复。风险低，收益是解除一条与核心承诺冲突的缺陷。

### 阶段 B：设计系统整理（计划书阶段 1）

| 动作 | 说明 |
|---|---|
| 建 `src/design/` 五文件 | `tokens` / `typography` / `themes` / `motion` / `layout` |
| 修 8 组低对比度 | 见 `PROJECT_AUDIT.md §6.1`。关键：品牌色 `#A65D50` 保留用于装饰与大字，10–12px 小字换加深一档的派生色；placeholder 独立一档 |
| 标签色进 token | `.tag--fact` / `.tag--feel` 当前硬编码且双空间都不达标，改为按空间提供两套 ≥4.5:1 的值 |
| 补四页标题层级 | `listen` / `reflection` / `explore` / `journal` 把 `.index` 承担的章节标题改为真实 `h2`/`h3`，视觉不变、语义修正 |
| 落地页与镜像页行长 | 73 / 66 字收至 `--measure` |

此阶段仍不引入构建工具，纯 CSS 整理。首页作为视觉样板先行，符合计划书第三章要求。

### 阶段 C：引入构建（计划书阶段 2–4）

| 动作 | 说明 |
|---|---|
| Vite 初始化 | 保留现有 10 个 HTML 为多页入口，逐页迁移，不一次性重写 |
| 先迁三个零耦合文件 | `store.js` / `corpus.js` / `app.js` → TS，行为不变。这一步能立刻拿到类型检查收益 |
| 引擎组件化 | `reveal.js` / `echo.js` 已有 root 注入，改为 `<ThoughtReveal>` / `<EchoField>` 组件，逻辑基本照搬 |
| 页面控制器重写 | 2,223 行，按 `features/` 拆分。这是主要工作量 |
| CSS 迁移 | 1,068 行资产文件直接搬，其余按页面拆分到组件 |

**关键约束（计划书第十三章第 6 条）：不允许为了让构建通过而删除核心功能。** 因此不采用"重写一遍再看效果"的方式，而是逐页替换：新页面与旧页面并存，验证通过后下线旧页。

### 阶段 D：后端与 AI（计划书阶段 5–7）

这是**唯一无法增量进行**的部分——后端必须成块出现。

| 顺序 | 模块 | 理由 |
|---|---|---|
| 1 | `auth` + `users` + `sessions` | 一切权限的前提 |
| 2 | `expressions` + `reflections` | 原话与分析分离的数据地基 |
| 3 | `ai` 服务（Provider 适配层 + Schema 校验 + 证据校验） | 计划书第八章的 8 步链路 |
| 4 | `consent` + `export` + 删除任务 | 计划书第七章要求，且必须覆盖缓存 |
| 5 | `echo` + `journal` + `terrain` + `time-folds` | 读取前四步的数据 |
| 6 | `discover` + `safety` | 内容与安全兜底 |

**AI 服务的关键设计**（计划书第八章）：

- 模型输出**一律不可信**。必须过 JSON Schema，再逐条校验 `evidence.quote` 是否真的存在于原话中，不匹配就丢弃该条推测而不是修正它
- 模型**不得**直接写 `journal_entries` 或任何"长期认知"表，只能写 `reflections`（待确认态）
- 用户确认是唯一能让推测进入长期档案的路径

### 阶段 E：本地/云端双模式（计划书第九章）

当前是纯本地模式。计划书要求本地与云端并存，这带来一个必须现在想清楚的架构问题：

**同一份数据在两个地方，谁是权威？**

建议：**本地为默认，云端为显式选择。** 用户主动开启云端后，采用"本地写入 → 后台同步 → 云端确认"的流程，冲突时以 `updatedAt` 较新者为准，但**删除永远优先于更新**（删掉的不能被另一端的旧副本复活——这正是当前 `store.js` 已经处理对的语义，应延续到云端）。

### 阶段 F：功能扩展（计划书阶段 8）

严格按计划书"不要同时开发所有功能"。第二批的语音、版本史、主题地图、未来信件，第三批的多模型、跨设备，都必须等第一批稳定。

---

## 5. 前后端接口设计建议

计划书附件给出的 18 个端点基本可用，但基于现有代码的实际结构，有三处需要调整：

**调整 1：`POST /reflections` 与 `POST /expressions` 的关系**

当前 `reveal.js` 的 `load(text)` 是一次性注入全部七阶段数据（因为语料是固定的）。真实模型下，七阶段应分阶段产出（阶段 04 的模式推测需要阶段 03 的分层结果）。建议：

```
POST /reflections            → 返回 reflectionId + 阶段 01-03 结果（同步，快）
GET  /reflections/:id/stages/4-7  → 返回后续阶段（可能异步，需轮询或 SSE）
```

否则用户要等模型把七阶段全部想完才能看到第一屏，这违背"不阻塞输入"的要求。

**调整 2：`PATCH /reflections/:id/confirmations` 需要支持批量与部分更新**

当前五档反馈是按 `hypotheses` 索引存储的（`verdicts: {0:'agree', 1:'no'}`）。真实场景用户会分多次确认。建议该端点接受数组，每条含 `reflectionId` + `hypothesisIndex` + `decision` + 可选 `userRevision`。

**调整 3：`DELETE /account/data` 必须返回删除凭证**

当前 `wipe()` 返回 void，用户无法验证。建议返回 `{deletionJobId, tables: {table: rowsDeleted}, completedAt}`，并在 `deletion_jobs` 表留档。

---

## 6. 风险与前置决策

### 6.1 必须在开工前确定的三件事

| # | 决策 | 为什么不能边做边定 |
|---|---|---|
| 1 | **群体/公开功能是否保留** | 计划书第十章第三批提到"经过明确授权的主题共创"，但产品定位是"私人认知空间"。若要做公开，`consent` 模型要重新设计（当前 `anonymous` 是硬性拒绝的） |
| 2 | **AI 供应商** | 影响 Provider 适配层的错误处理、费率、内容策略。计划书要求多模型适配，第一个供应商的选择会固化接口形状 |
| 3 | **国产化/私有部署要求** | 若赛题或评审要求本地部署，Ollama 类方案优于云 API；若要求云端，需要考虑数据出境与合规。**这条直接决定阶段 D 的架构** |

### 6.2 已知风险

| 风险 | 影响 | 缓解 |
|---|---|---|
| 模型输出不稳定导致七阶段经常失败 | 核心交互不可用 | 必须做降级：模型失败时给出"这次没看清，要不要重试"而非空白。当前演示语料永远不会失败，真实接入后会暴露这个空白 |
| 证据偏移在中文/emoji 上错位 | 追溯功能失效，且是静默失效 | 存冗余 `quote` 并校验；单元测试必须覆盖中文、emoji |
| 迁移期新旧并存导致数据分裂 | 用户在旧页存的数据在新页看不到 | 阶段 C 期间必须做一次性数据迁移脚本，把 `echozone.v2` 的 JSON 灌入新结构 |
| 视觉回归 | 计划书的核心是"视觉优先" | 每个迁移页必须与旧页并排比对。截图能力已修复（见 `qa/shoot.js`），可脚本化生成基线截图做比对 |

### 6.3 本环境的能力缺口（如实说明）

| 缺口 | 后果 |
|---|---|
| 截图接口曾协议级失败 | **已修复**：根因是 `setViewportSize()` 后的首次 `Page.captureScreenshot` 必失败。已交付 `qa/shoot.js`（内置合成唤醒 + 每张新建 page + 3 次重试），实测 20/20 成功。计划书第三章要求的四页截图可正常交付 |
| 无真机 | 移动端仅能做视口模拟 |
| 无屏幕阅读器 | 无障碍只能做静态语义分析，无法实跑验证 |

---

## 7. 工作量估算（基于实测代码量）

| 阶段 | 内容 | 估算 |
|---|---|---|
| A | 隐私缺陷修复 | 0.5 天 |
| B | 设计系统整理（含对比度、标题层级、行长） | 2–3 天 |
| C | 构建引入 + 3 个零耦合文件 TS 化 | 1–2 天 |
| C | 引擎组件化（reveal / echo） | 2–3 天 |
| C | 页面控制器重写（2,223 行 / 8 个页面） | 5–7 天 |
| D | 后端地基（auth + expressions + reflections） | 4–5 天 |
| D | AI 服务（Provider + Schema + 证据校验） | 3–4 天 |
| D | consent + export + 删除 | 2 天 |
| E | 本地/云端双模式 + 数据迁移脚本 | 3–4 天 |
| F | 功能扩展（第一批剩余 + 第二批） | 依范围另计 |

**阶段 A–D 合计约 20–30 个工作日。** 这是按现有代码量与实测耦合度估算的，不含需求变更与调试返工。

---

## 8. 建议的下一步

按计划书第十三章第 1 条「一次只处理一个明确的开发阶段」，建议：

1. 你先确认本审计的三份报告结论
2. 确认 §6.1 的三项前置决策
3. 我从**阶段 A（隐私缺陷修复）** 开始，因为它是唯一"越早修越省事"的项——拖到后端建好再修，就要同时改两套代码

阶段 A 完成后的提交物将是：实现说明、修改文件列表、测试结果、未完成问题、下一阶段建议，符合计划书第十三章要求。
