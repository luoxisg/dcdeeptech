import { dimensions, exportReadiness, technicalProfile } from './assessments.mjs';

const en = document.documentElement.lang === 'en';
const t = (zh, english) => en ? english : zh;
const form = document.querySelector('form[data-assessment]');
const result = document.querySelector('#assessment-result');
const download = document.querySelector('#assessment-download');
const print = document.querySelector('#assessment-print');
let report = '';
const routes = {
  product:'DCT-IIOS / DCT-AIS',quality:'DCT-IIOS',brand:'JM-DI / PH-MPO',docs:'JM-DI / DCT-IIOS',
  price:'DCT-IIOS',sales:'DCT-IIOS / PH-MPO',delivery:'FZ-PS / DCT-TAC',support:'DCT-AIS / DCT-IIOS',channel:'DCT-TAC / DCT-IIOS',
};
const labels = {
  power:t('功率','Power'), temperature:t('温度','Temperature'), pressure:t('压力','Pressure'),
  voltage:t('电压','Voltage'), flow:t('流量','Flow'), certification:t('标准或认证声明','Standards or certification claims'),
};

function technical(data) {
  const profile = technicalProfile(data.get('specification'));
  const lines = profile.flatMap(row=>[
    '## '+labels[row.field]+' · '+row.status,
    ...row.evidence.map(item=>`- ${item.value} · ${t('原文行','Source line')} ${item.line} · ${item.context}`),
  ]);
  return [
    '# '+t('产品技术画像 · Beta规则提取','Product technical profile · Beta rules'),
    '- '+t('拟议行业和应用：','Proposed industry and application: ')+data.get('industry'),
    '- '+t('目标市场：','Target market: ')+data.get('market'),
    ...lines,
    '## '+t('技术差距、风险与待核实事项','Technical gaps, risks and pending checks'),
    t('Candidate表示原文命中。若同一字段有多项，需核定额定工况、单位和版本。Unknown需要补充证据。认证声明应以证书范围、签发机构和有效期为准，交付能力需独立核查。','Candidate denotes a source match. If a field has several values, confirm the operating conditions, units and version. Obtain evidence for Unknown fields. Verify certification scope, issuer and validity, as well as delivery capability.'),
    '## '+t('建议PoC','Suggested PoC'),
    t('先获取额定与边界工况的原始证据，再确认接口、测试阈值和可接受偏差，最后记录工程实测结果。','Collect original evidence at rated and boundary conditions. Confirm interfaces, thresholds and acceptable deviations, then record engineering measurements.'),
  ];
}

function readiness(data) {
  const value = Object.fromEntries(dimensions.map(([id])=>[id,data.get(id)===''?null:Number(data.get(id))]));
  const assessment = exportReadiness(value);
  const lines = assessment.priorities.map(({id,value})=>{
    const dimension = dimensions.find(item=>item[0]===id);
    return '- '+t(dimension[1],dimension[2])+' · '+(value===null?'Unknown':value+'/3')+' → '+routes[id];
  });
  return [
    '# '+t('外销准备度 · Beta自评','Export readiness · Beta self-assessment'),
    t('已评分维度：','Rated dimensions: ')+assessment.coverage+'/9',
    t('已评分维度得分：','Score across rated dimensions: ')+(assessment.score===null?'Unknown':assessment.score+'/100'),
    '## '+t('需验证或建设的优先方向','Priorities for evidence or development'),
    ...lines,
    t('建议先补齐证据及基础能力，再验证目标市场、渠道和区域交付。模块代号表示服务方向。','Fill evidence and capability gaps before validating target markets, channels and delivery. Codes indicate possible service tracks.'),
  ];
}

form.addEventListener('submit',event=>{
  event.preventDefault();
  try {
    const data = new FormData(form);
    report = (form.dataset.assessment === 'technical' ? technical(data) : readiness(data)).join('\n\n');
    result.textContent = report;
    download.disabled = print.disabled = false;
  } catch {
    report = '';
    download.disabled = print.disabled = true;
    result.textContent = t('请检查输入。','Check your inputs.');
  }
});
form.addEventListener('input',()=>{
  report = '';
  result.textContent = '';
  download.disabled = print.disabled = true;
});
download.addEventListener('click',()=>{
  if (!report) return;
  const url = URL.createObjectURL(new Blob([report],{type:'text/markdown;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'dct-'+form.dataset.assessment+'.md';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
});
print.addEventListener('click',()=>window.print());
