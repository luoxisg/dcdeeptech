# V2 构建及测试报告

基线 `186131c`，测试于 2026-12-11 使用 Node.js 24 与 Chromium 执行。构建可重复生成静态文件，Git 无生成差异。上线仍需要按部署指南配置接入并在生产环境复测。

| 验证 | 结果 |
| --- | --- |
| DM Node 单元及集成 | 11 通过，覆盖申请 JSON、同意、限流、唯一编号、重复提交、归因、后台权限、状态审计、CSV、删除、备份恢复、RFQ、规格及外销评估 |
| 工程计算 | 6 个 AIDC 和 3 个机器视觉计算全部有独立算例；另验证零负载、无正节省、非法范围、缺失值和 CDU 边界 |
| 浏览器 | 60 条路由在四个宽度下可访问且无文档横向溢出。6 项情景通过，包括中英文切换声明、封面、机会筛选、CRM、RFQ、图谱、本地评估及原有五个 Lab 演示 |
| 静态审计 | 443 个公开文件通过 allowlist；Pages Python 测试 14 通过 |
| 原站回归 | 主站、DeepFamily 英文入口、DFplan 和 HVDC 在 staging artifact 返回 HTTP 200；DFplan 现有 CI 88 个测试通过 |
| SQLite | 独立在线备份工具返回完整性通过，文件权限 0600；集成测试打开恢复副本，核对了编号与审核记录 |
| 外部 AI | 适配器测试使用模拟响应。真实 OpenAI、Dify 调用未运行 |
| 性能 | 见 [SEO 与性能报告](dm-seo-performance-report.md)；线上 INP 未测 |

可复现验证命令：

```bash
node scripts/dm/build.mjs
git diff --exit-code -- dm
node --test services/dm-v2/server.test.mjs scripts/dm/calculations.test.mjs scripts/dm/assessments.test.mjs
DM_CHROMIUM=/usr/bin/chromium node --test scripts/dm/browser.test.mjs
python3 -m unittest discover -s scripts/pages -v
python3 scripts/pages/stage_public.py --output /tmp/dm-reviewed-site
```

浏览器测试依赖仓库的 `@playwright/test`，使用冻结 pnpm lockfile 安装。可设置 `DM_SCREENSHOTS`，输出图片到 checkout 之外。
