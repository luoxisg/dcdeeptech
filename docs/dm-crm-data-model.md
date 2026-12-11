# CRM 数据模型及运维边界

数据库文件须置于 checkout 之外的受控磁盘。首次启动时创建当前 schema，支持重复启动。写入申请以一个事务为边界。UUID 申请编号在写入完成后返回。

| 表 | 用途 |
| --- | --- |
| organizations | 每份申请对应一份企业名称和地区快照 |
| contacts | 联系人和商务邮箱 |
| partner_applications | 类别、产业、机会标识、角色字段、同意版本、创建时间和跟进状态 |
| requirements | 采购需求文本 |
| audit_logs | 每项申请的受理和状态、负责人、备注变更 |
| crm_operations | 导出及删除记录，含数量和时间，无姓名或申请编号 |

状态为 New → Validated → Under Review → Qualified → Meeting → Cooperation → Closed。工作人员可在同状态更新备注和负责人，也可前进一级。删除会级联清理企业、联系人、申请、采购需求和该申请审计记录。后台导出按当前筛选返回最新最多5,000条。

公开机会数据在 `dm/assets/opportunities.mjs`。当前通过机会编号关联申请。供应商、产品、证据、任务、审批以及动态机会维护表为后续阶段。
