# PROJECT_AUDIT.md

<!-- echozone-status:phase5-session-create-core-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人原话读取与显式云保存授权的表达会话创建事务核心已验证，创建HTTP接口、真实数据库、内容写入和浏览器仍待完成；阶段6尚未启动。

新增sessions/create-types.ts、create-service.ts及独立核心测试。复用认证、授权投影和会话元数据投影；表达会话与认证会话分开，创建不含原话或AI结果。

本轮实测：表达会话创建核心 45/45；全部既有后端回归 1912/1912；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-create-core-20261207/SCOPE.md>)、[说明](<qa/phase5-session-create-core-20261207/README.md>)、[校验原件](<qa/phase5-session-create-core-20261207/verification.json>)、[独立复核](<qa/phase5-session-create-core-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-expressions-read-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人原话、表达会话及账户资料只读GET、显式认证和既有授权边界已验证，内容写入、注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

新增expressions独立类型、服务、仓储、Schema与路由；SELECT同时限定表达ID与认证owner，JOIN同owner父会话。原话与AI分析保持分离，无内容写入。

本轮实测：原始表达HTTP/服务 40/40；原始表达仓储 35/35；全部既有后端回归 1837/1837；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-expressions-read-20261207/SCOPE.md>)、[说明](<qa/phase5-expressions-read-20261207/README.md>)、[校验原件](<qa/phase5-expressions-read-20261207/verification.json>)、[独立复核](<qa/phase5-expressions-read-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-sessions-read-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人表达会话与账户资料GET、显式会话认证及既有授权边界已验证，内容写入、注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

新增sessions独立类型、服务、仓储、Schema与路由；参数化SELECT同时限定资源ID和认证owner。该sessions表是表达容器，与auth_sessions认证会话分离；无内容写入。

本轮实测：表达会话HTTP/服务 43/43；表达会话仓储 38/38；全部既有后端回归 1756/1756；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-sessions-read-20261207/SCOPE.md>)、[说明](<qa/phase5-sessions-read-20261207/README.md>)、[校验原件](<qa/phase5-sessions-read-20261207/verification.json>)、[独立复核](<qa/phase5-sessions-read-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-users-self-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人账户资料GET、显式会话HTTP与既有授权边界已验证，注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

新增users独立类型、服务、仓储、Schema和路由，静态参数化SELECT仅查当前主体的ID与时间；复用现有资源关闭/idle约束及会话复核，不选择口令或用户名。

本轮实测：本人资料HTTP/服务 62/62；用户仓储 47/47；全部既有后端回归 1647/1647；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-users-self-20261207/SCOPE.md>)、[说明](<qa/phase5-users-self-20261207/README.md>)、[校验原件](<qa/phase5-users-self-20261207/verification.json>)、[独立复核](<qa/phase5-users-self-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-login-http-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；显式账号ID/密码会话HTTP及共享准入已验证，注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

生产组合层新增显式sessionLogin配置与会话仓储能力，单个issuer复用一个准入门；复用现有关闭/idle约束、条件写入及实际密码/令牌实现。真实SQL、注册和浏览器运输待验。

本轮实测：会话HTTP 47/47；登录服务 31/31；全部既有后端回归 1569/1569；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-login-http-20261207/SCOPE.md>)、[说明](<qa/phase5-session-login-http-20261207/README.md>)、[校验原件](<qa/phase5-session-login-http-20261207/verification.json>)、[独立复核](<qa/phase5-session-login-http-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-auth-admission-20261206 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；内部认证准入预算与固定429投影已验证，公开登录接线及真实数据库仍待完成；阶段6尚未启动。

单进程共享门同时限制活动工作与窗口准入数，跨窗保留活动工作，异常/thenable均释放名额；真实Fastify测试路由投影429，不宣称生产登录或分布式限流。

本轮实测：准入组合 8/8；准入边界 84/84；全部既有后端回归 1477/1477；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-auth-admission-20261206/SCOPE.md>)、[说明](<qa/phase5-auth-admission-20261206/README.md>)、[校验原件](<qa/phase5-auth-admission-20261206/verification.json>)、[独立复核](<qa/phase5-auth-admission-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-issuance-core-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；密码校验后的内部会话签发核心已验证，登录HTTP与真实数据库仍待完成；阶段6尚未启动。

新增固定参数化凭据读取及条件INSERT...SELECT，重新匹配用户ID、原哈希与未停用快照；严格返回行、统一401及无重试已覆盖，真实数据库并发仍待验。

本轮实测：签发核心 89/89；签发仓储 49/49；全部既有后端回归 1339/1339；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-issuance-core-20261206/SCOPE.md>)、[说明](<qa/phase5-session-issuance-core-20261206/README.md>)、[校验原件](<qa/phase5-session-issuance-core-20261206/verification.json>)、[独立复核](<qa/phase5-session-issuance-core-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-revocation-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；当前认证会话DELETE注销与受控数据库资源接线已验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

单条参数化UPDATE绑定当前session/user/tokenDigest与新时间，核对用户未停用及会话有效；严格RETURNING、0行401、统一错误与关闭/空闲故障门已覆盖。真实锁等待、并发撤回和持久化待验。

本轮实测：注销服务与HTTP 45/45；注销仓储 42/42；全部既有后端回归 1252/1252；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-revocation-20261206/SCOPE.md>)、[说明](<qa/phase5-session-revocation-20261206/README.md>)、[校验原件](<qa/phase5-session-revocation-20261206/verification.json>)、[独立复核](<qa/phase5-session-revocation-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-database-composition-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；显式本机QA配置、真实pg资源构造与Fastify组合生命周期已验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

严格本机QA配置、秘密不可枚举且显式传入驱动、资源关闭幂等、空闲故障后阻止新操作及真实Fastify组合已覆盖；合成Pool故障和查询测试不代表真实PostgreSQL执行。

本轮实测：配置与Fastify组合 70/70；资源生命周期 52/52；全部既有后端回归 1130/1130；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。默认真实驱动与合成查询边界分别标记。

本轮证据：[范围](<qa/phase5-database-composition-20261206/SCOPE.md>)、[说明](<qa/phase5-database-composition-20261206/README.md>)、[校验原件](<qa/phase5-database-composition-20261206/verification.json>)、[独立复核](<qa/phase5-database-composition-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-put-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；授权PUT已接入真实Fastify并通过显式合成数据边界验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

真实Fastify→严格Schema→身份校验→既有授权事务核心→既有SQL适配器的HTTP链路已覆盖；Pool/client为明确合成脚本，不构成真实PostgreSQL迁移、锁、并发撤回或持久化验收。

本轮实测：授权PUT HTTP 100/100；全部既有后端回归 1030/1030；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-put-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-put-20261206/README.md>)、[校验原件](<qa/phase5-consent-put-20261206/verification.json>)、[独立复核](<qa/phase5-consent-put-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-write-core-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；授权修改事务核心与追加SQL适配的有限验证已通过，PUT、真实数据库与完整后端仍待完成；阶段6尚未启动。

同一显式client负责事务、owner和session锁、现有严校验reader及参数化INSERT；异常尝试回滚并释放。测试Pool/client均为合成，未验证真实PostgreSQL锁、并发或持久化。

本轮实测：事务核心 19/19；SQL事务适配合同 26/26；全部既有后端回归 985/985；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-write-core-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-write-core-20261206/README.md>)、[校验原件](<qa/phase5-consent-write-core-20261206/verification.json>)、[独立复核](<qa/phase5-consent-write-core-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-read-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；独立授权状态读取入口及本轮类型与回归测试已验证，真实数据库和完整后端仍待完成；阶段6尚未启动。

真实Fastify路由通过显式ConsentReader接入；固定参数SELECT按服务端owner及scope最高sequence读取。会话与SQL结果为明示合成夹具；本轮未连接PostgreSQL、执行SQL、监听端口或实现PUT授权写入。

本轮实测：授权HTTP/服务 57/57；授权SQL读取合同 22/22；全部既有后端回归 906/906；各组失败/跳过/取消均为0。Node v24.23.0及TypeScript 6.0.3真实类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-read-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-read-20261206/README.md>)、[校验原件](<qa/phase5-consent-read-20261206/verification.json>)、[独立复核](<qa/phase5-consent-read-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-http-boundary-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；真实Fastify身份读取边界及本轮类型与回归测试已验证，数据库集成和完整后端仍待完成；阶段6尚未启动。

HTTP测试实际运行已安装的Fastify 5.12.8；注入请求经过真实路由、schema及错误处理。身份行和SQL返回采用明确的合成夹具，未据此宣称PostgreSQL或完整认证后端已经验收。

本轮实测：HTTP 50/50；会话仓储合同 174/174；既有领域回归 682/682；各组失败/跳过/取消均为0。Node v24.23.0及TypeScript 6.0.3真实类型检查通过。

执行边界：复用已有隔离依赖；本轮无安装、数据库连接、真实SQL、Docker启动、镜像拉取、端口监听或真实用户数据。有限Node接口探针不等同操作系统级网络隔离。

本轮证据：[范围](<qa/phase5-http-boundary-20261206/SCOPE.md>)、[说明](<qa/phase5-http-boundary-20261206/README.md>)、[校验原件](<qa/phase5-http-boundary-20261206/verification.json>)、[独立复核](<qa/phase5-http-boundary-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-image-manifest-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；镜像清单离线守卫已验证，公开清单读取仍待完成，真实数据库及HTTP尚待实施；阶段6尚未启动。

实际范围为公开Registry元数据采集、原始字节摘要比对和有限负例测试；不据此宣称数据库、迁移或HTTP已完成。

本轮公开Registry读取未完成；首个实际失败及已取得的公开字节按原样保留，没有把离线合成清单当成真实镜像身份。

本轮实测：清单守卫318/318，失败/跳过/取消均为0；66份生产源及原4份测试不变。

执行边界：未启动Docker/容器、拉取镜像层、创建QA密码、连接数据库、执行SQL/迁移或实现HTTP；数据库执行就绪保持false。

本轮证据：[范围](<qa/phase5-image-manifest-20261206/SCOPE.md>)、[说明](<qa/phase5-image-manifest-20261206/README.md>)、[校验原件](<qa/phase5-image-manifest-20261206/verification.json>)、[独立复核](<qa/phase5-image-manifest-20261206/INDEPENDENT_REVIEW.md>)。后续具体动作沿用[操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-database-preflight-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离运行环境与真实类型检查已完成，本轮完成Compose只读配置预检；真实数据库和HTTP仍待执行，阶段6尚未启动。

本轮实际调用本机Compose CLI解析既有数据库方案，并以独立正负例检查规范化目标；未启动服务、拉取镜像、连接数据库或执行迁移。

本轮实测：Compose v5.8.1版本与config原生退出0；独立目标检查195/195，失败/跳过/取消均为0；生产66份及原4份测试不变。

执行边界：全零合成镜像digest及无凭据夹具仅供配置解析，真实镜像仍未验证，数据库执行就绪为false。未启动Docker/容器、拉取镜像、创建真实密码、连接数据库、执行SQL/迁移或实现HTTP；M-01真实数据库闭环仍开放。

本轮证据：[范围](<qa/phase5-database-preflight-20261206/SCOPE.md>)、[说明](<qa/phase5-database-preflight-20261206/README.md>)、[原生与测试绑定](<qa/phase5-database-preflight-20261206/verification.json>)、[后续操作清单](<qa/phase5-database-preflight-20261206/operation-plan.json>)、[独立复核](<qa/phase5-database-preflight-20261206/INDEPENDENT_REVIEW.md>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-runtime-execution-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离Node、固定依赖、真实类型检查与Prisma只读校验已完成，真实数据库和HTTP接线仍待实施；阶段6尚未启动。

审计更新：隔离运行环境与依赖已真实安装，TypeScript 6.0.3已实际检查生产领域源，Prisma 7.10.1已只读验证BIGINT建议schema。候选仍未成为数据库迁移，真实数据库、HTTP与AI服务仍待实施。

本轮运行环境：项目内Node v24.23.0；8项固定直接依赖已安装并核对锁版本，npm ls --all --json原生退出0。该检查未证明所有传递依赖节点逐项恒等。

本轮实测：TypeScript真实类型检查exit 0；领域回归682/682，BIGINT建议40/40，原模型32/32，各组无失败、跳过或取消。Prisma首次check因缺引擎触发TLS调用而exit 1，原件保留；独立引擎准备后单项只读校验exit 0，生产66份与原4份测试未变。

执行边界：Node接口探针只覆盖列出的JavaScript接口，成功复验观测到0次阻断，未验证操作系统网络隔离或全部DNS接口。未连接数据库、执行SQL/迁移、生成客户端、启动容器或实现HTTP；M-01尚未真实数据库闭环。

本轮证据：[范围](<qa/phase5-runtime-execution-20261206/SCOPE.md>)、[实现与结果](<qa/phase5-runtime-execution-20261206/README.md>)、[原始运行与绑定](<qa/phase5-runtime-execution-20261206/verification.json>)、[初轮审查](<qa/phase5-runtime-execution-20261206/REVIEW_ROUND1.json>)、[独立复核](<qa/phase5-runtime-execution-20261206/INDEPENDENT_REVIEW.md>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-runtime-plan-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离运行环境与数据库方案已完成离线核验，安装与真实数据库、HTTP接线仍待执行；阶段6尚未启动。

本轮补齐真实接线前的可审核环境方案：Docker客户端存在，但一次只读查询未连接到服务端；编译器与PostgreSQL命令未在PATH发现，不据此判定全机安装状态。公开元数据、候选配置和实际安装结果分开登记。

本轮实测：方案限定检查 18/18；integer-boundary 340/340；auth-regression 225/225；foundation-regression 117/117；derived-candidate 40/40；old-model-regression 32/32。五组均无失败、跳过或取消；66份生产源未变，回归运行时为 v25.1.0，隔离推荐Node尚未运行。

执行边界：依赖安装、真实类型编译、Prisma/SQL/Compose、数据库连接、HTTP和新前端响应式验收均未执行。原有阶段4浏览器和键盘记录只保留历史身份。

本轮证据：[范围](<qa/PHASE5_RUNTIME_PLAN_SCOPE.md>)、[环境方案](<qa/phase5-runtime-plan-20261206/README.md>)、[运行与快照](<qa/phase5-runtime-plan-20261206/runs/1796524661729-15420/verification.json>)、[独立审查](<qa/phase5-runtime-plan-20261206/INDEPENDENT_REVIEW.md>)。下方旧文保留为历史，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-integer-boundary-20261206 -->
## 当前阶段5整数衔接 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；整数转换及BIGINT建议候选已通过有限离线验证，真实数据库与HTTP仍待建设；阶段6尚未启动。

### 本轮补充审计

旧INTEGER候选与领域安全整数范围差异M-01保留。新增四个严格转换函数和隔离BIGINT建议副本，不选择生产迁移，不改变原领域上界。副本仅五类版本改类型及增加上界CHECK，旧候选、旧测试和旧失败均保留。

本轮原生运行按独立组计数：integer-boundary 340/340；auth-regression 225/225；foundation-regression 117/117；derived-candidate 40/40；old-model-regression 32/32。各组均exit 0且无跳过。新候选结构断言282项；66份当前生产源绑定前后摘要，原65份及三份旧后台测试保持不变。

本轮没有安装依赖、运行Prisma CLI、执行SQL、连接或迁移数据库、完成tsc编译、部署HTTP或接入真实AI。Node原生去类型执行不代替TypeScript编译。M-01仅增加文本兼容的建议方案，数据库验收保持开放。

[实施范围](<qa/PHASE5_INTEGER_BOUNDARY_SCOPE.md>)、[原始运行与快照](<qa/phase5-integer-boundary-20261206/runs/1796523289454-14508/verification.json>)、[独立审查](<qa/phase5-integer-boundary-20261206/INDEPENDENT_REVIEW.md>)、[转换说明](<qa/phase5-integer-boundary-20261206/README.md>)、[建议候选](<qa/phase5-integer-boundary-20261206/staging/README.md>)。下方旧段保留为历史；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-auth-session-boundary-20261206 -->
## 当前阶段5认证会话边界 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；认证会话边界函数已通过离线运行验证，HTTP与数据库执行仍待建设；阶段6尚未启动。

### 本轮实施事实

新增三个TypeScript认证模块，分别负责标准化读取合同、高熵令牌及摘要、有效会话向Principal投影；没有新增HTTP监听器或假成功接口。读取能力显式注入，缺依赖、存储异常和时钟错误维持失败，不回退至演示用户。原62份生产源和旧两份后端测试逐字节保留，生产清单现为65份。

本轮原生运行：认证专项225/225，既有后台回归117/117，候选模型回归32/32；各组独立计数，均exit 0且无跳过。65份本轮生产源和测试绑定运行前后摘要，原62份生产源及旧两份后端测试不变。

本轮没有安装依赖、运行Prisma CLI、连接/迁移数据库、完成tsc编译、部署产品HTTP认证或开启云保存/真实AI。Node原生去除TS类型后的运行与语法检查不代替TypeScript编译。浏览器桥接仍按上轮连接记录阅读，本轮没有新增页面或视觉验收。

[实施范围](<qa/PHASE5_AUTH_SESSION_SCOPE.md>)、[运行与原件](<qa/phase5-auth-session-20261206/runs/1796521506838-3312/verification.json>)、[独立审查](<qa/phase5-auth-session-20261206/INDEPENDENT_REVIEW.md>)、[说明与接线边界](<qa/phase5-auth-session-20261206/README.md>)。下方旧段保留为历史；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-data-model-candidate-20261206 -->
## 当前阶段5数据模型进度 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；11表数据模型候选已完成离线核验，HTTP与数据库执行仍待建设；阶段6尚未启动。

### 阶段5数据模型审计进展

新增隔离Prisma schema与PostgreSQL建表候选，覆盖账户、认证会话、表达会话、原话、授权历史、分析、节点、证据、确认、镜像卡及长卷共11表。认证会话与表达会话分离，认证令牌只设计摘要列。当前生产源仍为62份；尚无已接线的产品HTTP后台或数据库。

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

### 阶段5审计增量

从实际环境确认Node v25.1.0及包管理器在PATH；数据库与tsc工具未在PATH发现，未据此推断全机从未安装。MCP没有可用数据库入口。保留Node/TypeScript/Fastify/PostgreSQL/Prisma目标，先落地框架无关领域基础；没有以Node临时路由替换约定架构，也没有以内存仓库冒充数据库。

本轮新增8份后台生产/配置文件及独立测试，没有修改54份前端生产源；Node实际运行测试117/117通过。测试对象是权限前置条件、用途授权、UTF-16证据、确认投影和密码工具，不等同真实登录、API或数据库已验收。

尚待Fastify/Prisma依赖及锁定、PostgreSQL隔离实例、真实迁移、tsc类型检查、认证会话与HTTP接线、跨用户数据库测试及删除闭环。未安装依赖、未访问数据库、未启用云保存或产品监听。旧阶段4的浏览器与原生键盘证据仅作历史验证，不作为本轮新跑结果。

[本轮实际源码与测试原件](<qa/phase5-foundation-20261206/runs/1796500388341-18688/verification.json>)。当前结论优先，下方旧状态段按历史记录阅读；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase4-engineering-complete-20261206 -->
## 当前阶段4验收 · 2026-12-06（Asia/Shanghai）

状态：阶段4前端工程化与本阶段验收完成；阶段5尚未启动。

### 阶段4审计增量

本轮保留原生多页技术栈，窄改10份HTML和5份旧JS，新增4份共用JS；其余35份旧生产源（含23份CSS、模型和Store）摘要保持原样。当前冻结54份生产文件。

本轮独立构建137项检查、26条命令均通过；21份JS语法检查、旧自检313、模型40、边界12、UI 8、services 38分别结算。真实Chrome核心50、表面/响应式100、工程集成47均通过；同一新运行的12项原生键盘由14份原始回执支持。分组存在覆盖关系，不相加为全局通过总数。

共用数据合同、默认关闭的同源请求边界、保存服务和UI反馈均接入实际页面。请求层未在生产页面自动实例化，也未加入外部模型调用或密钥。

TypeScript编译未执行；现有证据为JavaScript语法、JSDoc说明与运行时合同。产品后台、认证、数据库与真实AI留待后续阶段；API传输夹具和本机QA收集服务不代表这些能力已上线。旧审计17项及P07/P08/P09/P14等隐私专项保持历史口径。

[本轮源码与证据核验](<qa/phase4-engineering-20261206/verification-final.json>)、[原生原件核验](<qa/phase4-native-records/c3d89df2-1b68-4c3f-90d5-48f80c179e40/disk-verification.json>)及[独立只读审查](<qa/phase4-engineering-20261206/INDEPENDENT_REVIEW.md>)。

本节为当前结论，下方既有状态段按历史记录阅读。每阶段同步八文档的维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase3-native-complete-20261206 -->
## 当前阶段验收闭合 · 2026-12-06（Asia/Shanghai）

状态：阶段3实现与本阶段验收完成；阶段4尚未启动。

### 当前审计增量

本轮独立测试窗口中，同一运行和文档的12项原生键盘行为全部通过；14份原始HTTP回执逐字节落盘，[独立原件核验](<qa/phase3-native-records/db6f431b-e936-4c94-ba32-fdfe49360a87/disk-verification.json>)核对序号、身份、可信事件标志、输入目标和前后状态，并校验全部50份生产文件。测试收集器仍只是本机QA设施，不是产品后端。

产品保持10份HTML、17份生产JS、23份CSS。原生HTML/CSS/JavaScript架构、演示语料和浏览器本地存储边界未变；真实模型、认证、数据库和云服务仍属后续工作。旧17项审计的8过9败及隐私专项P07/P08/P09/P14等保留原状态，本次键盘成功不替代这些缺口的专项复验。

本轮只补齐阶段3原生输入证据；50份生产文件与冻结基线逐一一致。旧轮次的9项部分成功、422检查点、缺失事件与后续0项轮次原样保留，未拼接进入本轮12项。以下旧状态和人工接续步骤均按当时历史记录阅读，当前状态以本节为准。

后续仍逐阶段同步全部八份文档，并经[文档核验入口](<qa/check-project-docs.cjs>)检查。规则见[技术路线](<TECHNICAL_ROADMAP.md>)，统一状态见[阶段状态清单](<qa/project-stage-status.json>)。
<!-- /echozone-status -->

<!-- echozone-status:phase3-docsync-20261206 -->
## 当前审计增量 · 2026-12-06（Asia/Shanghai）

状态：阶段3实现完成；完整验收待补；阶段4尚未启动。

### 当前架构与范围

本次重新核对生产路径：10个HTML、17个生产JavaScript、23个CSS，共50份文件。仍为原生HTML/CSS/JavaScript静态多页产品；没有产品后端、数据库、用户认证、真实AI Provider或已部署的产品API。QA目录中的本机预览和按键收集服务是测试设施，不是产品后端。

框架地图：页面入口 → 顺序加载共享脚本/样式 → 页面事件 → [共享会话模型](<assets/js/cognition.js>)与本地演示/整理 → [授权存储](<assets/js/store.js>) → 显影、回声场及长卷。当前版本新增的会话模型与[核心样式](<assets/css/core.css>)解释了旧48份基线到50份生产文件的变化。

### 相对阶段0已改变的判断

- 七阶段已与计划对齐，显影和回声场共用状态；旧“阶段错位、多份候选映射”的结论不再完整描述当前核心交互。
- 来源具有sourceId、UTF-16起止索引及引文逐字校验；这是当前前端证据对象，不是已建成数据库evidence_spans或模型证据服务。
- 候选默认待确认，修订传入预览与保存，历史替代候选从当前投影排除；镜像卡已有编辑、收藏与单卡导出。
- 任意表达使用本地自我整理；内置演示仅精确样例匹配呈现。没有真实模型分析或云端用户体系。

[当前复核台账](<PROJECT_AUDIT_REVALIDATION.md>)区分上述修补证据与未核销事项。阶段0的17项原检查和9项失败保持原件，未把阶段3的不同用例当成原检查全量重跑。草稿清理入口、旧版迁移清理、关联数据彻底删除和匿名授权一致性继续作为专项遗留，逐项补同口径测试。

### 交付与风险状态

[阶段3终版索引](<qa/phase3-core/verification-final.json>)保留静态273、模型40、边界12、浏览器核心50与表面100的独立历史分组。[真实按键部分审计](<qa/phase3-native-records/093ff170-8f7d-43e9-980f-e3928a230773/partial-disk-verification.json>)仅确认9/12项，完整验收未通过。全量隐私、真实AI、身份隔离、云端加密与生产部署也未核销。

后续沿[技术路线与八文档维护门槛](<TECHNICAL_ROADMAP.md>)逐阶段推进。本次文档同步前八份原件已备份；旧审计保留，下文原来的“当前”均指其2026-12-04审计时点，不用于覆盖本节结论。
<!-- /echozone-status -->

> 当前工作区复核：请先阅读 [2026-12-05 补充报告](PROJECT_AUDIT_REVALIDATION.md) 与 [本轮核验原件](qa/revalidation-20261205.json)。当前为 10 个 HTML、22 个 CSS、16 个生产 JS；原审计正文保留为历史快照。底层草稿权限已有部分修补，页面交接、清理入口及镜像卡仍有独立核验缺口。总体 V2.0 升级尚未完成。
## ECHOZONE / 此间 — 阶段 0 项目审计报告

| 项 | 值 |
|---|---|
| 审计对象 | `C:\Users\lin\Desktop\此间`（工作区内的 ECHOZONE 原型） |
| 审计日期 | 2026-12-04 |
| 审计方式 | 只读。静态解析 + 运行时实测，未修改任何既有文件 |
| 对应计划书章节 | 第二章「阶段 0 — 项目审计」 |

### 取证原则声明

本报告的每条结论都标注证据来源（文件:行号，或实测数值）。

- 凡未检到的东西，写「**未检到**」，不写「可能有」。
- 凡未审到的部分，写「**未审**」，不补推测。
- 不存在的后端、数据库、模型接口，一律按不存在处理。

---

## 1. 当前技术架构

### 1.1 文件清单（实测）

```
10 个 HTML 页面          （根目录）
17 个 CSS                （assets/css/，4,518 行）
16 个 JS                 （assets/js/，3,780 行）
 4 份文档                （docs/）
 2 个 QA 脚本 + 3 张截图  （qa/）
```

HTML 页面与所属视觉空间（实测 `data-space` / `data-theme`）：

| 页面 | data-space | data-theme | 字节 |
|---|---|---|---|
| `index.html` | interface | light | 9,164 |
| `listen.html` | reflection | dark | 5,128 |
| `reflection.html` | reflection | dark | 4,109 |
| `explore.html` | archive | light | 2,427 |
| `journal.html` | archive | light | 2,925 |
| `discover.html` | archive | light | 2,751 |
| `lab.html` | interface | light | 3,399 |
| `settings.html` | interface | light | 7,297 |
| `landing.html` | interface | light | 13,608 |
| `jury.html` | reflection | dark | 8,627 |

### 1.2 技术栈

| 层 | 实际情况 | 证据 |
|---|---|---|
| 构建 | **无**。零构建、零打包 | `package.json` 等 20 个配置文件逐一核查，全部不存在 |
| 依赖 | **无任何第三方依赖** | 无 `package.json` / `package-lock.json` / `node_modules` |
| 模块化 | IIFE + 全局命名空间 | 无 `import(` / `export`，全文搜索零命中 |
| 框架 | 原生 DOM 操作 | 无 React/Vue/jQuery 引用 |
| 样式 | CSS 自定义属性 + 原生 Grid | `tokens.css` 定义 token，`body[data-space]` 切换 |
| 部署 | 静态文件直开，或任意静态服务器 | 无 Dockerfile / vercel.json / netlify.toml |

### 1.3 全局命名空间（耦合点）

| 全局 | 定义文件 | 职责 |
|---|---|---|
| `EZ` | `app.js` | 工具、转义、Toast、无障碍播报、线迹 SVG |
| `EZStore` | `store.js` | 数据层与授权闸门 |
| `EZCorpus` | `corpus.js` | 演示语料 |
| `EZReveal` / `EZRevealStages` | `reveal.js` | 思想显影引擎 |
| `EZEchoField` | `echo.js` | 回声场引擎 |
| `EZNav` | `nav.js` | 导航与页脚 |

加载顺序为硬依赖，由各 HTML 的 `<script>` 次序保证，**无依赖声明机制**。`landing.html` 曾因缺载 `reveal.js` 导致阶段表为空（已在上一轮修复，现已引入）。这类问题没有任何静态保护。

---

## 2. 路由与页面跳转

### 2.1 导航入口 vs 实际页面（逐条核对）

`nav.js:9-16` 声明 8 个一级空间，加品牌页与评审演示共 10 个入口。全站内部链接提取后逐一核对文件存在性：

**结果：0 个失效链接。** 全部 25 条内部引用（10 个 HTML + 15 个 CSS）均指向真实文件。

唯一一条 `MISS` 为误报：`' + s.href + '` 是 `nav.js` 模板拼接字符串，非真实链接。

### 2.2 导航一致性问题（真实存在的 3 项）

虽然没有死链，但入口与页面的**语义**存在不一致：

| # | 问题 | 证据 | 影响 |
|---|---|---|---|
| 1 | 导航标签与页面标题不一致 | `nav.js:15` 标签为「实验室」，`lab.html` 页面 `h1` 为「此间实验室」；`nav.js:16` 标签「设置」，页面 `h1` 为「设置与隐私」 | 轻微。用户看到的名称在跳转前后变化 |
| 2 | 「品牌」入口在编号体系之外 | `nav.js` 第 9-16 行为 01–08 编号项，品牌页由 `nav.js` 额外追加，无编号 | 已用分隔线区分，但信息架构上它既非一级空间也非外部页 |
| 3 | 落地页与评审页不复用应用导航 | `landing.html` 用 `.lp-nav`，`jury.html` 用 `.jr-bar` + `.jr-acts`，均无 `data-nav` | 从这两页无法直接进入 8 个一级空间，只能先回首页 |

### 2.3 路由机制

**无路由系统。** 页面跳转全部是 `location.href` 整页刷新或 `<a href>`。跨页状态传递仅两处：

- `reflection.html?topic=xxx`（深链，`reflection.js:172-176`）
- `reflection.html#from-listen` + `sessionStorage`（`listen.js:147-148`）

后者存在隐私缺陷，见 §7.1。

---

## 3. 数据存储

### 3.1 实际存储介质

| 介质 | 键 | 写入方 | 受授权约束 |
|---|---|---|---|
| `localStorage` | `echozone.v2` | **仅** `store.js` | 是 |
| `sessionStorage` | `echozone.draft` | `listen.js:147` | **否** ← 缺陷 |

**未检到**：IndexedDB、Cookie、WebSQL、Cache API。全文搜索 `indexedDB` / `document.cookie` / `openDatabase` / `caches.` 零命中。

### 3.2 数据结构（`store.js:19-31`）

```
{ version, consent:{persist,terrain,anonymous},
  entries[], cards[], folds[], theme, reduceMotion, seeded }
```

`normalize()`（`store.js:52-70`）为白名单式归一化，未知字段丢弃，且每次读取强制 `consent.anonymous = false`。

### 3.3 原话与分析是否分离

计划书附件要求「原话不能被 AI 改写覆盖」。当前实现：

- `entry.text` 存原话；`facts` / `feelings` / `hypotheses` / `perspectives` 为衍生内容，同一对象内平级字段。
- **部分满足**：原话字段不被改写，但**没有物理分表**，也没有 `evidence_spans` 式的字符偏移定位。证据追溯靠「整句回显」（`echo.js` 侧栏 `.echo__origin` 显示完整 `source`），不是计划书要求的 `{start,end,quote}` 精确定位。

---

## 4. AI 接口

### 4.1 结论：没有任何真实模型接口

全文搜索以下模式，**全部零命中**：

```
fetch(  XMLHttpRequest  WebSocket  axios  $.ajax  EventSource  sendBeacon
api_key  apiKey  openai  anthropic  claude  gpt-  bearer  Authorization  sk-
http:// https://（除 127.0.0.1）
```

### 4.2 实际的「AI」是什么

`corpus.js` 中 5 条人工撰写并审核的演示语料 + `EZCorpus.match()` 的**关键词打分匹配**：

- 命中关键词按字符长度加权累加，情绪词 +1，命中 `short` 短语 +8
- 无命中则回落到第一条（`fail` 主题）

这是确定性字符串匹配，**不具备任何语义理解能力**。`corpus.js` 顶部有明确免责声明，界面全程标注「演示模式」，`lab.html` 与 `landing.html` 均写明不调用外部模型。这一点**没有虚假宣称**。

### 4.3 与计划书第八章的差距

计划书要求的 AI 链路：输入校验 → 安全检查 → 结构化分析 → Schema 校验 → 原话证据校验 → 待确认 → 用户确认 → 授权保存。

当前实现只有链路的**后半段**（待确认 → 用户确认 → 授权保存），前半段因为没有模型而不存在。`AIProvider` 适配层**未检到**。

---

## 5. 用户认证与 API

| 项 | 结论 |
|---|---|
| 用户认证 | **不存在**。无登录、无注册、无会话、无 token。全文无 `<form>` 元素 |
| API | **不存在**。无 `/api/v1`，无任何 HTTP 请求代码 |
| 后端 | **不存在**。无服务端代码、无路由、无中间件 |
| 数据库 | **不存在**。无 SQL、无 ORM、无迁移脚本 |
| 多用户隔离 | **不适用**。单设备单浏览器，无用户概念 |

按计划书第二章要求明确写明：**当前项目没有后端。** 数据完全存在访问者本机浏览器中。

---

## 6. 视觉问题

### 6.1 问题一：文字与背景对比度不足 — 根因已定位

对 `tokens.css` 的真实色值按 WCAG 相对亮度公式计算，24 组前景/背景组合中 **8 组低于 AA(4.5:1)**：

| 空间 | token | 前景 | 背景 | 比值 | 判定 |
|---|---|---|---|---|---|
| Interface | `--fg-faint` | `#8d8c85` | `#f5f3ee` | **3.04** | 仅大字可用 |
| Interface | `--mark` | `#a65d50` | `#f5f3ee` | **4.40** | 差 0.1 不达标 |
| Interface | `--ink-2` / `--fg-muted-brand` | `#85847e` | `#f5f3ee` | **3.38** | 仅大字可用 |
| Archive | `--fg-faint` | `#8d8c85` | `#f7f5f0` | **3.10** | 仅大字可用 |
| Archive | `--mark` | `#a65d50` | `#f7f5f0` | **4.48** | 差 0.02 不达标 |
| Archive | `--ink-2` / `--fg-muted-brand` | `#85847e` | `#f7f5f0` | **3.44** | 仅大字可用 |

**根因有三条，都不是「配色随手选的」：**

**根因 1 — 品牌强调色 `#A65D50` 本身就达不到 AA。**
这是任务书指定的强调色（规范值），在 `#F5F3EE` 上只有 4.40:1。它被用在 **49 处**文字色上，其中多处是 10–12px 的小字：

| 用法 | 文件:选择器 | 字号 |
|---|---|---|
| 评审模式徽章 | `jury.css` `.jr-badge` | 0.625rem (10px) |
| 实验室步骤编号 | `lab.css` `.lab-step__n` | 0.625rem (10px) |
| 落地页阶段编号 | `landing.css` `.lp-stage__n` | 0.625rem (10px) |
| 显影暂停提示 | `reveal.css` `.reveal.is-paused .reveal__stage::after` | 0.625rem (10px) |
| 视角署名 | `reveal.css` `.rv-view__who` | 0.6875rem (11px) |
| 长卷镜像卡摘要 | `journal.css` `.jn-card__l` | 0.875rem (14px) |

**根因 2 — `--fg-faint` 被当作正文级辅助色使用，但它只有 3.04:1。**
共 **32 处**使用，关键的是三处 placeholder：

```
components.css  .field::placeholder         color: var(--fg-faint)
components.css  .entry__input::placeholder  color: var(--fg-faint)
listen.css      .ls-input::placeholder      color: var(--fg-faint)
```

`.field` 字号 1rem(16px)，不属于大字，placeholder 文字实测对比度 3.04:1 — 这是用户**第一眼看到的输入提示**，也是最该清楚的文字。

**根因 3 — 深浅空间的 token 语义不对称，导致同一 token 在不同页行为分裂。**
同一个 `--fg-faint`：

- 在 `reflection` 空间解析为 `#8a8983` → 对 `#191a1c` 为 **4.96:1 通过**
- 在 `interface`/`archive` 空间解析为 `#8d8c85` → 对浅底为 **3.04:1 不通过**

所以**深色三页（listen / reflection / jury）对比度全部达标**，问题只发生在**浅色七页**（index / explore / journal / discover / lab / settings / landing）。这解释了用户观察到的「部分页面」对比度不足——不是部分随机页面，而是**所有浅色空间页面**。

**附带问题：标签色硬编码在 `components.css`，未进 token 体系。**

| 标签 | 色值 | 浅底比值 | 深底比值 |
|---|---|---|---|
| `.tag--fact` | `#5a7a6a` | 4.28 | 3.67 |
| `.tag--feel` | `#8a6a4a` | 4.47 | 3.52 |

两者在**两种空间下都不达 AA**，且因为是硬编码色值，不随空间切换。标签字号 0.625rem(10px)，是全站最小的文字之一。这是可信度分层的核心视觉语言，却是对比度最差的一环。

### 6.2 问题二：信息密度

按「正文字符数 / 页面滚动高度」计算密度（字符/像素）：

| 页面 | 字符数 | 滚动高度 | 密度 | DOM 节点 | 可交互元素 |
|---|---|---|---|---|---|
| `lab.html` | 1,161 | 2,570 | **0.452** | 193 | 33 |
| `reflection.html` | 622 | 1,381 | **0.450** | 154 | 33 |
| `discover.html` | 663 | 1,712 | 0.387 | 145 | 28 |
| `settings.html` | 928 | 2,495 | 0.372 | 175 | 29 |
| `explore.html` | 567 | 1,889 | 0.300 | 228 | 31 |
| `journal.html` | 395 | 1,335 | 0.296 | 124 | 28 |
| `index.html` | 979 | 3,824 | 0.256 | 250 | 34 |
| `listen.html` | 351 | 1,378 | 0.255 | 149 | 32 |
| `landing.html` | 1,958 | 8,743 | 0.224 | 269 | 20 |
| `jury.html` | 203 | 1,040 | 0.195 | 187 | 26 |

**结论：没有一页是绝对意义上的「信息密度过高」。** 全站留白充分，最密的 `lab.html` 也只有 0.45 字符/像素。

但有两处**相对密集**，值得注意：

1. **`lab.html` (0.452)** — 六步流水线 + 交互演示台 + 四条边界 + 五层可信度，四个信息块叠在一页，且演示台内容随 tab 切换完全替换。单页承载了「技术说明」全部职责。
2. **`reflection.html` (0.450)** — 入口区 + 五个主题列表 + 双 tab 工作区（显影 7 阶段 / 回声场）+ 留白时刻，全部在**同一页用 `hidden` 切换**。DOM 里同时存在三套互斥界面。

**另有一处真实的阅读负担：行长超标。**

| 页面 | 最长行估算字符数 |
|---|---|
| `landing.html` | **73** |
| `reflection.html` | **66** |
| 其余 8 页 | 49 |

`--measure: 34em` 的约束没有覆盖到落地页的宽栏文本与自我镜像页的说明区。中文舒适行长约 30–40 字，73 字偏长。（此为按 `元素宽度 / (字号 × 0.92)` 的估算值，非精确字符计数。）

### 6.3 问题三：视觉层次缺失

统计每页 DOM 中真实存在的标题层级（`h1`/`h2`/`h3` 的计算字号去重）：

| 页面 | 标题层级数 | 实际字号 | 判定 |
|---|---|---|---|
| `landing.html` | 5 | 99 / 80 / 66 / 54 / 26 | 层次完整 |
| `index.html` | 4 | 120 / 79 / 37 / 21 | 层次完整 |
| `settings.html` | 3 | 62 / 37 / 17 | 可接受 |
| `lab.html` | 2 | 62 / 37 | 偏薄 |
| `discover.html` | 2 | 62 / 48 | 偏薄 |
| `jury.html` | 2 | 67 / 48 | 偏薄 |
| **`listen.html`** | **1** | 50 | **缺层次** |
| **`reflection.html`** | **1** | 62 | **缺层次** |
| **`explore.html`** | **1** | 62 | **缺层次** |
| **`journal.html`** | **1** | 62 | **缺层次** |

**这四页只有一个标题级别。** 它们的次级结构全部由 `.index` / `.eyebrow` / `.caption` 这类 `<span>` 和 `<p>` 承担。后果有两层：

- **视觉层面**：从 62px 的 `h1` 直接掉到 11px 的 `.index`，中间没有 H2/H3 过渡，章节归属靠分割线和间距暗示，弱。
- **语义层面**：屏幕阅读器拿不到文档大纲。这四页的 heading outline 只有一个节点，整页内容在无障碍树里是平铺的。这同时是可访问性缺陷，不只是视觉问题。

字号层级总数（含非标题）为 7–13 级，token 体系本身是完整的（8 级定义）；问题不在 token 缺失，而在**这四页没有使用中间层级**。

### 6.4 问题四：动效系统完整性 — 本项通过

| 检查项 | 结果 |
|---|---|
| `@keyframes` 定义 | 10 个：`wordIn` `toastIn` `threadGrow` `spin` `rvIn` `quietIn` `pulse` `loaderSweep` `jrIn` `cue` |
| `animation` 声明 | 19 条 |
| **未被 reduced-motion 降级的** | **0 条** |
| 无限循环动画 | 4 条（`loaderSweep` / `spin` / `cue` / `pulse`），全部有降级兜底，且全部语义正当（加载中、录音中、滚动提示） |
| `prefers-reduced-motion` 媒体块 | 9 个 CSS 文件中共 12 块 |
| JS 侧降级检查 | 14 处 `EZ.prefersReduced()` 调用 |

降级机制有两条路径，配合得当：

1. **token 级**：`tokens.css` 把 `--t-fast/-mid/-slow/-reveal` 全部降到 `1ms`，凡用 `var(--t-*)` 作时长的 11 条动画自动失效。
2. **选择器级**：写死时长的 8 条（`1.15s` `720ms` `2.6s` `1.5s` `1400ms` `620ms` `700ms`）在各自文件中有显式 `animation: none` 兜底。

**与计划书第四章命名的 6 个动效对照：**

| 计划书要求 | 当前实现 | 状态 |
|---|---|---|
| EchoThread | `signage.css` `.thread--grow` + `threadGrow` + JS `stroke-dashoffset` | 已实现 |
| ThoughtReveal | `reveal.css` `rvIn` + 七阶段面板切换 | 已实现 |
| NodeGrowth | `echo.js` 节点延迟出现 + `home.js` 节点淡入 | 已实现 |
| TerrainMotion | **未检到**。`terrain.css` 无 animation 声明，地形为静态绘制 | **缺失** |
| TimeFold | **未检到**。折页为静态双栏并置，无折叠/翻页动效 | **缺失** |
| QuietTransition | `quiet.css` `quietIn`（1400ms 淡入） | 已实现 |

6 个中 4 个已实现，**TerrainMotion 与 TimeFold 两个未实现**（当前是静态布局，不是动效）。

---

## 7. 安全问题

### 7.1 【高】未授权状态下用户原话被写入 sessionStorage，且「整份删除」无法清除

**这是本次审计最严重的发现。**

`listen.js:146-147`：

```js
// 通过 URL 传给自我镜像页；不写入任何存储
sessionStorage.setItem('echozone.draft', v);
```

注释说「不写入任何存储」，下一行就写入了存储。

**运行时实测（默认未授权态）：**

| 步骤 | 实测结果 |
|---|---|
| 初始 `consent.persist` | `false` |
| 初始 `localStorage` / `sessionStorage` | `[]` / `[]` |
| 输入隐私原话并点「交给显影」 | — |
| 跳转后 `consent.persist` | 仍为 `false` |
| 跳转后 `localStorage` | `[]`（符合承诺） |
| 跳转后 `sessionStorage` | **`["echozone.draft"]`** |
| 草稿内容 | **原话被完整保留** |
| 调用 `EZStore.wipe()`（即「整份删除」） | — |
| wipe 后 `sessionStorage` | **`["echozone.draft"]` 仍在** |
| wipe 后草稿内容 | **原话仍然完整存在** |

**四重违约：**

1. 违反产品自身承诺「未授权不保存」——`settings.html` 明确写「此刻设备上没有保存任何内容」，但 sessionStorage 里有。
2. 违反计划书第九章「默认不保存」。
3. 违反计划书第九章「删除功能必须覆盖相关数据库记录、**缓存和可控副本**」——`wipe()` 只删 `localStorage` 的 `echozone.v2`（`store.js:226`），完全不碰 sessionStorage。
4. 违反计划书第一章禁止项「擅自降低隐私保护标准」。

**且草稿永不清理**：全文搜索 `removeItem('echozone.draft')` **零命中**，`reflection.js:181` 读取后也不删除。原话在整个标签页会话期间一直驻留，用户无任何界面可见、可删。

**设置页的数据统计也不覆盖它**：`settings.js:19-25` 只统计 `entries`/`cards`/`folds` 和 `localStorage` 字节数，sessionStorage 草稿不计入「我的数据」，用户看不到它存在。

### 7.2 【中】自检脚本存在盲区，使上述缺陷得以通过「隐私检查」

`qa/audit.js` 第 7 项声称强制校验「单一数据出口」：

```js
const ALLOWED_LS = ['store.js'];
const hits = [...src.matchAll(/localStorage\.(setItem|removeItem)/g)];
```

**只匹配 `localStorage`，不匹配 `sessionStorage`。** 所以 `listen.js` 的越权写入能通过 258 项自检并被报告为「全部通过」。自检脚本给了虚假的安全感。

另：`settings.js:24` 直接 `localStorage.getItem()`，虽是读取不触发该规则，但与「所有存储操作经 EZStore」的架构声明不一致。

### 7.3 XSS 注入面 — 本项通过

| 检查项 | 结果 |
|---|---|
| `innerHTML` 赋值语句总数 | 64 |
| 含用户可控变量且零转义的 | **0**（唯一命中为误报：`data-echo-src` 属性名匹配到 `src`） |
| `eval` / `new Function` / `document.write` / `insertAdjacentHTML` / `outerHTML` / `srcdoc` | **全部未检到** |
| 单引号 HTML 属性中插值（可被 `'` 突破） | **未检到** |

`EZ.esc()`（`app.js`）转义 `& < > "` 四个字符。**不转义单引号 `'`**，但因为全站 HTML 属性统一用双引号包裹，且 `"` 已转义，当前不构成可利用路径。这是一个**依赖编码风格维持的脆弱保证**：一旦有人写出 `attr='...'` 形式，立刻出现注入点。

### 7.4 其他

| 项 | 结论 |
|---|---|
| 密钥泄露 | 不适用（无任何密钥） |
| CSP | **未设置**。10 个 HTML 均无 `Content-Security-Policy` meta |
| 外部资源 | **零**。无 CDN、无外链字体、无第三方脚本，无供应链风险 |
| 前端直连大模型 | 不存在（无模型调用） |
| 越权读取他人数据 | 不适用（无多用户） |

---

## 8. 数据问题

### 8.1 授权与删除机制可靠性评估

| 机制 | 代码位置 | 可靠性 |
|---|---|---|
| 默认不保存 | `store.js:72-78` `init()` 未授权即清盘 | **可靠** |
| 三级授权 | `store.js:135-156` | **可靠** |
| `anonymous` 硬性拒绝 | `store.js:62` 每次读取强制 `false` + `settings.js:51-54` UI 拒绝 | **可靠** |
| `terrain` 依赖 `persist` | `store.js:150-153` 关闭 persist 连带关闭 terrain | **可靠** |
| 关闭授权即删除（localStorage） | `store.js:145-154` 内存与磁盘同时清 | **可靠**（上一轮修复过「只清磁盘」缺陷） |
| **关闭授权即删除（sessionStorage）** | **无代码** | **失效** ← §7.1 |
| 整份删除 `wipe()` | `store.js:218-228` | **不完整**。覆盖 localStorage，**不覆盖 sessionStorage 草稿** |
| 删除可验证性 | `settings.js` 显示占用字节数 | **不完整**。统计口径不含 sessionStorage，用户无法察觉残留 |

**结论：授权机制设计是可靠的，删除机制是不完整的。** 主路径（localStorage）经得起检验，旁路（sessionStorage 草稿）完全失守，且被自检脚本的盲区掩盖。

### 8.2 原话与分析分离程度

| 计划书要求 | 当前状态 |
|---|---|
| 原话不能被 AI 改写覆盖 | **满足**。`entry.text` 只写不改 |
| AI 推测不能自动变成用户事实 | **满足**。`verdicts` 为空时推测不进入任何汇总（`terrain.js:70-84` 只收 `agree`/`part`/`edit`） |
| 用户修改必须独立保存 | **满足**。`edits` 独立字段，`edit` 档用改写替换原推测 |
| 分析能追溯原话 | **部分满足**。可回到整句，但无 `{start,end}` 字符偏移定位 |
| 证据位置统一索引体系 | **未实现**。无 `evidence_spans` 概念，无 UTF-16 偏移约定 |
| 记录版本 / 授权历史 | **未实现**。无版本号、无授权变更日志 |

### 8.3 数据可移植性

| 项 | 状态 |
|---|---|
| 导出 | 已实现。`store.js:231-241` `exportJSON()`，两处 UI 入口 |
| 导入 | **未实现**。无任何导入路径，导出的 JSON 无法回灌 |
| 跨设备 | **不可能**。数据绑定单浏览器 origin，清缓存即永久丢失 |
| 容量上限 | 无保护。`localStorage` 约 5MB，`commit()` 有 `try/catch` 降级广播 `ez:persist-failed`，但**无任何 UI 订阅该事件**，配额耗尽时用户不会收到提示 |

---

## 9. 代码重复问题

| 重复内容 | 涉及文件 | 性质 |
|---|---|---|
| **镜像卡渲染** | `reveal.js:325-355`（`render_card`）与 `jury.js:200-228`（`paintCard`） | 两套独立 HTML 模板，类名相同，内容逻辑不同（jury 版含用户改写替换）。改一处必须记得改另一处 |
| **时间折页渲染** | `journal.js:197-230` 与 `jury.js:231-255` | 两套 `.jn-fold` / `.jr-fold` 结构与样式，语义完全相同 |
| **五档反馈文案** | `reveal.js:270-276`（对象）、`jury.js:134`（数组）、`journal.js:20`（映射表） | **同一业务枚举硬编码三份**，且结构各异。新增或改名反馈档位需同步三处 |
| **JSON 导出下载** | `journal.js:308-318` 与 `settings.js:88-98` | 近乎逐行相同的 Blob + a.click() 逻辑，仅文件名前缀不同 |
| **语料列表渲染** | `reflection.js:24-31` 与 `jury.js:80-87` | 都是 `EZCorpus.all.map` 生成选择列表，类名不同 |
| **滚动定位** | `home.js` / `journal.js` / `listen.js` / `reflection.js` 各写一遍 `scrollIntoView` + `prefersReduced` 判断 | 应收敛为 `EZ.scrollTo()` |

**最该优先修的是五档反馈枚举。** 它是产品的核心数据契约（用户解释权的载体），现在以三种不同形态散落在三个文件里，是最容易产生不一致的地方。

---

## 10. 建议重构方案

### 10.1 立即修复（不依赖任何架构变更，阶段 1 之前即可做）

| 优先级 | 问题 | 建议 |
|---|---|---|
| **P0** | sessionStorage 草稿越权 + 不可删（§7.1） | 三选一：① 改用内存变量 + 单页内跳转；② 纳入 `EZStore` 并受 `consent` 约束；③ 保留但在消费后立即 `removeItem`，并纳入 `wipe()` 与设置页统计。无论哪种，`listen.js:146` 的错误注释必须改 |
| **P0** | 自检脚本 sessionStorage 盲区（§7.2） | `qa/audit.js` 正则扩为 `(local\|session)Storage\.(setItem\|removeItem)` |
| **P1** | placeholder 对比度 3.04（§6.1 根因 2） | placeholder 单独用一档 ≥4.5:1 的色，不复用 `--fg-faint` |
| **P1** | 标签色硬编码且双空间都不达标（§6.1） | 纳入 token 体系，按空间提供两套值，提到 ≥4.5:1 |
| **P1** | 四页只有单一标题层级（§6.3） | 把 `.index` / `.eyebrow` 承担的章节标题改为真实 `h2`/`h3`，保留现有视觉 |
| **P2** | `--mark` 小字用法（4.40，差 0.1） | 保留品牌色用于装饰与大字；10–12px 小字改用加深一档的派生色 |
| **P2** | 五档反馈枚举三处硬编码（§9） | 收敛为单一导出常量 |
| **P2** | 配额失败无 UI 提示（§8.3） | 订阅 `ez:persist-failed` 并给出可见提示 |
| **P3** | landing / reflection 行长 73 / 66 字 | 对宽栏文本套用 `--measure` |
| **P3** | 无 CSP | 加 `<meta http-equiv="Content-Security-Policy">`，当前零外链，可直接 `default-src 'self'` |

### 10.2 技术栈去留判断

计划书第六章要求「如果现有技术栈已有可靠基础，优先沿用」。审计结论：

**当前栈的真实优势（不应轻易放弃）：**

- 零依赖、零构建 → 评审场景「不依赖注册、不依赖现场 API Key」天然满足，双击即运行
- 源码可直接阅读核验，对答辩有利
- 无供应链风险

**当前栈的硬性天花板（无法靠修补跨越）：**

| 限制 | 为什么跨不过去 |
|---|---|
| 无法接真实 AI | 前端直连大模型被计划书明确禁止，且会暴露密钥。必须有服务端 |
| 无法多设备 | 数据绑定单浏览器 origin |
| 无法多用户 | 无认证概念 |
| 无法做证据偏移定位 | 需要服务端对模型输出做 Schema + 证据校验 |
| 无类型保护 | 16 个 JS 文件靠全局约定耦合，`landing.html` 漏载脚本那类问题只能靠人工发现 |

**建议：分层迁移，不推倒重来。**

理由：当前 10 页、3,780 行 JS 中，**真正需要后端的只有 AI 分析与跨设备同步**。视觉系统（4,518 行 CSS、token 体系、三大空间）与五个交互引擎（显影、回声场、地形、折页、留白）都是可直接移植的资产，重写它们没有收益。

迁移顺序与具体方案见 `TECHNICAL_ROADMAP.md`。

### 10.3 必须保留的资产清单

迁移时以下内容应整体移植，不重新设计：

| 资产 | 位置 | 理由 |
|---|---|---|
| Design Token 体系 | `tokens.css`（155 行） | 三空间切换机制已验证可用，只需修对比度数值 |
| 五档反馈 + 五层可信度模型 | `reveal.js` / `components.css` `.tag--*` | 这是产品的核心差异点，模型正确 |
| 思想显影七阶段状态机 | `reveal.js:1-120` | 阶段门禁逻辑（只允许回退或前进一格）经得起检验 |
| 回声场确定性布局 | `echo.js:148-170` | 刻意不用力导向图，保证节点位置可记忆，是正确取舍 |
| 授权闸门语义 | `store.js:135-156` | 关闭即删、连带失效、anonymous 硬拒，设计正确 |
| 演示语料与真实数据隔离原则 | `corpus.js` + 全站「演示模式」标注 | 合规基础，必须延续 |
| 动效降级双路径 | `tokens.css` + 各文件 guard | 19/19 覆盖，机制有效 |

---

## 11. 审计覆盖范围声明

| 已审 | 方式 |
|---|---|
| 10 个 HTML | 全部，逐页解析 `data-space` / 链接 / 脚本引用 / DOM 度量 |
| 17 个 CSS | 全部，token 解析 + 规则块提取 + 对比度计算 + 动效清点 |
| 16 个 JS | 存储路径、innerHTML 注入面、动效降级、重复实现、授权逻辑逐一检查 |
| 配置与依赖 | 20 种配置文件逐一核查存在性 |
| 路由跳转 | 全站内部链接逐条核对文件存在性 |
| 数据存储 | 静态搜索 + 运行时实测（含隐私边界测试） |
| AI 接口 / 后端 / 数据库 / 认证 / API | 全文模式搜索，以零命中证明不存在 |

| 未审 / 未覆盖 | 原因 |
|---|---|
| 逐屏目视验收 | 【已解除，见附录 A】截图接口已定位并修复，已完成 10 页 × 2 视口共 20 张真机截图（`qa/shots/`）。本文档 §6.1 与 §6.3 的视觉结论经目视复核后有两处需修正，列于附录 A |
| 真实移动设备 | 仅做 390px 视口模拟，未在真机验证 |
| 屏幕阅读器实测 | 仅做语义结构静态分析（heading outline、ARIA 属性），未用 NVDA/VoiceOver 实跑 |
| `qa/probe.js` | 为上一轮的废弃探测脚本，逻辑不完整，未纳入审计结论 |
| 跨浏览器 | 仅 Chromium。`color-mix()` 等特性在 Safari 16.4 以下的降级未验证 |

---

## 12. 阶段 0 结论

**技术架构**：零依赖纯静态前端。10 页 / 17 CSS / 16 JS / 共 8,298 行。

**后端状态**：**没有后端、没有数据库、没有用户认证、没有 API、没有真实模型接口。** 以上均由全文模式搜索零命中证明，不是推测。

**最严重问题**：未授权状态下用户原话被写入 sessionStorage，且产品宣称的「整份删除」无法清除它，自检脚本的盲区还让它通过了隐私检查（§7.1、§7.2）。这是一条**与产品核心承诺直接冲突**的缺陷，建议在进入阶段 1 之前先修。

**视觉问题定性**：对比度不足有明确根因，且范围可精确界定——**深色三页全部达标，浅色七页存在 8 组低于 AA 的组合**，主因是品牌强调色 `#A65D50` 本身只有 4.40:1 却被用在 10px 小字上，以及 `--fg-faint`(3.04) 被用作 placeholder 色。信息密度**不存在过高问题**，但 `lab.html` / `reflection.html` 相对密集，落地页行长 73 字偏长。视觉层次有真实缺口：**四页只有单一标题层级**，同时构成可访问性缺陷。

**动效系统**：完整。19 条动画 100% 被 reduced-motion 覆盖。但计划书点名的 6 个动效中，**TerrainMotion 与 TimeFold 两个未实现**。

### 12.1 审计后更新（修订记录）

本节记录阶段 0 交付后经复核发生的变更，与上述结论冲突时以本节为准。

| 项 | 原结论 | 现状 | 依据 |
|---|---|---|---|
| 截图能力 | 环境级失效，无法交付截图 | **已修复**：根因是 `setViewportSize()` 后首张 `Page.captureScreenshot` 必失败；已交付 `qa/shoot.js`，实测 20/20 成功 | 附录 A |
| 逐屏目视验收 | 未完成 | **已完成** 10 页 × 2 视口共 20 张，存于 `qa/shots/` | 附录 A.2 |
| 导航编号过浅 | 判定为对比度不足 | **撤回**。非当前项 `#6b6a64` = 4.89 达标；仅当前项红色 4.40 归入 `--mark` 小字问题 | 附录 A.3 |
| 输入区上下内边距不均 | 判定为不对称 | **撤回**。`.entry` 的 `padding: 18px 0` 上下对称 | 附录 A.3 |
| placeholder 严重度 | 高 | **降为中**。3.04 数值成立，但目视「未到影响识别」 | 附录 A.4 |
| 标签色 / `--mark` 小字 / 单一标题层级 | 高 | **维持**，已补实测数值 | 附录 A.4 |

`PROJECT_AUDIT_APPENDIX_A.md` 为本文档的正式附录，包含故障排除实验、修复代码与目视修正的完整证据链。

**按计划书第二章要求，阶段 0 审计结束。** 章节 12.1 的修订已并入；随后经用户确认进入阶段 1（见 `DESIGN_SYSTEM.md`），阶段 1 的全部改动记录在该文档的「变更清单」一节。
