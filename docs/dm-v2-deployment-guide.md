# V2 启动、发布、备份及回滚

## 本地启动

使用 Node.js 24。在仓库根目录运行：

```bash
node scripts/dm/build.mjs
dm_state=$(mktemp -d /tmp/dm-v2.XXXXXX)
read -rsp 'Local admin password (24+ characters): ' DM_ADMIN_PASSWORD
export DM_ADMIN_PASSWORD
DM_DATABASE="$dm_state/crm.db" DM_SERVE_STATIC=1 node services/dm-v2/server.mjs
```

本地入口为 127.0.0.1:8031 的 `/dm/`，后台为 `/dm/admin/`，用户名 `admin`。如改端口，同时设置 `DM_PORT` 和与浏览器一致的 `DM_PUBLIC_ORIGIN`（包含协议和端口）。本地示例使用独立临时数据库。

## 生产部署准备

1. 构建并通过仓库 CI、Pages staging 审计、浏览器及备份恢复测试。部署静态内容沿用审核过的 Pages artifact。
2. 在受信主机运行 Node.js 24，以独立服务用户启动。设置 `DM_DATABASE` 为受限的持久磁盘绝对路径。数据库路径须在 checkout 及公开资源树之外。使用受控注入设置 `DM_ADMIN_PASSWORD`，禁止提交真实口令。以 `DM_SERVE_STATIC=0` 启动服务。
3. 通过外部 HTTPS 路由仅代理 `/dm/api/` 和 `/dm/admin/` 到 Node 监听端口。设置 `DM_PUBLIC_ORIGIN` 为浏览器可见的站点 origin。GitHub Pages 本身无法托管 Node 或设置此代理，需在独立边缘或网关部署后再开启真实表单。管理员路径另外限制为受信网络或有身份的访问。若设置 `DM_TRUST_PROXY=1`，配置入口代理覆盖 `X-DM-Client-IP` 为已验证的客户端地址。保持其余主站路径原有处理方式。
4. 检查 `/dm/api/status`。用批准的测试资料提交、记录唯一编号，在后台查询并删除。确认访问日志没有请求正文、认证头、邮件或其他联系内容。复核跨境与外部服务的处理条款。
5. 在受信环境按照 [Provider 说明](dm-ai-provider-spec.md) 配置模型。配置前使用 Simulation。SMTP 未实现。生产值由管理方提供。
6. 以服务身份定时运行 `node services/dm-v2/server.mjs purge`，使用同一 `DM_DATABASE` 和 `DM_RETENTION_DAYS`，后者允许 1–365，缺省365天。

这是单实例 SQLite 方案。无持久磁盘、不可共享数据目录的横向部署或强制多租户环境需先迁移至托管数据库并完成并发和权限复验。

## 备份与恢复

```bash
node services/dm-v2/backup.mjs /private/dm/crm.db /private/backup/dm-2026-12-11.db
```

脚本使用 SQLite 在线备份 API 兼容 WAL，并运行完整性检查。备份目录仅对服务保管人员开放，按与在线数据一致的保留策略轮换。恢复时先停止该服务。将备份验证并复制到新的私有数据库路径，保留原库及 WAL 作取证，切换 `DM_DATABASE` 后重启。在受控环境核对申请编号、关键状态及审计记录，再按当前保留和删除要求执行清理。

## 回滚

1. 先撤下 V2 后端入口或禁用 V2 申请接收，保存退出前数据库快照。静态表单会回落至预览。
2. 用上一个已经审计的 Pages artifact 恢复静态站，或在部署分支将 V2 提交按相反顺序 revert 后经现有流程发布。程序基线为 `186131c`。
3. 检查主页、原有中英文四条 DM 路由及非 DM 样本。数据库及业务记录保留在私有存储，另行决定继续处理或受控归档。

此次开发未执行生产发布、路由变更或数据写入。
