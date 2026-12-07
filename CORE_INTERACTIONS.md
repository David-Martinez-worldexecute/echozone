# ECHOZONE V2.0 · 阶段3交付记录

<!-- echozone-status:phase5-session-create-core-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人原话读取与显式云保存授权的表达会话创建事务核心已验证，创建HTTP接口、真实数据库、内容写入和浏览器仍待完成；阶段6尚未启动。

新增表达会话创建事务核心：请求必须显式cloudSave:true并绑定授权sequence，事务内身份和cloud-save授权在insert前后复核；只返回表达会话元数据，没有挂载创建HTTP接口。

本轮实测：表达会话创建核心 45/45；全部既有后端回归 1912/1912；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-create-core-20261207/SCOPE.md>)、[说明](<qa/phase5-session-create-core-20261207/README.md>)、[校验原件](<qa/phase5-session-create-core-20261207/verification.json>)、[独立复核](<qa/phase5-session-create-core-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-expressions-read-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人原话、表达会话及账户资料只读GET、显式认证和既有授权边界已验证，内容写入、注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

GET /api/v1/expressions/:expressionId只返回本人原始表达与所属会话、创建时间；读取后复核同一认证用户与会话。原话空白、换行、组合字符和表情原样保留，不改写或截断，不授予保存/AI权限。

本轮实测：原始表达HTTP/服务 40/40；原始表达仓储 35/35；全部既有后端回归 1837/1837；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-expressions-read-20261207/SCOPE.md>)、[说明](<qa/phase5-expressions-read-20261207/README.md>)、[校验原件](<qa/phase5-expressions-read-20261207/verification.json>)、[独立复核](<qa/phase5-expressions-read-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-sessions-read-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人表达会话与账户资料GET、显式会话认证及既有授权边界已验证，内容写入、注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

GET /api/v1/sessions/:sessionId只返回本人表达会话ID与创建时间；认证会话与表达会话分离。缺失或他人资源统一404；读取后复核同一认证用户与会话，不授予保存权限。

本轮实测：表达会话HTTP/服务 43/43；表达会话仓储 38/38；全部既有后端回归 1756/1756；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-sessions-read-20261207/SCOPE.md>)、[说明](<qa/phase5-sessions-read-20261207/README.md>)、[校验原件](<qa/phase5-sessions-read-20261207/verification.json>)、[独立复核](<qa/phase5-sessions-read-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-users-self-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；本人账户资料GET、显式会话HTTP与既有授权边界已验证，注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

GET /api/v1/users/me只返回本人userId和创建时间；无请求身份参数。读取后复核同一用户与会话，缺失/停用/撤销401，跨用户或坏数据500；不授予云保存权限。

本轮实测：本人资料HTTP/服务 62/62；用户仓储 47/47；全部既有后端回归 1647/1647；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-users-self-20261207/SCOPE.md>)、[说明](<qa/phase5-users-self-20261207/README.md>)、[校验原件](<qa/phase5-users-self-20261207/verification.json>)、[独立复核](<qa/phase5-users-self-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-login-http-20261207 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；显式账号ID/密码会话HTTP及共享准入已验证，注册、浏览器登录与真实数据库仍待完成；阶段6尚未启动。

显式配置后POST /api/v1/auth/session接收账号ID与密码并返回201；默认404。共享准入覆盖凭证查询、真实口令验证和条件签发，固定401/429/500；令牌仅响应运输。

本轮实测：会话HTTP 47/47；登录服务 31/31；全部既有后端回归 1569/1569；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-login-http-20261207/SCOPE.md>)、[说明](<qa/phase5-session-login-http-20261207/README.md>)、[校验原件](<qa/phase5-session-login-http-20261207/verification.json>)、[独立复核](<qa/phase5-session-login-http-20261207/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-auth-admission-20261206 -->
## 当前状态（2026-12-07）

状态：阶段5进行中；内部认证准入预算与固定429投影已验证，公开登录接线及真实数据库仍待完成；阶段6尚未启动。

新增共享的认证工作准入门：显式并发/窗口预算、满额固定429、无排队、失败后释放并发但保留窗口消耗；公开登录HTTP仍未挂载。

本轮实测：准入组合 8/8；准入边界 84/84；全部既有后端回归 1477/1477；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-auth-admission-20261206/SCOPE.md>)、[说明](<qa/phase5-auth-admission-20261206/README.md>)、[校验原件](<qa/phase5-auth-admission-20261206/verification.json>)、[独立复核](<qa/phase5-auth-admission-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-issuance-core-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；密码校验后的内部会话签发核心已验证，登录HTTP与真实数据库仍待完成；阶段6尚未启动。

新增内部密码校验到会话签发核心：凭据快照、真实scrypt、写前新时间、摘要持久化和写后有效期。用户名解析与登录HTTP尚未实现。

本轮实测：签发核心 89/89；签发仓储 49/49；全部既有后端回归 1339/1339；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-issuance-core-20261206/SCOPE.md>)、[说明](<qa/phase5-session-issuance-core-20261206/README.md>)、[校验原件](<qa/phase5-session-issuance-core-20261206/verification.json>)、[独立复核](<qa/phase5-session-issuance-core-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-session-revocation-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；当前认证会话DELETE注销与受控数据库资源接线已验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

新增DELETE /api/v1/auth/session：严格Bearer复用既有身份，认证后重新取写入时间，仅软撤回当前会话；响应只含revoked:true，不接受body/query选择用户或会话。

本轮实测：注销服务与HTTP 45/45；注销仓储 42/42；全部既有后端回归 1252/1252；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。查询与故障数据均为有限显式夹具，通信错误后的写入结果仍可能不确定。

本轮证据：[范围](<qa/phase5-session-revocation-20261206/SCOPE.md>)、[说明](<qa/phase5-session-revocation-20261206/README.md>)、[校验原件](<qa/phase5-session-revocation-20261206/verification.json>)、[独立复核](<qa/phase5-session-revocation-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-database-composition-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；显式本机QA配置、真实pg资源构造与Fastify组合生命周期已验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

新增显式数据库组合入口：同一受控Pool供应既有认证、授权GET与PUT事务；默认真实pg Pool仅构造和关闭，health仍为database:not-checked。无自动监听或环境凭据。

本轮实测：配置与Fastify组合 70/70；资源生命周期 52/52；全部既有后端回归 1130/1130；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实秘密或用户数据。默认真实驱动与合成查询边界分别标记。

本轮证据：[范围](<qa/phase5-database-composition-20261206/SCOPE.md>)、[说明](<qa/phase5-database-composition-20261206/README.md>)、[校验原件](<qa/phase5-database-composition-20261206/verification.json>)、[独立复核](<qa/phase5-database-composition-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-put-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；授权PUT已接入真实Fastify并通过显式合成数据边界验证，真实数据库与完整后端仍待完成；阶段6尚未启动。

PUT /api/v1/consent仅在显式注入consentTransactions时启用；严格Bearer身份、单用途grant/revoke与expectedSequence接入既有追加事务核心。默认无适配器时404，原GET独立且行为保持，授权修改本身不代表云数据写入资格。

本轮实测：授权PUT HTTP 100/100；全部既有后端回归 1030/1030；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-put-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-put-20261206/README.md>)、[校验原件](<qa/phase5-consent-put-20261206/verification.json>)、[独立复核](<qa/phase5-consent-put-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-write-core-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；授权修改事务核心与追加SQL适配的有限验证已通过，PUT、真实数据库与完整后端仍待完成；阶段6尚未启动。

新增内部changeConsent事务核心，明确单用途grant/revoke与expectedSequence；追加历史而非覆盖旧记录。现有GET和确认流程保持原样，没有新增PUT入口或默认云保存资格。

本轮实测：事务核心 19/19；SQL事务适配合同 26/26；全部既有后端回归 985/985；各组失败/跳过/取消均为0。固定Node24.23.0及TypeScript6.0.3类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-write-core-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-write-core-20261206/README.md>)、[校验原件](<qa/phase5-consent-write-core-20261206/verification.json>)、[独立复核](<qa/phase5-consent-write-core-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-consent-read-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；独立授权状态读取入口及本轮类型与回归测试已验证，真实数据库和完整后端仍待完成；阶段6尚未启动。

新增只读GET /api/v1/consent；cloud-save与ai-analysis分别读取，缺授权默认未授予。读取后复核会话并按完成时钟计算过期；读取结果不授予保存或AI执行资格，原有确认与写入策略保持原样。

本轮实测：授权HTTP/服务 57/57；授权SQL读取合同 22/22；全部既有后端回归 906/906；各组失败/跳过/取消均为0。Node v24.23.0及TypeScript 6.0.3真实类型检查通过。

执行边界：复用既有隔离依赖，无安装、数据库连接、真实SQL、Docker操作、监听、真实AI或用户数据。有限Node接口探针不构成操作系统级隔离。

本轮证据：[范围](<qa/phase5-consent-read-20261206/SCOPE.md>)、[说明](<qa/phase5-consent-read-20261206/README.md>)、[校验原件](<qa/phase5-consent-read-20261206/verification.json>)、[独立复核](<qa/phase5-consent-read-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-http-boundary-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；真实Fastify身份读取边界及本轮类型与回归测试已验证，数据库集成和完整后端仍待完成；阶段6尚未启动。

新增只读身份读取入口：请求中的Bearer经既有会话服务转换为服务端Principal，仅返回userId/sessionId；前端保存、用户确认、云同意及原生键盘行为保持原样，尚未接入真实注册登录。

本轮实测：HTTP 50/50；会话仓储合同 174/174；既有领域回归 682/682；各组失败/跳过/取消均为0。Node v24.23.0及TypeScript 6.0.3真实类型检查通过。

执行边界：复用已有隔离依赖；本轮无安装、数据库连接、真实SQL、Docker启动、镜像拉取、端口监听或真实用户数据。有限Node接口探针不等同操作系统级网络隔离。

本轮证据：[范围](<qa/phase5-http-boundary-20261206/SCOPE.md>)、[说明](<qa/phase5-http-boundary-20261206/README.md>)、[校验原件](<qa/phase5-http-boundary-20261206/verification.json>)、[独立复核](<qa/phase5-http-boundary-20261206/INDEPENDENT_REVIEW.md>)。后续沿用[数据库操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-image-manifest-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；镜像清单离线守卫已验证，公开清单读取仍待完成，真实数据库及HTTP尚待实施；阶段6尚未启动。

本轮补齐未来QA数据库镜像身份的只读核验工具，现有交互保持原样；owner/consent、确认与删除仍需真实事务和HTTP接线。

本轮公开Registry读取未完成；首个实际失败及已取得的公开字节按原样保留，没有把离线合成清单当成真实镜像身份。

本轮实测：清单守卫318/318，失败/跳过/取消均为0；66份生产源及原4份测试不变。

执行边界：未启动Docker/容器、拉取镜像层、创建QA密码、连接数据库、执行SQL/迁移或实现HTTP；数据库执行就绪保持false。

本轮证据：[范围](<qa/phase5-image-manifest-20261206/SCOPE.md>)、[说明](<qa/phase5-image-manifest-20261206/README.md>)、[校验原件](<qa/phase5-image-manifest-20261206/verification.json>)、[独立复核](<qa/phase5-image-manifest-20261206/INDEPENDENT_REVIEW.md>)。后续具体动作沿用[操作方案](<qa/phase5-database-preflight-20261206/operation-plan.json>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-database-preflight-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离运行环境与真实类型检查已完成，本轮完成Compose只读配置预检；真实数据库和HTTP仍待执行，阶段6尚未启动。

本轮仅验证未来QA数据库配置指向约定目标，未改变核心交互；身份、owner/consent和删除仍需真实数据库事务及HTTP验收。

本轮实测：Compose v5.8.1版本与config原生退出0；独立目标检查195/195，失败/跳过/取消均为0；生产66份及原4份测试不变。

执行边界：全零合成镜像digest及无凭据夹具仅供配置解析，真实镜像仍未验证，数据库执行就绪为false。未启动Docker/容器、拉取镜像、创建真实密码、连接数据库、执行SQL/迁移或实现HTTP；M-01真实数据库闭环仍开放。

本轮证据：[范围](<qa/phase5-database-preflight-20261206/SCOPE.md>)、[说明](<qa/phase5-database-preflight-20261206/README.md>)、[原生与测试绑定](<qa/phase5-database-preflight-20261206/verification.json>)、[后续操作清单](<qa/phase5-database-preflight-20261206/operation-plan.json>)、[独立复核](<qa/phase5-database-preflight-20261206/INDEPENDENT_REVIEW.md>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-runtime-execution-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离Node、固定依赖、真实类型检查与Prisma只读校验已完成，真实数据库和HTTP接线仍待实施；阶段6尚未启动。

复核结论：现有核心交互与前后端调用边界保持原实现；本轮验证领域模块可通过真实类型检查和领域回归。认证、owner/consent及删除仍需数据库事务与真实HTTP接线后验收。

本轮运行环境：项目内Node v24.23.0；8项固定直接依赖已安装并核对锁版本，npm ls --all --json原生退出0。该检查未证明所有传递依赖节点逐项恒等。

本轮实测：TypeScript真实类型检查exit 0；领域回归682/682，BIGINT建议40/40，原模型32/32，各组无失败、跳过或取消。Prisma首次check因缺引擎触发TLS调用而exit 1，原件保留；独立引擎准备后单项只读校验exit 0，生产66份与原4份测试未变。

执行边界：Node接口探针只覆盖列出的JavaScript接口，成功复验观测到0次阻断，未验证操作系统网络隔离或全部DNS接口。未连接数据库、执行SQL/迁移、生成客户端、启动容器或实现HTTP；M-01尚未真实数据库闭环。

本轮证据：[范围](<qa/phase5-runtime-execution-20261206/SCOPE.md>)、[实现与结果](<qa/phase5-runtime-execution-20261206/README.md>)、[原始运行与绑定](<qa/phase5-runtime-execution-20261206/verification.json>)、[初轮审查](<qa/phase5-runtime-execution-20261206/REVIEW_ROUND1.json>)、[独立复核](<qa/phase5-runtime-execution-20261206/INDEPENDENT_REVIEW.md>)。历史正文原样保留，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-runtime-plan-20261206 -->
## 当前状态（2026-12-06）

状态：阶段5进行中；隔离运行环境与数据库方案已完成离线核验，安装与真实数据库、HTTP接线仍待执行；阶段6尚未启动。

本轮复核交互与权限链路：身份、保存许可和原话/假设/确认内容的分离规则保持原状。候选安装清单不建立登录会话，不产生真实API或数据库记录；后续仍须真实身份和授权事务。

本轮实测：方案限定检查 18/18；integer-boundary 340/340；auth-regression 225/225；foundation-regression 117/117；derived-candidate 40/40；old-model-regression 32/32。五组均无失败、跳过或取消；66份生产源未变，回归运行时为 v25.1.0，隔离推荐Node尚未运行。

执行边界：依赖安装、真实类型编译、Prisma/SQL/Compose、数据库连接、HTTP和新前端响应式验收均未执行。原有阶段4浏览器和键盘记录只保留历史身份。

本轮证据：[范围](<qa/PHASE5_RUNTIME_PLAN_SCOPE.md>)、[环境方案](<qa/phase5-runtime-plan-20261206/README.md>)、[运行与快照](<qa/phase5-runtime-plan-20261206/runs/1796524661729-15420/verification.json>)、[独立审查](<qa/phase5-runtime-plan-20261206/INDEPENDENT_REVIEW.md>)。下方旧文保留为历史，维护入口为[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-integer-boundary-20261206 -->
## 当前阶段5整数衔接 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；整数转换及BIGINT建议候选已通过有限离线验证，真实数据库与HTTP仍待建设；阶段6尚未启动。

### 当前交互与存储边界

本轮仅补领域数字与数据库bigint的严格转换；原话、用户确认、七阶段显影、回声场和保存授权规则未改变。转换成功不建立身份或授予保存权限；真实repository仍须重核身份、归属、用途授权和分析版本。

本轮原生运行按独立组计数：integer-boundary 340/340；auth-regression 225/225；foundation-regression 117/117；derived-candidate 40/40；old-model-regression 32/32。各组均exit 0且无跳过。新候选结构断言282项；66份当前生产源绑定前后摘要，原65份及三份旧后台测试保持不变。

本轮没有安装依赖、运行Prisma CLI、执行SQL、连接或迁移数据库、完成tsc编译、部署HTTP或接入真实AI。Node原生去类型执行不代替TypeScript编译。M-01仅增加文本兼容的建议方案，数据库验收保持开放。

[实施范围](<qa/PHASE5_INTEGER_BOUNDARY_SCOPE.md>)、[原始运行与快照](<qa/phase5-integer-boundary-20261206/runs/1796523289454-14508/verification.json>)、[独立审查](<qa/phase5-integer-boundary-20261206/INDEPENDENT_REVIEW.md>)、[转换说明](<qa/phase5-integer-boundary-20261206/README.md>)、[建议候选](<qa/phase5-integer-boundary-20261206/staging/README.md>)。下方旧段保留为历史；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-auth-session-boundary-20261206 -->
## 当前阶段5认证会话边界 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；认证会话边界函数已通过离线运行验证，HTTP与数据库执行仍待建设；阶段6尚未启动。

### 当前交互与身份边界

本轮新增认证会话令牌与可信Principal建立函数，只有真实服务端查找适配器返回有效会话与账户数据，才可形成身份。客户端自报owner或Principal不是身份来源。身份成立仍不自动取得cloud-save或ai-analysis授权，保存仍需后续事务重核。页面输入、七阶段显影、回声场、镜像卡和历史恢复逻辑本轮均未改动。

本轮原生运行：认证专项225/225，既有后台回归117/117，候选模型回归32/32；各组独立计数，均exit 0且无跳过。65份本轮生产源和测试绑定运行前后摘要，原62份生产源及旧两份后端测试不变。

本轮没有安装依赖、运行Prisma CLI、连接/迁移数据库、完成tsc编译、部署产品HTTP认证或开启云保存/真实AI。Node原生去除TS类型后的运行与语法检查不代替TypeScript编译。浏览器桥接仍按上轮连接记录阅读，本轮没有新增页面或视觉验收。

[实施范围](<qa/PHASE5_AUTH_SESSION_SCOPE.md>)、[运行与原件](<qa/phase5-auth-session-20261206/runs/1796521506838-3312/verification.json>)、[独立审查](<qa/phase5-auth-session-20261206/INDEPENDENT_REVIEW.md>)、[说明与接线边界](<qa/phase5-auth-session-20261206/README.md>)。下方旧段保留为历史；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase5-data-model-candidate-20261206 -->
## 当前阶段5数据模型进度 · 2026-12-06（Asia/Shanghai）

状态：阶段5进行中；11表数据模型候选已完成离线核验，HTTP与数据库执行仍待建设；阶段6尚未启动。

### 本轮交互与数据边界

原话、候选分析、节点、证据、用户确认、镜像卡与长卷采用独立候选表。显式确认与当前分析版本的领域规则仍由上一轮实现提供；候选外键进一步描述同一所有者、同一原话、同一分析版本之间的关联。页面控制器和保存入口本轮保持原样。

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

### 后台交互前置规则

保存投影要求可信身份、当前资源所有者、有效cloud-save授权、当前分析版本和逐项明确确认；待确认/拒绝节点不进入镜像卡。用户修订与原提议分别保留，原话不改写。当前函数为无写入副作用的准备步骤，生产UI仍使用阶段4本地调用链。

本轮新增8份后台生产/配置文件及独立测试，没有修改54份前端生产源；Node实际运行测试117/117通过。测试对象是权限前置条件、用途授权、UTF-16证据、确认投影和密码工具，不等同真实登录、API或数据库已验收。

尚待Fastify/Prisma依赖及锁定、PostgreSQL隔离实例、真实迁移、tsc类型检查、认证会话与HTTP接线、跨用户数据库测试及删除闭环。未安装依赖、未访问数据库、未启用云保存或产品监听。旧阶段4的浏览器与原生键盘证据仅作历史验证，不作为本轮新跑结果。

[本轮实际源码与测试原件](<qa/phase5-foundation-20261206/runs/1796500388341-18688/verification.json>)。当前结论优先，下方旧状态段按历史记录阅读；维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase4-engineering-complete-20261206 -->
## 当前阶段4验收 · 2026-12-06（Asia/Shanghai）

状态：阶段4前端工程化与本阶段验收完成；阶段5尚未启动。

### 本轮交互与调用链

首页、表达页、显影页的保存入口统一为 `EZUI.perform → EZReflectionService.save → EZStore`。保存同意门、失败提示、重试、查重、确认投影及原话证据仍由既有模型与Store负责；服务层补充合同校验和固定错误结果。全局反馈和长卷空状态复用共用UI，既有页面表现保持。

本轮独立构建137项检查、26条命令均通过；21份JS语法检查、旧自检313、模型40、边界12、UI 8、services 38分别结算。真实Chrome核心50、表面/响应式100、工程集成47均通过；同一新运行的12项原生键盘由14份原始回执支持。分组存在覆盖关系，不相加为全局通过总数。

[本轮源码与证据核验](<qa/phase4-engineering-20261206/verification-final.json>)、[原生原件核验](<qa/phase4-native-records/c3d89df2-1b68-4c3f-90d5-48f80c179e40/disk-verification.json>)及[独立只读审查](<qa/phase4-engineering-20261206/INDEPENDENT_REVIEW.md>)。

本节为当前结论，下方既有状态段按历史记录阅读。每阶段同步八文档的维护规则见[技术路线](<TECHNICAL_ROADMAP.md>)。
<!-- /echozone-status -->

<!-- echozone-status:phase3-native-complete-20261206 -->
## 当前阶段验收闭合 · 2026-12-06（Asia/Shanghai）

状态：阶段3实现与本阶段验收完成；阶段4尚未启动。

### 本轮闭合的交互证据

同一新文档完成12项真实键盘检查：阶段栏End/Home及左右环绕、显影与回声场标签切换、SVG节点下移/Enter选择/Home回首/空格选择，以及编辑框右箭头保留草稿与当前阶段。每项均先保存原始事件与前后状态，再进入下一项；运行错误0，完整序号1至14，包含就绪、12次按键和结束回执。[独立原件核验](<qa/phase3-native-records/db6f431b-e936-4c94-ba32-fdfe49360a87/disk-verification.json>)对原件重新计算摘要并独立检查状态。

共享会话、原话保留、修订投影、明确确认、镜像卡与折页实现沿用此前阶段3交付，本轮未改变其业务规则。原有功能50项、表面100项等属于已有独立组，不与本次12项相加为新总数。

本轮只补齐阶段3原生输入证据；50份生产文件与冻结基线逐一一致。旧轮次的9项部分成功、422检查点、缺失事件与后续0项轮次原样保留，未拼接进入本轮12项。以下旧状态和人工接续步骤均按当时历史记录阅读，当前状态以本节为准。

后续仍逐阶段同步全部八份文档，并经[文档核验入口](<qa/check-project-docs.cjs>)检查。规则见[技术路线](<TECHNICAL_ROADMAP.md>)，统一状态见[阶段状态清单](<qa/project-stage-status.json>)。
<!-- /echozone-status -->

<!-- echozone-status:phase3-docsync-20261206 -->
## 当前阶段同步 · 2026-12-06（Asia/Shanghai）

状态：阶段3实现完成；完整验收待补；阶段4尚未启动。

本次继续总目标，补齐八份项目文档的同步记录。产品运行链路仍为：HTML入口 → 页面脚本 → [共享整理会话](<assets/js/cognition.js>) → 显影与SVG回声场 → 用户确认 → [授权存储](<assets/js/store.js>) → 长卷。文档同步本身没有增加产品功能，也没有把演示内容变成真实AI。

### 当前交互合同

- 七段统一为原话、事实、感受、判断、观察、多视角、镜像；显示与回声场读取同一会话。
- 候选理解默认待确认。原话按原样保存，修订独立记录；编辑节点、段落或卡片会使整体确认失效；历史候选排除在当前确认与保存投影之外。
- 镜像卡支持编辑、收藏、删除、单卡导出；时间折页保留当时原话快照。隐私专项中的彻底删除语义仍需另行验收，不能从历史快照不变推出已完成全量删除。
- 阶段3原有功能与布局通过记录见[终版证据索引](<qa/phase3-core/verification-final.json>)；本次引用历史运行，不重复计作新测试。

### 验收剩余项

[原生键盘磁盘审计](<qa/phase3-native-records/093ff170-8f7d-43e9-980f-e3928a230773/partial-disk-verification.json>)确认同一旧文档中9项真实按键通过，计划12项；新轮次在最近审计时为0项。旧轮次第10项检查点422、原始事件缺失与序号缺口保留。跨轮次、独立空格诊断和脚本派发事件不拼成完整通过。接续步骤见[键盘验收说明](<qa/phase3-core/KEYBOARD_ACCEPTANCE.md>)。

每个开发阶段结束均同步核对全部八份文档，各自记录变化或“已复核、无变化”，再按[阶段同步门槛](<TECHNICAL_ROADMAP.md>)检查。当前统一状态见[阶段状态清单](<qa/project-stage-status.json>)。以下保留2026-12-05交付正文及其原始证据边界。
<!-- /echozone-status -->

日期：2026-12-05。范围：核心整理交互、共享状态、镜像卡与时间折页，以及本轮反馈的装饰边框和自适应修复。

阶段3实现和功能、布局回归已完成；受控真实键盘验收仍有未通过项，单独保留。本记录不代表整个 V2.0 项目完成。

## 本轮可见变化

- 清理曾覆盖真实网页的测试浮层，恢复单一页面滚动。
- 显影和镜像卡移除重复装饰框、渐变底与装饰线。输入框和按钮保留交互轮廓，来源引文保留识别线。
- 以组件实际宽度决定排版：宽屏候选内容双栏，窄屏单栏；七段导航换行；窄屏操作按钮重排并保留触控高度。
- 镜像正文限制阅读宽度，长文字和字段可换行。回声场在窄屏上下排列、宽屏图文分栏。
- 已打开的评审页曾保留旧样式；刷新对应样式后，真实镜像卡读回为边框0、内边距0、背景无渐变、装饰伪元素隐藏、宽832px。详见[样式读回记录](qa/phase3-core/layout-style-readback.json)。

本次反馈修复集中在[共用交互样式](assets/css/core.css)，没有为调整版式再次改变文字、数据模型或保存逻辑。

## 核心交互

入口 → 共享整理会话 → 思想显影与回声场 → 明确确认 → 镜像卡 → 用户选择保存 → 我的长卷。

1. 原话、事实、感受、判断、观察、多视角、镜像七段可进入和返回，支持暂停、编辑、确认与否决。
2. 思想显影与 SVG 回声场读取同一会话；节点支持来源定位、纠正、确认、否决、隐藏和恢复。
3. 原始表达保留空白、换行和表情；修订另外记录。候选理解默认待确认，部分认同不自动变成确认。
4. 编辑节点、段落或卡片后，镜像整体确认失效。被替代的候选保留为历史，在模型与保存投影两层排除。
5. 原话修订、预览和保存共用当前字段；清空当前修订不会从旧历史回填，修订历史仍可追溯。
6. 镜像卡支持编辑、收藏、删除和导出；长卷兼容仅有独立卡片或仅有时间折页的情况。
7. 时间折页保存当时的原话快照。后续修改和原记录删除不改写过去的快照。
8. 默认以内存工作；设备保存受已有长期保存选项控制。保存失败显示真实状态，重试避免重复追加。

任意自由输入走本地自我整理流程；仅精确匹配内置审核样例时呈现演示内容。本阶段没有接入外部模型。

## 验证结果

以下为各组独立口径，存在覆盖交叠，不相加为总覆盖数。

- 静态检查：273项通过，覆盖10个页面、17个脚本。
- 模型回归：40项通过。
- 边界反例回归：12项通过。
- 真实 Chrome 核心流程：50项通过，运行错误0。
- 真实 Chrome 表面检查：100项通过，运行错误0；其中91次布局测量、6项脚本派发键盘检查、3项兼容及文字处理检查。
- 独立复核：四组25项断言，见[独立复核记录](qa/phase3-core/independent-review.md)。该文件保存子代理报告，不冒充原始命令输出。
- 改动范围：48个基线文件中15个改变、33个保持原样；新增2个生产文件，15份原始备份全部哈希匹配。

尺寸检查为320×740、390×844、768×1024、1024×600、1440×900、1920×1080和844×390。测量中的实际视口与请求一致，未见横向溢出或可见控件越界。测试使用合成内存存储，不读取真实用户记录；临时测试框均已移除。

[最终命令及证据核验](qa/phase3-core/verification-final.json)保存实际命令、退出码、标准输出和主要源码哈希。[改动范围及备份清单](qa/phase3-core/source-after.json)保存基线对照、15份备份验证和20份JSON证据清单。

完整浏览器原件保留在[原始浏览器下载](C:/Users/lin/Downloads/ECHOZONE-phase3-layout-final-20261205.json)，69724字节，SHA-256：

```
8091e1660b17c92693275c36ae1e4776381bc0e07a51c288aafc400443dd33e6
```

复制工具因原件含Windows命名数据流而返回 METADATA_UNSUPPORTED，目标副本没有创建。交付检查直接读取并核验上述原件；工作区的证据清单明确记录其实际位置，没有将摘要称为完整原件。

## 视觉证据

- [桌面显影双栏截图](qa/phase3-core/layout-desktop.png)：1531×509，局部截图，展示候选分栏，不代表整页。
- [手机整页截图](qa/phase3-core/layout-phone.png)：390×2757，展示单栏、导航换行和按钮重排；截图中固定页头与跳转链接有部分覆盖，保留原图。

结束时预览页恢复桌面实际视口1536×687；页面内容宽度和滚动宽度均1521，候选两栏各约581.8px，没有遗留测试框。

## 保留事项与后续阶段

- 受控真实键盘完整12项仍待完成。逐项落盘记录器已有9项同一文档、isTrusted为true且前后状态符合预期的原始回执；第10项使用工具名称Space后检查点返回422，失败事件的key值未保存，保留未知。独立字面空格诊断收到key为空格并选中节点，单列为参数诊断。新轮次两次End发送后只有ready原件，保持0项，不与旧9项拼接。详见[键盘验收补充与人工接力](qa/phase3-core/KEYBOARD_ACCEPTANCE.md)、[旧轮次中断追记](qa/phase3-native-records/093ff170-8f7d-43e9-980f-e3928a230773/interruption-observation.json)及[新轮次输入观察](qa/phase3-native-records/2fd60012-ce0d-4cc2-855a-fa026d930ac2/input-delivery-observation.json)。早期顶层夹具的5项观察及缺失原始导出仍按历史状态保留。
- [本轮独立磁盘审计](qa/phase3-native-records/093ff170-8f7d-43e9-980f-e3928a230773/partial-disk-verification.json)实际退出码0：旧轮次11份原始请求中含ready、9项按键与离开记录，序号10到12的缺口如实保留；新轮次只有ready。两轮各自50份生产源码在启动时及审计时均与原快照一致。该结果确认9项部分证据和源码一致，完整键盘结论仍为false；未生成完整通过原件。
- 首轮模型37过3败、边界2过6败和浏览器45过1败原件均保留在[阶段证据目录](qa/phase3-core/)。后续通过不覆盖首败；浏览器首败为测试期待的空态文案不符，已校正断言。
- 原始备份与本轮版式前备份保留在[备份目录](qa/phase3-core/before/)，可用于精确回退。
- 本阶段未安装依赖、迁移框架、加入后端或真实AI，也未创建提交或推送代码。
- V2.0后续工程整理、后端与真实AI、隐私专项仍按阶段推进；本轮在阶段3交付点结束。
