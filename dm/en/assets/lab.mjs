import { industries } from './industries.mjs';

export const assessments = [
  ['Technical competitiveness', 25], ['Quality and certification', 15], ['International price competitiveness', 15],
  ['Overseas technical support', 15], ['Manufacturing and delivery', 10], ['Export digital readiness', 10], ['Willingness to collaborate', 10],
];

export const assessmentGates = ['Company and product authenticity', 'Compliance with mandatory certifications', 'Major safety, quality and IP risks resolved'];
export const decisionFactors = ['Market demand', 'Technical maturity', 'Customer willingness to pay', 'Competitive pressure', 'Delivery capability', 'Funding and operating risk'];
const round = value => Math.round(value * 10) / 10;

export function assessSupplier(values, gates) {
  const score = round(assessments.reduce((total, [, weight], index) => total + values[index] * weight / 100, 0));
  const status = gates.includes('fail') ? 'Disqualified' : gates.every(gate => gate === 'pass') ? 'Eligible for human review' : 'Pending review';
  return { score, status };
}

const criteria = [
  { id: 'capacity', label: 'Cooling capacity (kW)', type: 'number', min: 1, max: 5000, weight: 25 },
  { id: 'power', label: 'Power supply', options: ['V three-phase', 'V three-phase'], weight: 10 },
  { id: 'mount', label: 'Installation', options: ['In-row', 'Rack-mounted'], weight: 10 },
  { id: 'fluid', label: 'Coolant compatibility', options: ['Deionized water', 'Water-based glycol'], weight: 15 },
  { id: 'interface', label: 'Communications interface', options: ['Modbus TCP', 'BACnet/IP'], weight: 10 },
  { id: 'region', label: 'Regional delivery capability', options: ['Singapore', 'Malaysia', 'Multiple ASEAN countries'], weight: 15 },
  { id: 'certificate', label: 'Required certification evidence', options: ['Sample compliance report', 'Sample independent test report'], weight: 15 },
];
const demoCandidate = (letter, values, fields = criteria) => ({
  name: 'Demo Supplier ' + letter, demo: true,
  evidence: Object.fromEntries(fields.flatMap(({ id }, index) => {
    const value = values[index];
    return value === null ? [] : [[id, { value, source: 'Sample evidence ' + letter + String(index + 1).padStart(2, '0') }]];
  })),
});

const profiles = [
  ['Connected pet equipment', 'Device connection success rate (%)', 95, 'Wi-Fi', 'BLE', 'App interoperability report'],
  ['Home robotics scenario', 'Task completion rate (%)', 90, 'On-device execution', 'Cloud coordination', 'Stop validation records'],
  ['PCB vision inspection', 'Line rate (parts/min)', 80, 'PLC / OPC UA', 'MES REST API', 'Sample misses and false-positive records'],
  ['Enterprise knowledge agent', 'Citation accuracy (%)', 95, 'Private deployment', 'Dedicated tenant', 'Access isolation test records'],
  ['Home safety notifications', 'Event delivery rate (%)', 95, 'Community duty desk', 'Family notifications', 'Human review and authorization records'],
  ['Multisource alert correlation', 'Event correlation accuracy (%)', 90, 'VMS', 'Standalone event platform', 'Sample review records'],
  ['Family archive retrieval', 'Authorized retrieval success rate (%)', 99, 'Private RAG', 'Offline archive', 'Provenance and access test records'],
];

export const demoRequirements = {
  aidc: { demo: true, title: 'CDU selection for a high-density data center', fields: criteria,
    defaults: [800, 'V three-phase', 'In-row', 'Deionized water', 'Modbus TCP', 'Singapore', 'Sample compliance report'],
    candidates: [
      demoCandidate('A', [900, 'V three-phase', 'In-row', 'Deionized water', 'Modbus TCP', 'Singapore', 'Sample compliance report']),
      demoCandidate('B', [650, 'V three-phase', 'In-row', 'Water-based glycol', 'BACnet/IP', 'Malaysia', 'Sample independent test report']),
      demoCandidate('C', [1000, 'V three-phase', 'In-row', null, 'Modbus TCP', 'Singapore', null]),
    ],
    poc: 'Ask the engineering lead to verify thermal load, flow and pressure differential with the target coolant under design conditions. Check interlocks, alarms and pressure-loss response.',
  },
};

industries.slice(1).forEach((industry, index) => {
  const [title, metric, target, integration, alternative, evidence] = profiles[index];
  const isRate = metric.endsWith('(%)');
  const fields = [
    { id: 'capacity', label: metric, type: 'number', min: 1, max: isRate ? 100 : 5000, weight: 40 },
    { id: 'interface', label: 'Integration method', options: [integration, alternative], weight: 20 },
    { id: 'region', label: 'Delivery region', options: ['Singapore', 'Malaysia'], weight: 20 },
    { id: 'certificate', label: 'Required validation material', options: [evidence], weight: 20 },
  ];
  demoRequirements[industry.id] = {
    demo: true, title, fields, defaults: [target, integration, 'Singapore', evidence],
    candidates: [
      demoCandidate('A', [Math.min(fields[0].max, target + 5), integration, 'Singapore', evidence], fields),
      demoCandidate('B', [target - 10, alternative, 'Malaysia', evidence], fields),
      demoCandidate('C', [target, integration, 'Singapore', null], fields),
    ],
    poc: 'Define reproducible acceptance samples for the target environment and validate' + metric + '. Have the owner review' + evidence + '.',
  };
});

export function matchDemand(template, requirements) {
  return template.candidates.map(candidate => {
    const rows = template.fields.map((field, index) => {
      const want = requirements[index];
      const evidence = candidate.evidence[field.id];
      const status = !evidence?.source || evidence.value == null ? 'unknown' : (
        field.type === 'number' ? Number(evidence.value) >= Number(want) : evidence.value === want
      ) ? 'pass' : 'fail';
      return { label: field.label, want, value: evidence?.value, source: evidence?.source, status, weight: field.weight };
    });
    return {
      name: candidate.name, rows,
      score: rows.reduce((sum, row) => sum + (row.status === 'pass' ? row.weight : 0), 0),
      confidence: rows.reduce((sum, row) => sum + (row.status !== 'unknown' ? row.weight : 0), 0),
      status: rows.some(row => row.status === 'fail') ? 'Mandatory requirement failed' : rows.some(row => row.status === 'unknown') ? 'Evidence missing · review required' : 'Rules passed · human review required',
    };
  });
}

export function makeDecision([demand, maturity, payment, competition, delivery, risk]) {
  const score = round((demand * 25 + maturity * 15 + payment * 20 + (100 - competition) * 10 + delivery * 20 + (100 - risk) * 10) / 100);
  const outcome = score < 48 || risk >= 85 ? 'No-Go' : score >= 72 && maturity >= 65 && delivery >= 65 && risk <= 40 ? 'Go' : 'Conditional Go';
  return { score, outcome, pros: ['Market demand ' + demand + ' / 100, willingness to pay ' + payment + ' / 100.', 'Technical maturity ' + maturity + ' / 100, delivery capability ' + delivery + ' / 100.'],
    cons: ['Competitive pressure ' + competition + ' / 100. Check prices and alternatives.', 'Funding and operating risk ' + risk + ' / 100. Verify delivery costs and cash flow.'],
    gaps: ['Sources and dates for customer interviews, willingness-to-pay validation and comparable quotes.', 'Evidence grades for test reports, regional service commitments and cost estimates.'] };
}

const radarExamples = [
  ['Singapore', 'Procurement preparation', 'Technical collaboration', 'High-density racks and CDUs', 'Liquid-cooling interfaces, load evidence and local commissioning'],
  ['Malaysia', 'Discovery', 'Channel partnership', 'Connected feeders, fountains and in-store trials', 'IoT interoperability and regional support'],
  ['Singapore', 'Solution design', 'Technical collaboration', 'Household cleaning and patrol', 'Obstacle avoidance and compact spaces'],
  ['Vietnam', 'PoC', 'Joint validation', 'PCB defect detection and edge inference', 'Sample coverage and production cycle time'],
  ['Singapore', 'PoC', 'Joint validation', 'Enterprise knowledge base and tool calling', 'Authorized citations and human approval'],
  ['Singapore', 'Discovery', 'Pilot partnership', 'Home safety and community notifications', 'Age-friendly interaction and human support'],
  ['Malaysia', 'Solution design', 'Technical collaboration', 'Multisource event fusion', 'Video platform integration, privacy and false alerts'],
  ['Singapore', 'Discovery', 'Pilot partnership', 'Family document digitization', 'Multilingual OCR, provenance and member consent'],
];
export const radar = industries.flatMap((industry, index) => {
  const [country, stage, type, need, trend] = radarExamples[index];
  return [
    { demo: true, industry: industry.id, country, stage, type, need, trend, partners: industry.partners },
    { demo: true, industry: industry.id, country: country === 'Singapore' ? 'Malaysia' : 'Singapore',
      stage: 'Solution design', type: 'Joint validation', need: industry.name + ' regional delivery validation', trend: industry.brief, partners: industry.partners },
  ];
});

export const mockProvider = Object.freeze({
  mode: 'mock',
  radar: () => radar,
  assess: assessSupplier,
  match: matchDemand,
  decide: makeDecision,
});
