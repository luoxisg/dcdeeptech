import { escape as e, selectOptions, status } from './ui.mjs';
import { industries } from './industries.mjs';
import { mockProvider, assessments, assessmentGates, decisionFactors, demoRequirements } from './lab.mjs';

const industryOptions = industries.map(item => '<option value="' + item.id + '">' + item.name + '</option>').join('');
const industryName = id => industries.find(item => item.id === id).name;
const selector = (label, id, options) => '<label>' + label + '<select name="' + id + '" aria-label="' + label + '">' + options + '</select></label>';
const all = '<option value="">全部</option>';

export function mountRadar(host) {
  const data = mockProvider.radar();
  const allOptions = key => all + selectOptions([...new Set(data.map(entry => entry[key]))]);
  const filters = [['产业', 'industry', all + industryOptions], ['国家', 'country', allOptions('country')],
    ['机会类型', 'type', allOptions('type')], ['项目阶段', 'stage', allOptions('stage')]];
  host.innerHTML = '<form class="controls">' + filters.map(args => selector(...args)).join('') +
    '</form><p class="result-note" role="status"></p><div class="radar-results section-results"></div>';
  const form = host.querySelector('form');
  const cards = host.querySelector('.radar-results');
  const count = host.querySelector('[role=status]');
  function update() {
    const active = Object.entries(Object.fromEntries(new FormData(form))).filter(([, value]) => value);
    const matches = data.filter(entry => active.every(([key, value]) => entry[key] === value));
    count.textContent = matches.length + ' 条模拟机会。用于理解筛选流程，当前内容为合成场景。';
    cards.innerHTML = matches.length ? matches.map(item => '<article class="card"><span class="eyebrow">' +
      [industryName(item.industry), item.country, item.type, item.stage].map(e).join(' / ') + '</span><h3>' + e(item.need) +
      '</h3><dl class="facts"><dt>采购与趋势</dt><dd>' + e(item.trend) + '</dd><dt>潜在伙伴</dt><dd>' + e(item.partners) + '</dd></dl></article>').join('') :
      '<p>当前筛选组合没有模拟机会。</p>';
  }
  form.addEventListener('change', update);
  update();
}

const sliders = (labels, values) => labels.map((label, index) => '<label class="range-label"><span>' + label +
  '</span><output>' + values[index] + '</output><input type="range" min="0" max="100" step="1" value="' + values[index] + '" aria-label="' + e(label) + '"></label>').join('');

function updateSliders(host) {
  return [...host.querySelectorAll('input[type=range]')].map(input => {
    input.parentElement.querySelector('output').value = input.value;
    return Number(input.value);
  });
}

function radarSvg(values) {
  const coordinates = (index, fraction) => {
    const theta = index / values.length * 2 * Math.PI - Math.PI / 2;
    return [160 + Math.cos(theta) * fraction * 103, 143 + Math.sin(theta) * fraction * 103];
  };
  const points = scale => values.map((value, index) => coordinates(index, scale(value)).join(',')).join(' ');
  return '<svg viewBox="0 0 320 286" role="img" aria-labelledby="assessment-figure-title assessment-figure-desc">' +
    '<title id="assessment-figure-title">供应商评分雷达图</title><desc id="assessment-figure-desc">' +
    values.map((value, index) => assessments[index][0] + ' ' + value + ' 分').join('，') + '</desc>' +
    [0.25, 0.5, 0.75, 1].map(level => '<polygon points="' + points(() => level) + '" fill="none" stroke="#9fb5c5"/>').join('') +
    values.map((_, index) => {
      const [x, y] = coordinates(index, 1);
      const [tx, ty] = coordinates(index, 1.16);
      return '<line x1="160" y1="143" x2="' + x + '" y2="' + y + '" stroke="#9fb5c5"/><text x="' + tx + '" y="' + ty +
        '" text-anchor="middle" dominant-baseline="middle" fill="#213b52" font-size="13">' + (index + 1) + '</text>';
    }).join('') + '<polygon points="' + points(value => value / 100) + '" fill="#52c9de80" stroke="#176c7e" stroke-width="2"/></svg>';
}

export function mountAssessment(host) {
  host.innerHTML = '<div class="score-layout"><div>' + sliders(assessments.map(([label, weight], index) => (index + 1) + ' · ' + label + ' (' + weight + '%)'),
    [72, 80, 70, 68, 75, 63, 80]) + '</div><div><div id="assessment-chart"></div><p id="assessment-result" role="status"></p></div></div>' +
    '<h3>强制审核条件</h3><div class="controls">' + assessmentGates.map((name, index) => selector(name, 'gate-' + index,
      '<option value="unknown">待核实</option><option value="pass">已核实且符合</option><option value="fail">明确不符合</option>')).join('') +
    '</div><p class="result-note">评分用于比较制造能力。明确不符会触发否决，未核实条件会保留在待审核状态。</p>';
  const graph = host.querySelector('#assessment-chart');
  const output = host.querySelector('#assessment-result');
  function update() {
    const values = updateSliders(host);
    const gates = [...host.querySelectorAll('select')].map(select => select.value);
    const { score, status: state } = mockProvider.assess(values, gates);
    graph.innerHTML = radarSvg(values);
    output.innerHTML = '<strong class="score">' + score.toFixed(1) + '</strong> / 100 · ' + state;
  }
  host.addEventListener('input', update);
  host.addEventListener('change', update);
  update();
}

const matrixCell = (label, value) => '<td role="cell"><span class="matrix-label" aria-hidden="true">' +
  e(label) + '</span><span>' + value + '</span></td>';

const matchStates = { pass: '满足', fail: '技术偏差', unknown: 'Unknown · 缺证' };
function matchingResults(template, requirements) {
  return mockProvider.match(template, requirements).map(item => '<article class="result-card"><h3>' + e(item.name) +
    '</h3><p>' + status(item.status, 'demo') + ' · 匹配评分 ' + item.score + '/100 · 证据覆盖（置信度指标） ' + item.confidence +
    '%</p><div class="table-wrap" role="region" aria-label="' + e(item.name) + ' 技术要求矩阵" tabindex="0"><table role="table"><caption>技术要求矩阵 · 所列条件均为必选</caption>' +
    '<thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">要求</th><th scope="col" role="columnheader">目标</th><th scope="col" role="columnheader">样本值</th><th scope="col" role="columnheader">校验结果 / 证据</th></tr></thead><tbody role="rowgroup">' +
    item.rows.map(row => '<tr role="row"><th scope="row" role="rowheader">' + e(row.label) + '</th>' +
      matrixCell('目标', e(row.want)) + matrixCell('样本值', e(row.value ?? '—')) +
      matrixCell('校验结果 / 证据', matchStates[row.status] + (row.source ? ' · ' + e(row.source) : '')) + '</tr>').join('') +
    '</tbody></table></div><p class="result-note">PoC建议：' + (item.status.startsWith('规则通过') ? e(template.poc) :
      item.status === '缺证待审核' ? '补齐证据并由工程负责人复核后再评估是否试验。' : '先解决矩阵中的硬性技术偏差，再重新评估。') + '</p></article>').join('');
}

export function mountMatching(host) {
  host.innerHTML = '<p class="result-note">Demo Supplier A、B、C 均为虚构技术样本，全部参数和证据仅用于演示。</p><div class="controls">' +
    selector('示例需求模板', 'template', industryOptions) + '</div><form class="match-form"><h3></h3><div class="controls" id="match-fields"></div>' +
    '<button class="button primary" type="submit">运行规则匹配</button></form><p class="section-results" role="status"></p><div class="match-results"></div>';
  const select = host.querySelector('select');
  const form = host.querySelector('form');
  const fields = host.querySelector('#match-fields');
  const results = host.querySelector('.match-results');
  const notice = host.querySelector('[role=status]');
  function renderTemplate() {
    const template = demoRequirements[select.value];
    form.querySelector('h3').textContent = template.title;
    fields.innerHTML = template.fields.map((field, index) => field.options
      ? selector(e(field.label), field.id, field.options.map(value => '<option' + (template.defaults[index] === value ? ' selected' : '') + '>' +
        e(value) + '</option>').join(''))
      : '<label>' + e(field.label) + '<input required type="number" inputmode="decimal" step="any" min="' + field.min + '" max="' + field.max +
        '" name="' + field.id + '" value="' + template.defaults[index] + '"></label>').join('');
    calculate();
  }
  function calculate() {
    const template = demoRequirements[select.value];
    const values = template.fields.map(field => form.elements[field.id].value);
    results.innerHTML = matchingResults(template, values);
    notice.textContent = '已校验 3 个示例候选方案。规则输出仍需工程人工审核。';
  }
  select.addEventListener('change', renderTemplate);
  form.addEventListener('input', () => {
    results.replaceChildren();
    notice.textContent = '技术要求已修改，请重新运行规则匹配。';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    calculate();
  });
  renderTemplate();
}

export function mountDecision(host) {
  host.innerHTML = '<div class="controls">' + selector('评估产业', 'industry', industryOptions) + '</div>' +
    '<div class="decision-grid"><div>' + sliders(decisionFactors, [75, 65, 58, 52, 70, 50]) +
    '</div><div id="decision-result" aria-live="polite"></div></div>' +
    '<details class="result-card"><summary>查看评分依据和决策阈值</summary><p>市场需求25%、成熟度15%、付费意愿20%、交付20%、低竞争压力10%、低资金及运营风险10%。' +
    '得分至少72、成熟度及交付至少65、风险不超过40时建议 Go。得分低于48或风险达到85时建议 No-Go。其余建议 Conditional Go。</p></details>';
  const result = host.querySelector('#decision-result');
  function update() {
    const values = updateSliders(host);
    const industry = industries.find(item => item.id === host.querySelector('select').value);
    const { score, outcome, pros, cons, gaps } = mockProvider.decide(values);
    const list = (title, lines) => '<h3>' + title + '</h3><ul>' + lines.map(line => '<li>' + e(line) + '</li>').join('') + '</ul>';
    result.innerHTML = '<div class="result-card"><h3>' + e(industry.name) + ' · 裁判建议</h3><p><strong class="score">' + score.toFixed(1) +
      '</strong> / 100 · ' + status(outcome, 'demo') + '</p><p>本地规则推演 · 待人工审批</p></div>' + list('正方观点', pros) +
      list('反方观点', cons) + list('证据缺口', [...gaps, '行业验证重点：' + industry.brief]);
  }
  host.addEventListener('input', update);
  host.addEventListener('change', update);
  update();
}
