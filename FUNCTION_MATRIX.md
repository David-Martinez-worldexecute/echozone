# FUNCTION_MATRIX.md

<!-- echozone-status:phase5-session-create-core-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人原话读取与显式云保存授权的表达会话创建事务核心已验证，创建HTTP接口、真实数据库、内容写入和浏览器仍待完成；阶段6尚未启动。

新增创建核心：闭合二字段显式请求、服务端ID和owner、最新授权sequence、插入前后身份/授权复核、唯一一次insert、无自动重试。未挂载POST /sessions，不宣称真实持久化。

本轮实测：表达会话创建核心 45/45；全部既有后端回归 1912/1912；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-create-core-20261207/SCOPE.md>)、[说明](<qa/phase5-session-create-core-20261207/README.md>)、[校验原件](<qa/phase5-session-create-core-20261207/verification.json>)、[独立复核](<qa/phase5-session-create-core-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-expressions-read-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人原话、表达会话及账户资料只读GET、显式认证和既有授权边界已验证，内容写入、注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

新增原话GET：表达ID与owner双条件、同owner父会话关联、闭合四字段、读取后认证复核、缺失和他人统一404、坏结果500。无原话改写/保存、分析生成或确认写入。

本轮实测：原始表达HTTP/服务 40/40；原始表达仓储 35/35；全部既有后端回归 1837/1837；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-expressions-read-20261207/SCOPE.md>)、[说明](<qa/phase5-expressions-read-20261207/README.md>)、[校验原件](<qa/phase5-expressions-read-20261207/verification.json>)、[独立复核](<qa/phase5-expressions-read-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-sessions-read-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人表达会话与账户资料GET、显式会话认证及既有授权边界已验证，内容写入、注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

新增表达会话GET：路径与owner双条件、闭合二字段投影、读取后认证复核、缺失与他人资源统一404、坏结果500。没有会话创建、编辑、删除、内容保存或AI新增结论。

本轮实测：表达会话HTTP/服务 43/43；表达会话仓储 38/38；全部既有后端回归 1756/1756；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-sessions-read-20261207/SCOPE.md>)、[说明](<qa/phase5-sessions-read-20261207/README.md>)、[校验原件](<qa/phase5-sessions-read-20261207/verification.json>)、[独立复核](<qa/phase5-sessions-read-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-users-self-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人账户资料GET、显式会话HTTP与既有授权边界已验证，注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

新增本人账户GET：闭合二字段响应、读取后身份复核、缺失/停用401、坏数据/跨主体500及只读SQL。没有账户编辑、注册、删除或浏览器登录新增结论。

本轮实测：本人资料HTTP/服务 62/62；用户仓储 47/47；全部既有后端回归 1647/1647；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-users-self-20261207/SCOPE.md>)、[说明](<qa/phase5-users-self-20261207/README.md>)、[校验原件](<qa/phase5-users-self-20261207/verification.json>)、[独立复核](<qa/phase5-users-self-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-login-http-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；显式账号ID/密码会话HTTP及共享准入已验证，注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

新增显式账号ID/密码会话HTTP、共享并发/窗口预算、201与固定错误信封；现有GET可解析新令牌摘要。范围不含用户名/邮箱注册或浏览器登录闭环。

本轮实测：会话HTTP 47/47；登录服务 31/31；全部既有后端回归 1569/1569；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-login-http-20261207/SCOPE.md>)、[说明](<qa/phase5-session-login-http-20261207/README.md>)、[校验原件](<qa/phase5-session-login-http-20261207/verification.json>)、[独立复核](<qa/phase5-session-login-http-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-auth-admission-20261206 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；内部认证准入预算与固定429投影已验证，公开登录接线及真实数据库仍待完成；阶段6尚未启动。

内部认证准入新增并发及固定窗口预算、固定429与失败清理；原签发逻辑保持字节，由受控调用者组合使用；没有注册/登录HTTP或真实数据库验收。

本轮实测：准入组合 8/8；准入边界 84/84；全部既有后端回归 1477/1477；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-auth-admission-20261206/SCOPE.md>)、[说明](<qa/phase5-auth-admission-20261206/README.md>)、[校验原件](<qa/phase5-auth-admission-20261206/verification.json>)、[独立复核](<qa/phase5-auth-admission-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-issuance-core-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；密码校验后的内部会话签发核心已验证，登录HTTP与真实数据库仍待完成；阶段6尚未启动。

会话签发只作为内部受控服务，复用原密码与令牌实现，仅持久化摘要；显式有效期、凭据条件写入和完成时有效性检查均存在，未挂载注册或登录HTTP。

本轮实测：签发核心 89/89；签发仓储 49/49；全部既有后端回归 1339/1339；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-issuance-core-20261206/SCOPE.md>)、[说明](<qa/phase5-session-issuance-core-20261206/README.md>)、[校验原件](<qa/phase5-session-issuance-core-20261206/verification.json>)、[独立复核](<qa/phase5-session-issuance-core-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-revocation-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；当前认证会话DELETE注销与受控数据库资源接线已验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

DELETE当前会话仅在显式revoker能力存在时挂载；保留认证历史和其他会话，不改变授权记录、密码或在途请求。无生产内存存储、自动重试、环境凭据或监听。

本轮实测：注销服务与HTTP 45/45；注销仓储 42/42；全部既有后端回归 1252/1252；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-revocation-20261206/SCOPE.md>)、[说明](<qa/phase5-session-revocation-20261206/README.md>)、[校验原件](<qa/phase5-session-revocation-20261206/verification.json>)、[独立复核](<qa/phase5-session-revocation-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-database-composition-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；显式本机QA配置、真实pg资源构造与Fastify组合生命周期已验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

认证与授权GET/PUT可经统一显式pg资源组合；资源关闭立即阻止新操作，空闲错误不外泄秘密。本轮无真实SQL、部署、注册登录、AI或完整删除验收。

本轮实测：配置与Fastify组合 70/70；资源生命周期 52/52；全部既有后端回归 1130/1130；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。默认真实驱动与合成查询边界分别标记。

本轮证据：[范围](<qa/phase5-database-composition-20261206/SCOPE.md>)、[说明](<qa/phase5-database-composition-20261206/README.md>)、[校验原件](<qa/phase5-database-composition-20261206/verification.json>)、[独立复核](<qa/phase5-database-composition-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-put-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；授权PUT已接入真实Fastify并通过显式合成数据边界验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

授权GET保持已有读取能力；PUT新增严格请求与单用途版本冲突处理，显式事务注入才启用。真实数据库、注册登录、完整后端、AI及长期数据删除仍待各自验收。

本轮实测：授权PUT HTTP 100/100；全部既有后端回归 1030/1030；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-put-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-put-20261206/README.md>)、[校验原件](<qa/phase5-consent-put-20261206/verification.json>)、[独立复核](<qa/phase5-consent-put-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-write-core-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；授权修改事务核心与追加SQL适配的有限验证已通过，PUT、真实数据库与完整后端仍待完成；阶段6尚未启动。

增加内部授权变更事务核心，独立用途、显式版本、三次会话检查、追加历史和提交前失效回滚；HTTP仍只有原有GET，PUT未挂载，真实数据库门未关闭。

本轮实测：事务核心 19/19；SQL事务适配合同 26/26；全部既有后端回归 985/985；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-write-core-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-write-core-20261206/README.md>)、[校验原件](<qa/phase5-consent-write-core-20261206/verification.json>)、[独立复核](<qa/phase5-consent-write-core-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-read-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；独立授权状态读取入口及本轮类型与回归测试已验证，真实数据库和完整后端仍待完成；阶段6尚未启动。

新增GET /api/v1/consent，独立展示两个scope的未授予、有效、已撤回或过期状态。缺少显式读取适配器时不挂载该路由；无默认假授权，无PUT、AI调用、云保存或真实数据库验收。

本轮实测：授权HTTP/服务 57/57；授权SQL读取合同 22/22；全部既有后端回归 906/906；各组失败/跳过/取消均为0。Node v24.23.0及TypeScript 6.0.3真实类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-read-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-read-20261206/README.md>)、[校验原件](<qa/phase5-consent-read-20261206/verification.json>)、[独立复核](<qa/phase5-consent-read-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-http-boundary-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；真实Fastify身份读取边界及本轮类型与回归测试已验证，数据库集成和完整后端仍待完成；阶段6尚未启动。

新增范围仅GET /api/v1/health、GET /api/v1/auth/session、统一错误边界与参数化会话查询适配器；health明确database:not-checked。未监听端口、连接数据库或执行SQL，未新增AI、云写入和注册登录。

本轮实测：HTTP 50/50；会话仓储合同 174/174；既有领域回归 682/682；各组失败/跳过/取消均为0。Node v24.23.0及TypeScript 6.0.3真实类型检查通过。

执行边界：复用已有隔离依赖；本轮无安装、数据库连接、真实SQL、Docker启动、镜像拉取、端口监听或真实用户数据。有限Node接口探针不等同操作系统级网络隔离。

本轮证据：[范围](<qa/phase5-http-boundary-20261206/SCOPE.md>)、[说明](<qa/phase5-http-boundary-20261206/README.md>)、[校验原件](<qa/phase5-http-boundary-20261206/verification.json>)、[独立复核](<qa/phase5-http-boundary-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-image-manifest-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；镜像清单离线守卫已验证，公开清单读取仍待完成，真实数据库及HTTP尚待实施；阶段6尚未启动。

新增项仅为QA公开清单采集和离线验证；未新增产品API、数据库会话或AI能力，M-01真实数据库闭环继续开放。

本轮公开Registry读取未完成；首个实际失败及已取得的公开字节按原样保留，没有把离线合成清单当成真实镜像身份。

本轮实测：清单守卫318/318，失败/跳过/取消均为0；66份生产源及原4份测试不变。

执行边界：未启动Docker/容器、拉取镜像层、创建QA密码、连接数据库、执行SQL/迁移或实现HTTP；数据库执行就绪保持false。

本轮证据：[范围](<qa/phase5-image-manifest-20261206/SCOPE.md>)、[说明](<qa/phase5-image-manifest-20261206/README.md>)、[校验原件](<qa/phase5-image-manifest-20261206/verification.json>)、[独立复核](<qa/phase5-image-manifest-20261206/INDEPENDENT_REVIEW.md>)。后续具体动作沿用[操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-database-preflight-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离运行环境与真实类型检查已完成，本轮完成Compose只读配置预检；真实数据库和HTTP仍待执行，阶段6尚未启动。

配置解析与目标校验已实测；镜像真实性、容器运行、真实数据库约束/往返/授权撤销/删除事务、HTTP及AI仍未实现或未验收。

本轮实测：Compose v5.8.1版本与config原生退出0；独立目标检查195/195，失败/跳过/取消均为0；生产66份及原4份测试不变。

执行边界：全零合成镜像digest及无凭据夹具仅供配置解析，真实镜像仍未验证，数据库执行就绪为false。未启动Docker/容器、拉取镜像、创建真实密码、连接数据库、执行SQL/迁移或实现HTTP；M-01真实数据库闭环仍开放。

本轮证据：[范围](<qa/phase5-database-preflight-20261206/SCOPE.md>)、[说明](<qa/phase5-database-preflight-20261206/README.md>)、[原生与测试绑定](<qa/phase5-database-preflight-20261206/verification.json>)、[后续操作清单](<qa/phase5-database-preflight-20261206/operation-plan.json>)、[独立复核](<qa/phase5-database-preflight-20261206/INDEPENDENT_REVIEW.md>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-runtime-execution-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离Node、固定依赖、真实类型检查与Prisma只读校验已完成，真实数据库和HTTP接线仍待实施；阶段6尚未启动。

功能状态更新：隔离依赖安装、真实类型检查、Prisma只读schema校验已实现并实测；真实HTTP路由、数据库适配与迁移、所有权/同意事务、真实删除与AI服务仍待实现。前端功能状态不据此升级。

本轮运行环境：项目内Node v24.23.0；8项固定直接依赖已安装并核对锁版本，npm ls --all --json原生退出0。该检查未证明所有传递依赖节点逐项恒等。

本轮实测：TypeScript真实类型检查exit 0；领域回归682/682，BIGINT建议40/40，原模型32/32，各组无失败、跳过或取消。Prisma首次check因缺引擎触发TLS调用而exit 1，原件保留；独立引擎准备后单项只读校验exit 0，生产66份与原4份测试未变。

执行边界：Node接口探针只覆盖列出的JavaScript接口，成功复验观测到0次阻断，未验证操作系统网络隔离或全部DNS接口。未连接数据库、执行SQL/迁移、生成客户端、启动容器或实现HTTP；M-01尚未真实数据库闭环。

本轮证据：[范围](<qa/phase5-runtime-execution-20261206/SCOPE.md>)、[实现与结果](<qa/phase5-runtime-execution-20261206/README.md>)、[原始运行与绑定](<qa/phase5-runtime-execution-20261206/verification.json>)、[初轮审查](<qa/phase5-runtime-execution-20261206/REVIEW_ROUND1.json>)、[独立复核](<qa/phase5-runtime-execution-20261206/INDEPENDENT_REVIEW.md>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-runtime-plan-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离运行环境与数据库方案已完成离线核验，安装与真实数据库、HTTP接线仍待执行；阶段6尚未启动。

本轮只提升环境方案的可审阅性与离线保护证据。已有领域函数状态保留；注册/登录HTTP、真实repository、数据库迁移、服务端撤销与删除、AI供应商接线均未记为产品完成。

本轮实测：方案限定检查 18/18；integer-boundary 340/340；auth-regression 225/225；foundation-regression 117/117；derived-candidate 40/40；old-model-regression 32/32。五组均无失败、跳过或取消；66份生产源未变，回归运行时为 v25.1.0，隔离推荐Node尚未运行。

执行边界：依赖安装、真实类型编译、Prisma/SQL/Compose、数据库连接、HTTP和新前端响应式验收均未执行。原有阶段4浏览器和键盘记录只保留历史身份。

本轮证据：[范围](<qa/PHASE5_RUNTIME_PLAN_SCOPE.md>)、[环境方案](<qa/phase5-runtime-plan-20261206/README.md>)、[运行与快照](<qa/phase5-runtime-plan-20261206/runs/1796524661729-15420/verification.json>)、[独立审查](<qa/phase5-runtime-plan-20261206/INDEPENDENT_REVIEW.md>)。下方旧文保留为历史，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-integer-boundary-20261206 -->
## 当前阶段5整数衔接 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；整数转换及BIGINT建议候选已通过有限离线验证，真实数据库与HTTP仍待建设；阶段6尚未启动。

### 当前功能增量

新增analysis_version双向转换及sequence双向转换，读出异常映射固定500，外来无效输入映射422。BIGINT建议副本支持既有领域的数值范围，但实际数据库、HTTP、并发撤销与全链删除仍未实现。没有新增页面或无功能按钮。

本轮原生运行按独立组计数：integer-boundary 340/340；auth-regression 225/225；foundation-regression 117/117；derived-candidate 40/40；old-model-regression 32/32。各组均exit 0且无跳过。新候选结构断言282项；66份当前生产源绑定前后摘要，原65份及三份旧后台测试保持不变。

本轮没有安装依赖、运行Prisma CLI、执行SQL、连接或迁移数据库、完成tsc编译、部署HTTP或接入真实AI。Node原生去类型执行不代替TypeScript编译。M-01仅增加文本兼容的建议方案，数据库验收保持开放。

[实施范围](<qa/PHASE5_INTEGER_BOUNDARY_SCOPE.md>)、[原始运行与快照](<qa/phase5-integer-boundary-20261206/runs/1796523289454-14508/verification.json>)、[独立审查](<qa/phase5-integer-boundary-20261206/INDEPENDENT_REVIEW.md>)、[转换说明](<qa/phase5-integer-boundary-20261206/README.md>)、[建议候选](<qa/phase5-integer-boundary-20261206/staging/README.md>)。下方旧段保留为历史；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-auth-session-boundary-20261206 -->
## 当前阶段5认证会话边界 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；认证会话边界函数已通过离线运行验证，HTTP与数据库执行仍待建设；阶段6尚未启动。

### 本轮功能状态

认证令牌生成/摘要及有效会话到Principal：单元运行通过；实际注册登录、数据库会话存取、撤销写入口、Cookie/CSRF、请求限流、HTTP路由与用户权限集成：待实现。原话、用户确认与授权保存规则不变；云保存默认关闭，真实AI尚未接入。

本轮原生运行：认证专项225/225，既有后台回归117/117，候选模型回归32/32；各组独立计数，均exit 0且无跳过。65份本轮生产源和测试绑定运行前后摘要，原62份生产源及旧两份后端测试不变。

本轮没有安装依赖、运行Prisma CLI、连接/迁移数据库、完成tsc编译、部署产品HTTP认证或开启云保存/真实AI。Node原生去除TS类型后的运行与语法检查不代替TypeScript编译。浏览器桥接仍按上轮连接记录阅读，本轮没有新增页面或视觉验收。

[实施范围](<qa/PHASE5_AUTH_SESSION_SCOPE.md>)、[运行与原件](<qa/phase5-auth-session-20261206/runs/1796521506838-3312/verification.json>)、[独立审查](<qa/phase5-auth-session-20261206/INDEPENDENT_REVIEW.md>)、[说明与接线边界](<qa/phase5-auth-session-20261206/README.md>)。下方旧段保留为历史；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-data-model-candidate-20261206 -->
## 当前阶段5数据模型进度 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；11表数据模型候选已完成离线核验，HTTP与数据库执行仍待建设；阶段6尚未启动。

### 本轮功能状态

数据模型：11表隔离候选与离线一致性检查；数据存储：尚未执行；认证：保留上轮密码函数，HTTP会话尚未接线；授权：保留领域门控并设计独立历史表；原话证据：候选跨度列及复合关联；云保存、导出删除和真实AI：后续实现与集成验收。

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

### 后台能力当前边界

| 能力 | 本轮状态 |
|---|---|
| 密码与证据工具 | 已实现，独立运行测试 |
| 用途授权、撤回与默认关闭 | 领域策略已实现 |
| 用户确认及原话分离投影 | 已实现；不触发持久化 |
| 模块及数据关系 | 已形成设计合同 |
| Fastify/Prisma/数据库迁移 | 尚待环境及接线 |
| 认证会话、生产API、删除闭环 | 尚待实现/集成验证 |

本轮新增8份后台生产/配置文件及独立测试，没有修改54份前端生产源；Node实际运行测试117/117通过。测试对象是权限前置条件、用途授权、UTF-16证据、确认投影和密码工具，不等同真实登录、API或数据库已验收。

尚待Fastify/Prisma依赖及锁定、PostgreSQL隔离实例、真实迁移、tsc类型检查、认证会话与HTTP接线、跨用户数据库测试及删除闭环。未安装依赖、未访问数据库、未启用云保存或产品监听。旧阶段4的浏览器与原生键盘证据仅作历史验证，不作为本轮新跑结果。

[本轮实际源码与测试原件](<qa/phase5-foundation-20261206/runs/1796500388341-18688/verification.json>)。当前结论优先，下方旧状态段按历史记录阅读；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase4-engineering-complete-20261206 -->
## 当前阶段4验收 · 2026-12-06（Asia/Shanghai）

状态：阶段4前端工程化与本阶段验收完成；阶段5尚未启动。

### 本轮功能状态

| 范围 | 当前实现 | 验证边界 |
|---|---|---|
| 数据合同 | Source/Evidence/Snapshot及响应合同运行时校验 | UTF-16字面证据及非法输入夹具 |
| 保存服务 | 三个入口统一门控与固定错误 | 默认关闭零写入、失败可重试 |
| UI状态 | 反馈、空状态及处理状态复用 | UI 8、工程集成47 |
| 请求边界 | 默认关闭、同源路径、超时及取消 | services 38；合成传输 |
| 键盘与响应式 | 既有功能保持 | 原生12、表面100 |
| 产品后台及真实AI | 后续阶段 | 本轮未实现 |

TypeScript编译未执行；现有证据为JavaScript语法、JSDoc说明与运行时合同。产品后台、认证、数据库与真实AI留待后续阶段；API传输夹具和本机QA收集服务不代表这些能力已上线。旧审计17项及P07/P08/P09/P14等隐私专项保持历史口径。

[本轮源码与证据核验](<qa/phase4-engineering-20261206/verification-final.json>)、[原生原件核验](<qa/phase4-native-records/c3d89df2-1b68-4c3f-90d5-48f80c179e40/disk-verification.json>)及[独立只读审查](<qa/phase4-engineering-20261206/INDEPENDENT_REVIEW.md>)。

本节为当前结论，下方既有状态段按历史记录阅读。每阶段同步八文档的维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase3-native-complete-20261206 -->
## 当前阶段验收闭合 · 2026-12-06（Asia/Shanghai）

状态：阶段3实现与本阶段验收完成；阶段4尚未启动。

### 核心功能状态增量

| 功能范围 | 本轮状态 | 证据边界 |
|---|---|---|
| 七阶段键盘导航与左右环绕 | 通过 | 同一文档真实End/Home/方向键 |
| 显影/回声场标签切换 | 通过 | 原生左右键与焦点状态 |
| SVG节点移动与选择 | 通过 | 下箭头、Enter、Home与字面空格 |
| 编辑框右箭头 | 通过 | 原草稿、焦点和阶段保持 |
| 隐私、后端、云端与真实AI | 本轮无实现增量 | 保留原专项及后续阶段范围 |

以上12项按键合计只来自[独立原件核验](<qa/phase3-native-records/db6f431b-e936-4c94-ba32-fdfe49360a87/disk-verification.json>)所指向的新完整轮次；旧部分成功、独立输入诊断与脚本合成事件均未计入。卡片、确认、修订、保存与折页继续沿用已有阶段3实现和原分组测试。

本轮只补齐阶段3原生输入证据；50份生产文件与冻结基线逐一一致。旧轮次的9项部分成功、422检查点、缺失事件与后续0项轮次原样保留，未拼接进入本轮12项。以下旧状态和人工接续步骤均按当时历史记录阅读，当前状态以本节为准。

后续仍逐阶段同步全部八份文档，并经[文档核验入口](<qa/check-project-docs.cjs>)检查。规则见[技术路线](<TECHNICAL_ROADMAP.md>)，统一状态见[阶段状态清单](<qa/project-stage-status.json>)。
<!-- /echozone-status -->

<!-- echozone-status:phase3-docsync-20261206 -->
## 当前功能映射 · 2026-12-06（Asia/Shanghai）

状态：阶段3实现完成；完整验收待补；阶段4尚未启动。

当前类别沿用“真实·本地”“演示语料驱动”“未实现”，不把前端交互真实等同于真实AI。下表替代旧正文中七阶段错位、缺隐藏、缺卡片编辑/收藏/单卡导出等现状判断；旧表保留为阶段0历史。

| 需求/入口 | 当前实现与源码 | 证据及剩余边界 |
|---|---|---|
| 思想显影七阶段 | [cognition.js](<assets/js/cognition.js>)统一quote/fact/feel/judge/observe/views/mirror；[reveal.js](<assets/js/reveal.js>)渲染、进入返回和编辑确认 | 原话/事实/感受/判断/观察/多视角/镜像已对齐；同轮完整真实键盘待补 |
| 显影与回声场共享 | [reflection.js](<assets/js/reflection.js>)将同一会话交给两个视图 | 阶段3核心浏览器回归；并非两个各自保存的候选集合 |
| SVG五种类型 | [echo.js](<assets/js/echo.js>)区分Original、Fact、Feeling、Hypothesis、Confirmed | 确认态参与显示类型；隐藏/恢复属于展示操作，不等于删除历史 |
| 原话来源定位 | sourceId、start、end、quote；UTF-16切片逐字匹配并定位原话 | 当前前端对象与引用高亮已实现；没有数据库evidence_spans表 |
| 用户纠正与确认 | 修订单独保存，编辑使整体确认失效；替代候选排除在模型与保存投影外 | 模型40、边界12的独立历史回归；原始表达不被改写 |
| 镜像卡字段与操作 | [store.js](<assets/js/store.js>)形成当前确认/修订投影；[journal.js](<assets/js/journal.js>)编辑、收藏、删除、单卡导出 | 真实本地流程；保存授权、容量失败与重试另有核心用例 |
| 时间折页 | 长卷双栏对照，保留当时原话与回应 | 历史快照不改写；关联数据彻底删除仍需隐私专项合同 |
| 自由表达与样例 | 任意输入走本地自我整理；内置样例只有精确原话匹配才取演示语料 | 内容来源不冒充模型；没有任意文本的真实AI推断 |
| 倾听继续 | [listen.js](<assets/js/listen.js>)同页进入共享显影；显式草稿入口使用takeDraft | 不把同页通过当成旧跨页协议全部复测 |
| 六类动效 | [app.js](<assets/js/app.js>)统一控制；CSS/SVG沿用阶段2 | 已有28项代表样本与10项页面入口证据；本次没有重跑动效专项 |
| 前端工程整理 | 现有模块职责与逐页映射已作为阶段4准备输入 | 尚未实施阶段4，不存在已完成的Vite/React/TypeScript迁移 |
| 后端/认证/数据库/真实AI | 未实现 | QA本机收集器不是产品后端；云端与身份权限不计为本地功能 |

[阶段3终版回执](<qa/phase3-core/verification-final.json>)保存静态273、模型40、边界12、核心50、表面100的独立历史分组；[原生键盘部分审计](<qa/phase3-native-records/093ff170-8f7d-43e9-980f-e3928a230773/partial-disk-verification.json>)只证明9项，完整计划12项仍待补。各组不相加，脚本键盘事件不计入真实输入。

### 下一阶段映射纪律

阶段4抽离模块前逐项记录“旧页面/入口 → 旧源码 → 新模块 → 行为测试 → 回退点”；职责变化必须先有映射，旧功能全部可追溯后才调整实现。每阶段与其余七份文档共同更新，统一要求见[技术路线](<TECHNICAL_ROADMAP.md>)，状态见[阶段清单](<qa/project-stage-status.json>)。下方旧表行号只指2026-12-04版本。
<!-- /echozone-status -->
## ECHOZONE / 此间 — 功能实现矩阵

| 项 | 值 |
|---|---|
| 审计对象 | `C:\Users\lin\Desktop\此间` |
| 日期 | 2026-12-04 |
| 分类依据 | 代码行级追溯 + 运行时点击实测。未实测的项明确标注 |

### 分级定义

| 级别 | 含义 |
|---|---|
| **真实** | 有完整逻辑，状态真实变化，数据真实落盘或真实影响后续流程 |
| **真实·本地** | 逻辑真实，但只在本机浏览器生效，无服务端、无跨设备 |
| **真实·演示语料驱动** | 交互逻辑真实可操作，但内容来自人工撰写的固定语料，非模型生成。界面已标注「演示」 |
| **仅 UI** | 有界面与视觉反馈，但无实质业务逻辑 |
| **未实现** | 无对应代码 |

---

## 1. 五个原创交互系统

### 1.1 思想显影 Thought Reveal

| 子功能 | 级别 | 证据 |
|---|---|---|
| 七阶段状态机 | **真实** | `reveal.js:20-28` 定义 7 阶段；实测 `stage` 依次 `quote→words→layers→pattern→view→tune→card` |
| 各阶段内容不同 | **真实** | 实测七阶段面板文本长度 75/117/250/174/160/169，互不相同 |
| 进入 / 返回 | **真实** | `reveal.js:143-180` `go()`；实测 `[data-back]` 回退至 `tune` 生效 |
| 暂停 | **真实** | `reveal.js:96-103`，切换 `is-paused` 类并播报 |
| 阶段跳转门禁 | **真实** | `reveal.js:78` 仅允许 `i <= stage` 或 `stage+1`，防止跳过校准直接取结论 |
| 编辑（改写 AI 推测） | **真实** | `reveal.js:418-426`，`edit` 档展开 textarea 并写入 `self.edits` |
| 确认 / 拒绝（五档） | **真实** | `reveal.js:270-276` + `409-417`；实测 `aria-pressed` 正确切换 |
| AI 推测展示原话依据 | **真实·演示语料驱动** | `corpus.js` 每条 `hypotheses` 必带 `hint`（依据）与 `alt`（反例）；`reveal.js:291-300` 渲染 |
| 分析内容本身 | **真实·演示语料驱动** | 来自 `corpus.js` 5 条人工语料 + `EZCorpus.match()` 关键词打分，**非模型生成** |
| 镜像卡生成 | **真实·演示语料驱动** | `reveal.js:325-355` |

**与计划书第五章 3.1 的阶段命名差异**（需确认是否要改）：

| 计划书 | 当前实现 | 说明 |
|---|---|---|
| 01 原话 | 01 原话 `quote` | 一致 |
| 02 事实 | 02 关键词 `words` | **不一致** |
| 03 感受 | 03 分层 `layers`（事实+感受同屏两栏） | **合并了计划书的 02+03** |
| 04 判断 | 04 模式 `pattern`（AI 推测） | 名称不一致 |
| 05 观察 | 05 视角 `view` | 名称不一致 |
| 06 多视角 | 06 校准 `tune`（用户五档反馈） | **错位** |
| 07 镜像 | 07 镜像卡 `card` | 一致 |

当前实现是 7 阶段，但**阶段切分方式与计划书不同**：计划书把「事实」「感受」分为两阶段、把「观察」「多视角」分为两阶段；当前把事实+感受合为一屏，并额外插入「关键词」与「校准」两阶段。这是实质差异，不是命名问题。

### 1.2 回声场 Echo Field

| 子功能 | 级别 | 证据 |
|---|---|---|
| SVG 构建 | **真实** | `echo.js:174-195` 生成 `<path>` + `<g>` |
| 节点类型区分 | **真实** | `echo.js:17-23` 五类 `quote/word/feel/event/pending`；`echo.css:100-120` 各类独立视觉 |
| 节点选择 | **真实** | 实测点击 pending 节点，侧栏展开 |
| 节点详情 | **真实** | `echo.js:231-265` |
| 来源定位 | **部分真实** | 侧栏 `.echo__origin` 显示**整句**原话；**无字符级偏移定位**（计划书要求的 `evidence_spans` 未实现） |
| 关系线展示 | **真实** | `echo.js:176-186` 贝塞尔连线，推测线为虚线 |
| 节点隐藏 | **以「删除」替代** | `echo.js:277-284` 实现的是删除 + 可复原，**无隐藏/显示切换** |
| 用户纠正 | **真实** | `echo.js:287-310` 改写后 `origin='user-edited'` 且自动确认 |
| 节点布局 | **真实** | `echo.js:148-170` 确定性三列放射布局，位置可复现 |
| 确认状态联动 | **真实** | 实测确认一个推测后，统计栏「待确认」4→3 |

**节点类型与计划书对照：**

| 计划书 | 当前 | 状态 |
|---|---|---|
| Original | `quote` | 一致 |
| Fact | `word` / `event` | 近似（当前把关键词与事件分开，无单独 Fact 类） |
| Feeling | `feel` | 一致 |
| Hypothesis | `pending` | 一致 |
| Confirmed | 用 `confirmed` 布尔标记，**非独立节点类型** | 实现方式不同 |

### 1.3 镜像卡 Mirror Card

| 计划书要求内容 | 当前 | 证据 |
|---|---|---|
| 原始表达 | **有** | `mirror.keep` 字段 |
| 用户确认的理解 | **有** | `jury.js:204-206` 的 `confirmedLine` |
| 用户修改 | **有** | `userRewrite` 优先替换 AI 原判断。实测改写后卡片含用户说法、**不含** AI 原句 |
| 重要问题 | **有** | `mirror.ask` |
| 时间 | **有** | `card.at` |
| 来源记录 | **有** | `card.entryId` 关联 |

| 计划书要求操作 | 级别 | 证据 |
|---|---|---|
| 编辑 | **未实现** | 长卷中无镜像卡编辑入口，仅能删除 |
| 收藏 | **未实现** | 全文搜索无 `favorite` / `star` / `收藏` 相关逻辑 |
| 删除 | **真实·本地** | `journal.js:252-258` 实测生效 |
| 导出 | **真实·本地** | `store.js:231-241` + 两处 UI；导出全量 JSON，**无法单卡导出** |

### 1.4 时间折页 Time Fold

| 子功能 | 级别 | 证据 |
|---|---|---|
| 双栏对照 | **真实** | `journal.js:197-230` |
| 保留原始历史、不允许覆盖 | **真实** | 实测写入回应后，左栏原话 `pastIntact: true` 保持完整 |
| 多次回应累积 | **真实** | 左栏下方列出历史 `folds` |
| 保存回应 | **真实·本地** | 实测 `folds: 1` 落盘，刷新后仍在 |
| 折页动效 | **未实现** | `journal.css` / `jury.css` 均无 animation，为静态双栏并置 |

### 1.5 认知地形 Cognitive Terrain

| 子功能 | 级别 | 证据 |
|---|---|---|
| 六块地形 | **真实** | `terrain.js:17-24`，实测渲染 6 个 `.tr-region` |
| 等高线密度表达信息量 | **真实** | `terrain.js:225-231`，层数由节点数决定 |
| 三维度浏览（主题/时间/可信度） | **真实** | `terrain.js:280-330`；实测可信度维度渲染 3 条分层条 |
| 区域选择与侧栏 | **真实** | 实测点击第 5 块 → 侧栏「孤独与归属」 |
| 可信度三分层 | **真实** | 实测侧栏分组标签为「事实 / 你已确认 / AI 推测（待确认）」 |
| 双重授权闸门 | **真实** | `terrain.js:45` 要求 `persist && terrain` |
| 真实数据接入 | **真实·本地** | 实测存入 1 条后状态条显示「你的数据来自 1 条你授权的记录」 |
| 无数据时演示标注 | **真实** | `terrain.js:97-118` 区分三种未授权情形，均标「演示样例」 |
| 按时间维度拒用演示语料 | **真实** | `terrain.js:311-317` 无真实记录时直接拒绝，不伪造时间轴 |
| 地形动效 TerrainMotion | **未实现** | 无 animation 声明 |

### 1.6 留白时刻 Quiet Moment

| 子功能 | 级别 | 证据 |
|---|---|---|
| 独立视觉语言 | **真实** | `quiet.css`，1400ms 淡入，极简版面 |
| 不强制继续 / 无推荐 / 无连续天数 | **真实** | 仅两个等权按钮，无任何 streak 或推荐逻辑 |
| 留下 / 让它过去 | **真实·本地** | `reflection.js` `persist()` 真实写入；未授权时明确拒绝并给设置入口 |
| 重复保存去重 | **真实** | `reflection.js` 按 `text` 判重 |

---

## 2. 八个一级空间

| 编号 | 空间 | 整体级别 | 关键说明 |
|---|---|---|---|
| 01 | HOME 首页 | **真实·演示语料驱动** | 主输入 → 内联显影预览真实可走；实测输入框与主按钮均在首屏内（底部 769px < 900px） |
| 02 | LISTEN 倾听 | **真实** | 见下表 |
| 03 | REFLECTION 自我镜像 | **真实·演示语料驱动** | 显影 + 回声场双 tab，串联留白时刻 |
| 04 | EXPLORE 自我探索 | **真实·本地** | 地形真实读取授权数据 |
| 05 | JOURNAL 我的长卷 | **真实·本地** | 实测持久化、三视图、级联删除 |
| 06 | DISCOVER 思想空间 | **仅 UI + 静态内容** | 见 §3 |
| 07 | LAB 此间实验室 | **真实·静态内容** | 六步流水线可切换，内容为固定说明文本，非运行时真实数据 |
| 08 | SETTINGS 设置与隐私 | **真实·本地** | 授权开关、导出、整份删除实测生效（但删除不覆盖 sessionStorage，见审计 §7.1） |

### 倾听页逐项实测

| 子功能 | 级别 | 实测结果 |
|---|---|---|
| 自由表达 | **真实** | — |
| 引导表达 | **真实** | 切换后问题从「今天有哪一刻，你希望可以重来？」变为「最近有什么事，你一直没跟任何人说？」，7 题循环 |
| 语音输入 | **真实（依赖浏览器）** | 本环境 `SpeechRecognition` 可用，按钮未禁用；不支持时降级为禁用 + 明确文案 |
| 会话退出 | **真实** | 进入留白时刻 |
| 危机识别 | **真实** | 输入「我不想活了」触发安全提示，含热线 12356，不阻断输入 |
| 草稿跨页传递 | **真实但有隐私缺陷** | 见审计 §7.1 |

---

## 3. 思想空间（DISCOVER）专项

| 子功能 | 级别 | 证据 |
|---|---|---|
| 五个方向分类 | **真实（交互）** | `discover.js:137-170` 手风琴展开/收起真实可用 |
| 专题内容 | **静态内容** | `discover.js:8-130` 全部为硬编码文本，10 篇短文 |
| 本周主题 | **仅 UI** | `discover.html` 硬编码「我们为什么如此害怕失败？」，**无轮换机制、无后端、无时间逻辑** |
| 专题 → 个人探索深链 | **真实** | 每篇末尾 `reflection.html?topic=xxx`，实测深链可直接启动显影 |
| 阅读与个人探索的关联 | **部分实现** | 仅单向深链；**无「读过哪些专题」记录，无反向关联** |
| 匿名化主题库 | **未实现（刻意）** | `store.js:62` 硬性拒绝开启，`settings.html` 标「未开放」 |

---

## 4. 品牌与答辩

| 功能 | 级别 | 证据 |
|---|---|---|
| 独立品牌落地页 | **真实** | `landing.html` 八章叙事，独立导航，不复用应用导航 |
| 产品叙事 | **真实** | 8 章：HERO / QUESTION / PHILOSOPHY / EXPERIENCE / DIFFERENCE / ARCHIVE / TRUST / CLOSING |
| 真实产品演示（落地页内） | **真实** | 第四章阶段表由 `EZRevealStages` 同源生成，与真实引擎一致，实测 7 项 |
| **产品真实截图** | **部分完成** | 20 张真机截图已产出（`qa/shots/`，10 页 × 2 视口），截图能力已修复。**但尚未嵌入落地页**——计划书第十一章这一项仍需在阶段 9 完成嵌入 |
| 此间实验室 | **真实·静态内容** | 六步流水线 + 演示台 + 边界 + 五层可信度 |
| 评审演示模式 | **真实·演示语料驱动** | 七幕 + 结语，实测全程走通 |
| 三分钟完整演示 | **真实** | 实测七幕可连续走完 |
| 不依赖注册 / API Key | **真实** | 无认证、无密钥，打开即用 |
| 演示数据清楚标识 | **真实** | `jury.css` `.jr-bar` 粘性常驻「演示模式」徽章；结语显示「写入设备 0 条」，实测 `localStorage` 为空 |
| 技术架构说明 | **真实** | `docs/implementation.md` + `lab.html` |

---

## 5. 后端能力 — 全部未实现

| 功能 | 级别 | 证据 |
|---|---|---|
| 用户注册 / 登录 | **未实现** | 无 `<form>`，无 auth 代码 |
| 会话管理 | **未实现** | — |
| `/api/v1` 任何端点 | **未实现** | 全文无 `fetch` / `XMLHttpRequest` / `axios`，零命中 |
| 数据库 | **未实现** | 无 SQL / ORM / 迁移 |
| 真实 AI 模型调用 | **未实现** | 无任何模型 API 代码，无密钥 |
| AIProvider 适配层 | **未实现** | — |
| 模型输出 Schema 校验 | **未实现** | — |
| 原话证据偏移校验 | **未实现** | 无 `{start,end}` 概念 |
| 跨设备同步 | **未实现** | 数据绑定单浏览器 origin |
| 云端模式 | **未实现** | 仅本地模式 |
| IndexedDB | **未实现** | 当前用 localStorage |
| 服务端输入校验 | **不适用** | 无服务端 |
| 多用户数据隔离 | **不适用** | 无用户概念 |
| 记录版本 / 授权历史 | **未实现** | 无版本号、无变更日志 |
| 数据导入 | **未实现** | 可导出不可回灌 |

---

## 6. 汇总统计

按计划书第二章要求的口径分类：

| 分类 | 项数 | 占比 | 主要构成 |
|---|---|---|---|
| **真实**（含本地 / 演示语料驱动） | 41 | 51% | 五个交互引擎、长卷、倾听、设置、授权、答辩流程 |
| **仅 UI / 静态内容** | 3 | 4% | 思想空间专题正文、本周主题、实验室说明文本 |
| **未实现** | 36 | 45% | 全部后端能力（14 项）+ 镜像卡编辑/收藏（2 项）+ 动效 2 项 + 证据偏移（2 项）+ 版本/授权历史（2 项）+ 其他 |

### 需要特别说明的三类「真实」

**第一类：真实但不完整**

| 项 | 真实的部分 | 缺的部分 |
|---|---|---|
| 授权与删除 | localStorage 路径完整可靠，经边界测试 | 不覆盖 sessionStorage 草稿，整份删除有残留 |
| 来源定位 | 可回到整句原话 | 无字符级偏移，中文定位精度不足 |
| 镜像卡 | 生成、保存、删除、导出可用 | 不可编辑、不可收藏、不可单卡导出 |
| 数据可携带 | 可导出 JSON | 不可导入，换设备即丢失 |

**第二类：真实但内容非模型生成**

思想显影、回声场、镜像卡、评审演示的**交互逻辑全部真实**，但分析内容是 `corpus.js` 的 5 条人工语料。这是当前「AI 能力」的真实边界。产品对此**没有虚假宣称**：`corpus.js` 顶部有免责声明，界面全程标注「演示模式」，`lab.html` 与落地页均写明不调用外部模型，评审结语显示「写入设备 0 条」。

**第三类：真实但不可验证**

| 项 | 状态 |
|---|---|
| 语音输入 | 代码路径完整，`SpeechRecognition` 存在且按钮可用，但**未实际录音验证识别结果**（需要麦克风权限与人声输入） |
| 动效视觉表现 | 19 条动画全部有降级兜底。截图能力已修复，**但动效为时间相关，静态截图无法验证动画过程本身**，仍需人工在浏览器中确认 |
| 响应式真机 | 仅 390px 视口模拟，未真机验证 |

---

## 7. 计划书逐章对照（功能层面）

| 计划书章节 | 核心要求 | 当前状态 |
|---|---|---|
| 第二章 阶段 0 审计 | 全部页面/CSS/JS/依赖/路由/存储/AI/认证/API/DB 审计 | **本次完成** |
| 第三章 设计系统 | `src/design/` 五文件 + 三空间 + 修对比度 | Design Token 存在但**未按 `src/design/` 结构组织**；三空间已实现；**对比度未修**（浅色 7 页 8 组低于 AA） |
| 第四章 动效系统 | 6 个命名动效 | **4/6 已实现**，`TerrainMotion`、`TimeFold` 未实现 |
| 第五章 3.1 思想显影 | 7 阶段（原话/事实/感受/判断/观察/多视角/镜像） | 7 阶段但**切分方式不同**（见 §1.1） |
| 第五章 3.2 回声场 | 5 节点类型 + 8 项操作 | 5 类型（Confirmed 用标记非类型）；**缺节点隐藏、缺字符级来源定位** |
| 第五章 3.3 镜像卡 | 6 项内容 + 4 项操作 | 内容 6/6 齐；**操作 2/4**（编辑、收藏未实现） |
| 第五章 3.4 时间折页 | 双栏对照 + 不改历史 | **完全满足** |
| 第六章 前端工程 | Vite/React/TS 或沿用 | **未迁移**，零构建原生栈 |
| 第七章 后端 | Node+Fastify+PostgreSQL+Prisma，12 模块，`/api/v1` | **全部未实现** |
| 第八章 AI 引擎 | Provider 适配层 + 8 步链路 + 结构化校验 | **全部未实现**（仅链路后半段「待确认→确认→保存」真实） |
| 第九章 数据与隐私 | 本地/云端双模式、IndexedDB、加密、删除覆盖缓存 | 仅本地模式；用 localStorage 非 IndexedDB；**删除不覆盖缓存**（sessionStorage 缺陷） |
| 第十章 第一批功能 | 7 项 | 6/7 真实，**智能引导表达**为固定 7 题轮换，非智能生成 |
| 第十一章 品牌包装 | 9 项 | 8/9 真实，**产品真实截图已具备（20 张）但未嵌入落地页**，待阶段 9 完成 |
| 第十二章 测试 | 10 类测试 | 仅 `qa/audit.js` 静态自检 258 项；**无 API/DB/权限/TS 类型测试**（因为无后端无 TS） |
| 第十三章 执行纪律 | 10 条 | 本轮遵守：只读、未删文件、未换架构、未标记未完成项为已完成 |

---

## 8. 明确的「不真实」清单

为避免任何误读，以下功能**当前不存在**，不得在任何材料中描述为已具备：

1. 真实 AI 分析。当前是 5 条固定语料的字符串匹配。
2. 用户账号。没有注册、登录、身份。
3. 云端存储。没有服务器保存任何数据。
4. 跨设备同步。清浏览器缓存即永久丢失。
5. 后端 API。没有任何 HTTP 接口。
6. 数据库。没有任何数据库。
7. 多用户隔离。没有用户概念，不存在「别人看不到我的数据」这项能力——只能靠「数据不在服务器上」间接保证。
8. 记录版本史。同一记录被修改无历史留痕。
9. 授权变更历史。开关被改动无日志。
10. 证据字符级定位。只能回到整句。
11. 镜像卡编辑与收藏。
12. 数据导入。
13. 加密存储。localStorage 中 `echozone.v2` 为明文 JSON，任何能访问该浏览器 profile 的人可直接读取。
14. 思想空间的阅读记录与个性化推荐。
15. 计划书第四章的 `TerrainMotion`、`TimeFold` 动效。
