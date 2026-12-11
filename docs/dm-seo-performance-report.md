# SEO 与性能验证

60 条中英文静态页面提供 Title、Description、Canonical、双向语言映射及专属 PNG Open Graph 图。新页面有 BreadcrumbList；首页有 Organization；研究专题有 Article 与日期。公开内容以 HTML 生成。检查了 60 条 sitemap 记录、DM HTML 本地路由及资源目标、封面 HTTP 读取，以及站点根 robots。分享链接指向规范 URL。线上 LinkedIn 与 WhatsApp 的实际抓取预览需在部署后验证。

Lighthouse 12.8.2 使用本地 Chromium 单次测量中文首页。下表为 2026-12-11 本地实验室结果，桌面与移动采用对应 Lighthouse 配置。

| 指标 | 移动 | 桌面 |
| --- | ---: | ---: |
| LCP | 1.37 s | 0.31 s |
| CLS | 0 | 0 |
| TBT | 0 ms | 0 ms |
| Performance | 100 | 100 |
| Accessibility | 100 | 100 |
| SEO | 100 | 100 |
| INP | 未测 | 未测 |

TBT 和 INP 是不同指标。结果仅覆盖本地首页，未采集真实用户数据，也未测生产 CDN 或 DNS 延迟。

浏览器验证覆盖 1440、768、390 和 360 px。对照基线和升级后的首页、Platform、Lab、Partners 截图，另记录机会市场、AIDC 和 RFQ 首屏。
