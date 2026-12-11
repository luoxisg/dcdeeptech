export async function connectApplications(form) {
  const en = document.documentElement.lang === 'en';
  const t = (zh, english) => en ? english : zh;
  const url = new URL(location.href);
  const opportunity = /^[A-Z]+-\d{2}$/.test(url.searchParams.get('opportunity') ?? '') ? url.searchParams.get('opportunity') : '';
  if (opportunity) document.querySelector('#application-opportunity').textContent = t('拟议合作编号：','Proposed opportunity: ') + opportunity;
  try {
    const response = await fetch('/dm/api/status', {cache:'no-store', signal:AbortSignal.timeout(3000)});
    const data = await response.json();
    if (!response.ok || data.applications !== true || data.privacyVersion !== 'dm-v2-1') return false;
    form.action = '/dm/api/applications';
    form.removeAttribute('data-preview');
    document.querySelector('#application-mode').textContent = t('Beta · 合作申请受理','Beta · Application intake');
    document.querySelector('#application-intro').textContent = t('填写商务联系信息和拟议合作方向。','Provide business contact details and your proposed collaboration.');
    document.querySelector('#privacy-description').textContent = t(
      'DC Deep Tech 将在受限的CRM中保存申请，用于资格验证、联络及合作跟进。默认保留期限不超过365天。仅授权工作人员可访问；未经同意不会自动转发给合作伙伴。请勿提交证件、银行资料、商业秘密或完整图纸。可通过本站已有联系渠道请求更正或删除。',
      'DC Deep Tech stores applications in a restricted CRM to assess eligibility, contact applicants and follow up. The default retention limit is 365 days. Access is restricted to authorized staff. Applications are not automatically forwarded to partners. Do not include identity documents, banking details, trade secrets or full drawings. Request correction or deletion through the existing site contact channels.'
    );
    document.querySelector('#consent-label').textContent = t('我已阅读并同意上述数据使用说明。','I agree to the data-use statement above.');
    form.querySelector('[type=submit]').textContent = t('提交合作申请','Submit application');
    document.querySelector('#application-workflow-note').textContent = t('申请保存后会获得唯一编号。后续状态由授权工作人员审核更新。','A confirmed save returns a unique reference. Authorized staff review and update follow-up status.');
    return true;
  } catch { return false; }
}

export async function sendApplication(form, payload) {
  const en = document.documentElement.lang === 'en';
  const t = (zh, english) => en ? english : zh;
  const opportunity = new URL(location.href).searchParams.get('opportunity');
  if (opportunity) payload.opportunity = opportunity;
  const response = await fetch(form.action, {
    method:'POST', headers:{'Content-Type':'application/json','X-DM-Language':document.documentElement.lang},
    body:JSON.stringify(payload), signal:AbortSignal.timeout(12_000),
  });
  const data = await response.json();
  if (response.status === 201 && /^DCT-[a-f0-9-]{36}$/.test(data.applicationId)) {
    return { saved:true, message:t('申请已保存。申请编号：','Application saved. Reference: ') + data.applicationId };
  }
  const messages = {
    duplicate:t('系统已收到相同申请。如需更新，请联系 DC Deep Tech。','An identical submission is already recorded. Contact DC Deep Tech for updates.'),
    opportunity:t('此机会与申请类别不符，请从机会页面重新进入。','This opportunity does not match the selected category. Return to the opportunity listing.'),
    validation:t('请核对标注的申请字段。','Review the highlighted fields.'),
  };
  return { errors:data.errors, message:messages[data.code] ?? (response.status === 429
    ? t('提交过于频繁，请稍候再试。','Too many attempts. Please retry later.')
    : t('无法确认申请已保存，请稍后重试。','The application save could not be confirmed. Please retry later.')) };
}
