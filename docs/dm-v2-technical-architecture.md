# V2 技术架构

静态前端继续走现有 Pages 白名单。语义 HTML 在 `dm/` 和 `dm/en/` 下交付。现有四个核心页面的交互仍由原模块负责。新增内容由 `node scripts/dm/build.mjs` 预生成后与源码一起提交。

Node.js 24 服务可在本地提供 DM 静态页。生产使用独立进程和同源代理，将 `/dm/api/` 和 `/dm/admin/` 路由到后端。应用数据保存在站点目录之外的 SQLite。部署架构见 [部署指南](dm-v2-deployment-guide.md)。

V2-01 至 V2-12 在运行时架构页，V2-13 至 V2-22 在 AIDC，V2-23 在 DCT-TAC，V2-24 至 V2-28 在 DCT-AIS。图中状态按 Beta、Simulation、Prototype、Planned 区分。原有交互图谱使用静态领域关系。服务器没有图数据库、混合检索或图遍历服务。

业务代码仍保留 SZ-SI、JM-DI、FZ-PS、PH-MPO、DCT-TAC、DCT-AIS、DCT-IIOS。现有公开页面的合作实体披露规则未调整。
