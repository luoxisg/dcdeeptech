# 工作台配置与上线顺序

每个 Firebase 数据库使用一份工作台配置。正式环境先配置后端，再发布前端。不要在前端、仓库或 Pages 中保存家族数据。

1. 在私密环境设置 `DFPLAN_PROJECT_KEY` 和 `DFPLAN_TASK_PREFIX`，分别使用原有的项目文档 ID 和任务前缀。配置 `DFPLAN_GUEST_NAME` 可指定新邀请的默认显示名。`DFPLAN_ALBUM_PEOPLE_JSON` 可提供从人物别名到相册人物 ID 的 JSON 对象。缺省时按姓名搜索。
2. 按 CLOUDSHELL.md 运行部署脚本。使用 Admin SDK 检查项目和首项任务，首次创建 `dfplanConfig/workspace`，保留已有配置。字段为 `projectKey`、`taskPrefix`、`guestDisplayName` 和 `albumPeople`。现有邀请、管理员姓名和任务 ID 无需迁移。以后通过受控后台维护此文档，重新登录后生效。客户端没有写权限。
3. 确认新规则生效。未授权访问应被拒绝，已授权账号应能读取配置和原项目。再发布前端。只发布前端会导致正式账号无法加载。回滚时先恢复兼容的前端，再恢复对应规则。
4. 用两台设备检查不同任务可分别保存、同一任务过期编辑被拒绝、历史翻页和 JSON 备份。使用非敏感录音检查刷新恢复和重置。

## 本机构建

从仓库根目录使用 Node 24 和独立的空输出目录。浏览器检查使用 Playwright Chromium，设置 BROWSER_CHANNEL=msedge 可改用 Edge。

```sh
npm ci --prefix dfplan-backend
node scripts/dfplan/import-map.mjs
node dfplan-backend/scripts/build-web.mjs dfplan ../preview/dfplan
node dfplan-backend/scripts/check-web.mjs ../preview/dfplan
```

Pages 只打包经过白名单和 Git 内容核验的输入。完整归档校验需在区分大小写的文件系统运行，以同时保留旧版大写目录跳转。
