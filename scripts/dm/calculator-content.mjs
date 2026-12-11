import { calculators } from '../../dm/assets/calculations.mjs';

const titles = {
  flow:['冷却液理论流量','Coolant flow','假定稳态显热、比热和密度恒定。泵选型另需压降曲线。','Assumes steady sensible heat and constant fluid properties. Pump sizing also needs a pressure-drop curve.'],
  cdu:['CDU容量估算','CDU capacity','按同额定容量计算；容量须按供液温度、流量和工况降额。N+1表示一台等容量备用。','Assumes identical units rated at design supply temperature and flow. N+1 adds one equal-capacity standby unit.'],
  rack:['机柜功率密度','Rack power density','假定机柜输入功率近似转化为热量。连接负载不含配电余量。','Assumes rack electrical input roughly becomes heat. Connected load excludes distribution headroom.'],
  ups:['UPS备援能量','UPS backup energy','电池选型还需考虑老化、放电倍率、温度和厂商曲线。','Battery selection also requires aging, discharge rate, temperature and vendor curves.'],
  pue:['PUE及年度能耗','PUE and annual energy','使用同一计量边界下的平均IT功率及代表性PUE。','Uses average IT power and representative PUE at a common metering boundary.'],
  savings:['节能情景','Energy-saving scenario','按恒定电价估算，不含需量费、运维变化和融资成本。','Uses a constant energy tariff and excludes demand charges, operating changes and finance costs.'],
  fov:['视野与像素分辨率','Field of view and sampling','在同一工作面按横向均匀采样估算；光学畸变、焦深及信噪比需实测。','Estimates uniform horizontal sampling at the working plane. Measure distortion, depth of field and signal-to-noise separately.'],
  line:['线扫采集频率','Line-scan acquisition rate','假定匀速有效采集；实际还须验证编码器、曝光和传输上限。','Assumes constant acquisition speed. Verify encoder, exposure and transport limits.'],
  throughput:['检测吞吐量','Inspection throughput','假定并行工位独立、节拍相同。共享搬运和复检可能成为瓶颈。','Assumes independent parallel stations with equal cycles. Shared handling and inspection retries can limit throughput.'],
};

const inputs = {
  load:['负载','Load'],delta:['温差','Temperature difference'],heat:['比热','Specific heat'],density:['密度','Density'],
  coverage:['液冷比例','Liquid-cooled share'],margin:['余量','Design margin'],rating:['设备额定容量','Unit rating'],
  servers:['服务器数','Server count'],power:['平均或单机功率','Average or per-server power'],usage:['同时使用比例','Simultaneous use'],
  minutes:['备援时间','Backup time'],efficiency:['转换效率','Efficiency'],discharge:['可用放电比例','Usable discharge'],
  pue:['PUE','PUE'],hours:['年运行小时','Annual runtime'],baseline:['基准能耗','Baseline energy'],optimized:['优化后能耗','Optimized energy'],
  tariff:['电价','Electricity tariff'],cost:['实施成本','Implementation cost'],width:['横向视野','Horizontal field of view'],
  pixels:['相机横向像素','Horizontal pixels'],target:['最小目标尺寸','Smallest target size'],speed:['工件速度','Part speed'],
  pitch:['行距','Line pitch'],cycle:['单工位检测周期','Inspection cycle per station'],stations:['并行工位数','Parallel stations'],
  availability:['可用率','Availability'],
};

export function calculatorCards(keys, en) {
  return keys.map(key=>{
    const { formula, inputs:fields } = calculators[key];
    const labels = titles[key];
    return `<article class="card v2-tool"><h3>${labels[en?1:0]}</h3><p><code>${formula}</code></p><p>${labels[en?3:2]}</p>
<form data-calculator="${key}">${Object.entries(fields).map(([field,{unit,min,max,integer}])=>`<label>${inputs[field][en?1:0]} (${unit})<input type="number" name="${field}" required min="${min}" max="${max}" step="${integer?1:'any'}"></label>`).join('')}
<button class="button primary">${en?'Calculate':'计算'}</button><output aria-live="polite"></output></form></article>`;
  }).join('\n');
}
