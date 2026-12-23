import { store } from "./store.mjs";
const messages = {
  "Wait for authorized records to load.": "请等待授权资料加载完成。",
  "Audit-only storage is unavailable.": "暂时无法单独保存审计记录。",
  "This action changed elsewhere. Reopen it before saving.":
    "其他人已修改此行动，请保留所填内容并重新打开。",
  "Task not found.": "找不到任务。",
  "Directory permission required.": "需要人员名单管理权限。",
  "Invalid fact status.": "核实状态无效。",
  "Fact records changed elsewhere. Reopen before saving.":
    "事实记录已变更，请重新打开并核对。",
  "Google administrator permission required.": "需要 Google 管理员权限。",
  "Cloud access is not ready.": "云端连接尚未就绪。",
  "No target task found.": "找不到采集任务，请检查项目配置。",
  "Confirm evidence, completion date and task acceptance before marking complete.":
    "请先补充交付凭据、完成日期并确认验收。",
  "Shared rates published.": "已发布共享单价。",
  "Updated project": "已更新计划。",
  "Cannot read shared pricing.": "暂时无法读取共享单价。",
  format: "请检查任务名称、日期、周次和字段长度。",
  acceptance: "请先补充交付凭据、完成日期并确认验收。",
  "Choose an active person.": "请选择在用人员。",
  "Fact not found.": "找不到事实记录。",
  "A task and fact text are required.": "请选择任务并填写事实。",
  "permission-denied": "没有执行此操作的权限。",
  unavailable: "云端暂时不可用，请检查网络后重试。",
  "auth/popup-closed-by-user": "登录窗口已关闭。",
  "auth/popup-blocked": "请允许浏览器弹出登录窗口。",
  "dfplan/config": "项目配置有误，请联系管理员。",
  "dfplan/conflict": "记录已更新，请保留输入后重新核对。",
  "dfplan/not-admin": "当前账号没有操作权限。",
  "dfplan/link-invalid": "邀请链接无效或已失效。",
  "dfplan/pricing-format": "请检查单价与修改原因。",
  "dfplan/pricing-conflict": "单价已更新，请刷新后再试。",
  "dfplan/person-format": "请检查姓名和职责。",
  "dfplan/person-exists": "人员已存在。",
  "dfplan/person-removed": "请恢复已停用的人员。",
  "dfplan/admin-format": "请检查管理员邮箱和姓名。",
  "dfplan/admin-exists": "管理员已存在。",
  "dfplan/self-disable": "不能停用自己的账号。",
  "dfplan/no-delete": "导入不能删除已有任务。",
  "dfplan/task-id": "任务编号无效。",
  "dfplan/audit-format": "审计记录格式有误。",
  "dfplan/not-initialized": "计划尚未初始化。",
};
export function userMessage(error) {
  const text = String(error?.message || error);
  if (store.getState().language === "en" || /[一-鿿]/.test(text)) return text;
  return (
    messages[error?.code] ||
    messages[text] ||
    "操作未完成，请检查输入、权限和网络后重试。"
  );
}
