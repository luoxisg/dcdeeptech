# Agent 运行时和执行审查

规划状态为 Created → Queued → Running → Evidence Review → Human Approval → Completed / Failed。任务消息包含任务、Agent、输入输出 Schema、证据、置信度、执行状态及是否要求审批。Master Agent 将检索和工程规则作为可并行子任务，依赖审批的动作按顺序运行。

当前 RFQ 每次请求在服务端执行参数规则与模式选择。OpenAI/Dify 输出使用结构约束，失败切换为明确标示的 Simulation。确定性规则返回 Fail、Unknown 或 Pass。任何 Fail 否决本次录入检查；空规则或缺失测量值保持 Unknown。

执行页的 SAMPLE-RFQ-01 是可展开的虚构记录，不代表真实运行。队列、跨 Agent 消息、持久事件、权限分离的审批与成本计量仍待实施。公开记录仅使用可公开的输入摘要、工具状态、证据及有限错误信息。
