# AI Provider 接口

`GET /dm/api/status` 报告当前配置。 `POST /dm/api/rfq` 接受 JSON。输入为 `requirement`（12–3,000 字符）、`language`（en 或 zh）、`providerConsent`、最多 12 条 `rules`。每条规则包含 `label`、`op`（min 或 max）、`unit`、`limit`、可选的 `actual` 与 `actualUnit`。缺少测量值结果为 Unknown。支持功率、长度和压力的同量纲换算。

响应返回 `mode`、`checks`、`decision` 和 `report`。报告为独立分类，含 mandatory、preferred、technical、commercial、delivery、certification、routes、questions、poc。结果为方案筛选建议，候选供应商及认证须外部核验。

- 默认 Simulation。
- OpenAI 配置 `DM_AI_PROVIDER=openai`、兼容结构化 JSON 输出的 `DM_OPENAI_MODEL`、服务端密钥 `OPENAI_API_KEY`。服务调用官方 Chat Completions API，输出预算 2,200 tokens。
- Dify 配置 `DM_AI_PROVIDER=dify`、`DIFY_API_KEY`、`DM_DIFY_ORIGIN`（受信 HTTPS origin）。工作流接受 `requirement` 和 `language`，输出 `report` 对象。工作流的模型及 token 上限须在 Dify 配置。
- DCT Business API Provider 为规划项。

真实外部调用须取得用户同意。请求限制为 10 KB，模型网络超时 12 秒，响应最大 64 KB，输出字段及字符串长度受控。提示内容标为不可信数据，模型未授权调用 CRM、检索工具或任意站点。误导性的模型文本仍可能出现，应人工复核。

已有 OpenAI 适配器的模拟 HTTP 测试。真实 OpenAI 和 Dify 尚未执行。规格及外销工具在浏览器运行，不会将输入发送给模型。PDF 文件上传、解析、恶意样本验证和隔离仍待实施。
