import { escape as e, selectOptions, status } from './ui.mjs';
import { industries } from './industries.mjs';
import { mockProvider, assessments, assessmentGates, decisionFactors, demoRequirements } from './lab.mjs';

const industryOptions = industries.map(item => '<option value="' + item.id + '">' + item.name + '</option>').join('');
const industryName = id => industries.find(item => item.id === id).name;
const selector = (label, id, options) => '<label>' + label + '<select name="' + id + '" aria-label="' + label + '">' + options + '</select></label>';
const all = '<option value="">All</option>';

export function mountRadar(host) {
  const data = mockProvider.radar();
  const allOptions = key => all + selectOptions([...new Set(data.map(entry => entry[key]))]);
  const filters = [['Industry', 'industry', all + industryOptions], ['Country', 'country', allOptions('country')],
    ['Opportunity type', 'type', allOptions('type')], ['Project stage', 'stage', allOptions('stage')]];
  host.innerHTML = '<form class="controls">' + filters.map(args => selector(...args)).join('') +
    '</form><p class="result-note" role="status"></p><div class="radar-results section-results"></div>';
  const form = host.querySelector('form');
  const cards = host.querySelector('.radar-results');
  const count = host.querySelector('[role=status]');
  function update() {
    const active = Object.entries(Object.fromEntries(new FormData(form))).filter(([, value]) => value);
    const matches = data.filter(entry => active.every(([key, value]) => entry[key] === value));
    count.textContent = matches.length + ' simulated opportunities. These scenarios are synthetic.';
    cards.innerHTML = matches.length ? matches.map(item => '<article class="card"><span class="eyebrow">' +
      [industryName(item.industry), item.country, item.type, item.stage].map(e).join(' / ') + '</span><h3>' + e(item.need) +
      '</h3><dl class="facts"><dt>Procurement and trends</dt><dd>' + e(item.trend) + '</dd><dt>Potential partners</dt><dd>' + e(item.partners) + '</dd></dl></article>').join('') :
      '<p>No simulated opportunities match these filters.</p>';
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
    '<title id="assessment-figure-title">Supplier assessment radar chart</title><desc id="assessment-figure-desc">' +
    values.map((value, index) => assessments[index][0] + ' ' + value + ' points').join('，') + '</desc>' +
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
    '<h3>Mandatory review gates</h3><div class="controls">' + assessmentGates.map((name, index) => selector(name, 'gate-' + index,
      '<option value="unknown">Unverified</option><option value="pass">Verified and compliant</option><option value="fail">Confirmed noncompliance</option>')).join('') +
    '</div><p class="result-note">The score compares manufacturing capability. Noncompliance disqualifies a supplier. Unverified conditions stay in review.</p>';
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

const matchStates = { pass: 'Meets requirement', fail: 'Technical deviation', unknown: 'Unknown · evidence missing' };
function matchingResults(template, requirements) {
  return mockProvider.match(template, requirements).map(item => '<article class="result-card"><h3>' + e(item.name) +
    '</h3><p>' + status(item.status, 'demo') + ' · Match score ' + item.score + '/100 · evidence coverage (confidence indicator) ' + item.confidence +
    '%</p><div class="table-wrap" role="region" aria-label="' + e(item.name) + ' requirements matrix" tabindex="0"><table role="table"><caption>Technical requirements matrix · all requirements are mandatory</caption>' +
    '<thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Requirement</th><th scope="col" role="columnheader">Target</th><th scope="col" role="columnheader">Sample value</th><th scope="col" role="columnheader">Result / evidence</th></tr></thead><tbody role="rowgroup">' +
    item.rows.map(row => '<tr role="row"><th scope="row" role="rowheader">' + e(row.label) + '</th>' +
      matrixCell('Target', e(row.want)) + matrixCell('Sample value', e(row.value ?? '—')) +
      matrixCell('Result / evidence', matchStates[row.status] + (row.source ? ' · ' + e(row.source) : '')) + '</tr>').join('') +
    '</tbody></table></div><p class="result-note">PoC recommendation:' + (item.status.startsWith('Rules passed') ? e(template.poc) :
      item.status === 'Evidence missing · review required' ? 'Complete the evidence and obtain engineering review before deciding whether to run a trial.' : 'Resolve the mandatory technical deviations in the matrix, then reassess.') + '</p></article>').join('');
}

export function mountMatching(host) {
  host.innerHTML = '<p class="result-note">Demo Suppliers A, B and C are fictional. All specifications and evidence are for illustration.</p><div class="controls">' +
    selector('Sample requirement template', 'template', industryOptions) + '</div><form class="match-form"><h3></h3><div class="controls" id="match-fields"></div>' +
    '<button class="button primary" type="submit">Run matching rules</button></form><p class="section-results" role="status"></p><div class="match-results"></div>';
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
    notice.textContent = 'Checked 3 sample candidates. The results require engineering review.';
  }
  select.addEventListener('change', renderTemplate);
  form.addEventListener('input', () => {
    results.replaceChildren();
    notice.textContent = 'Requirements changed. Run matching rules to update the results.';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    calculate();
  });
  renderTemplate();
}

export function mountDecision(host) {
  host.innerHTML = '<div class="controls">' + selector('Industry to assess', 'industry', industryOptions) + '</div>' +
    '<div class="decision-grid"><div>' + sliders(decisionFactors, [75, 65, 58, 52, 70, 50]) +
    '</div><div id="decision-result" aria-live="polite"></div></div>' +
    '<details class="result-card"><summary>Scoring method and decision thresholds</summary><p>Market demand 25%, maturity 15%, willingness to pay 20%, delivery 20%, low competitive pressure 10%, low funding and operating risk 10%.' +
    'The rules recommend Go at 72 points or above, with maturity and delivery at 65 or above and risk at 40 or below. Below 48 points or at 85 risk or above, they recommend No-Go. Other outcomes are Conditional Go.</p></details>';
  const result = host.querySelector('#decision-result');
  function update() {
    const values = updateSliders(host);
    const industry = industries.find(item => item.id === host.querySelector('select').value);
    const { score, outcome, pros, cons, gaps } = mockProvider.decide(values);
    const list = (title, lines) => '<h3>' + title + '</h3><ul>' + lines.map(line => '<li>' + e(line) + '</li>').join('') + '</ul>';
    result.innerHTML = '<div class="result-card"><h3>' + e(industry.name) + ' · Decision recommendation</h3><p><strong class="score">' + score.toFixed(1) +
      '</strong> / 100 · ' + status(outcome, 'demo') + '</p><p>Local rule-based assessment · human approval required</p></div>' + list('Supporting case', pros) +
      list('Challenging case', cons) + list('Evidence gaps', [...gaps, 'Priority industry check:' + industry.brief]);
  }
  host.addEventListener('input', update);
  host.addEventListener('change', update);
  update();
}
