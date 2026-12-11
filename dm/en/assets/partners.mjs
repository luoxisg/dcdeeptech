import { industries } from './industries.mjs';

const field = (id, label, type = 'text', required = true, options) => ({ id, label, type, required, options });
const organization = field('organization', 'Company name');
const region = field('region', 'Country or region');
const industry = field('industry', 'Industry', 'select', true, industries.map(item => item.name));
const email = field('email', 'Business email', 'email');
const contact = field('contact', 'Contact name and job title');
const capability = field('capability', 'Technology and services', 'textarea');
const integration = field('integration', 'API and systems integration', 'textarea', false);
const coverage = field('coverage', 'Regional coverage');
const experience = field('experience', 'Industry experience', 'textarea', false);
const resources = field('resources', 'Resources for collaboration', 'textarea', false);
const proposal = field('proposal', 'Proposed collaboration', 'textarea');

const ecosystem = [organization, region, contact, email, industry];
export const partners = [
  { id: 'manufacturer', name: 'Manufacturer', en: 'Manufacturing Partners', value: 'Connect with international buyers, plan technical validation and local delivery, and prepare for market entry.',
    fields: [organization, region, field('website', 'Company website', 'url', false), contact, email, industry,
      field('products', 'Key products', 'textarea'), field('advantages', 'Technical strengths', 'textarea'), field('markets', 'Current overseas markets', 'text', false),
      field('certifications', 'International certifications', 'textarea', false), field('support', 'Local technical support', 'textarea'), field('goal', 'Collaboration goals', 'textarea')] },
  { id: 'buyer', name: 'Industrial buyers', en: 'Industrial Buyers', value: 'Turn procurement needs into verifiable constraints, identify candidates and plan a PoC.',
    fields: [organization, region, industry, field('demand', 'Technical requirements', 'textarea'), field('scenario', 'Use case', 'textarea'),
      field('stage', 'Project stage', 'select', true, ['Discovery', 'Solution design', 'PoC', 'Procurement preparation']),
      field('purchase', 'Procurement timeline'), field('validation', 'Is technical validation needed?', 'select', true, ['Yes', 'To be confirmed', 'Not at this stage']), field('email', 'Contact (business email)', 'email')] },
  { id: 'association', name: 'Trade association', en: 'Trade Associations', value: 'Research member needs and organize workshops and feasible joint PoCs.',
    fields: [...ecosystem, capability, coverage, experience, resources, proposal, field('members', 'Member services and priority topics', 'textarea')] },
  { id: 'technology', name: 'AI technology companies', en: 'Technology Partners', value: 'Collaborate on RAG, knowledge graphs, multi-agent workflows and tool integration.',
    fields: [...ecosystem, capability, {...integration, required: true}, coverage, experience, resources, proposal, field('hosting', 'Supported deployments and data boundaries', 'textarea')] },
  { id: 'delivery', name: 'System integrator', en: 'Delivery Partners', value: 'Participate in local design, systems integration, engineering acceptance and maintenance.',
    fields: [...ecosystem, capability, integration, coverage, experience, resources, proposal, field('acceptance', 'Acceptance and maintenance capability', 'textarea')] },
  { id: 'service', name: 'Professional services provider', en: 'Service Partners', value: 'Support international market entry, legal and tax services, and marketing operations.',
    fields: [...ecosystem, capability, coverage, experience, resources, proposal, field('services', 'Specialties and service coverage', 'textarea')] },
  { id: 'strategic', name: 'Strategic investor or pilot site operator', en: 'Strategic & Scenario Partners', value: 'Define the pilot, resource commitments and commercial feasibility metrics together.',
    fields: [...ecosystem, capability, integration, coverage, experience, resources, proposal, field('site', 'Proposed pilot and validation goals', 'textarea')] },
  { id: 'mpo', name: 'MPO service providers', en: 'PH-MPO', value: 'Submit your industrial B2B marketing capability and delivery model.',
    fields: [...ecosystem, capability, coverage, experience, proposal, field('services', 'Service model and quality controls', 'textarea')] },
];

export const maxLength = field => field.type === 'textarea' ? 1200 : 250;
export const demoPrivacy = 'This form demonstrates the local workflow. This service validates the input and retains a duplicate fingerprint in memory for up to 30 minutes. Application details are not saved to disk or sent to a CRM. Use sample information only and omit identity documents, bank details, trade secrets and full technical drawings.';

export function validateApplication(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { errors: { form: 'The submission format is invalid.' } };
  const partner = partners.find(item => item.id === body.type);
  if (!partner) return { errors: { type: 'Choose a partner role.' } };
  const errors = {};
  if (body.consent !== true) errors.consent = 'Read and agree to the data-use statement.';
  const values = {};
  for (const entry of partner.fields) {
    const raw = body[entry.id];
    const value = typeof raw === 'string' ? raw.normalize('NFKC').trim() : '';
    if ((raw !== undefined && typeof raw !== 'string') || value.length > maxLength(entry) || /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(value)) {
      errors[entry.id] = 'Enter valid information within the length limit.';
    } else if (!value && entry.required) {
      errors[entry.id] = 'This field is required.';
    } else if (value && entry.options && !entry.options.includes(value)) {
      errors[entry.id] = 'Choose an option from the list.';
    } else if (value && entry.type === 'email' && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value)) {
      errors[entry.id] = 'Enter a valid business email.';
    } else if (value && entry.type === 'url' && !safeWebsite(value)) {
      errors[entry.id] = 'Enter a valid HTTP or HTTPS address.';
    }
    values[entry.id] = value;
  }
  return { errors, application: { type: partner.id, ...values } };
}

function safeWebsite(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password && Boolean(url.hostname);
  } catch {
    return false;
  }
}
