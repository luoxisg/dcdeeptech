import { aidcChains, industries } from './industries.mjs';
import { flow } from './ui.mjs';

export { industries };

export function industryPanel(industry) {
  const technical = flow(industry.diagram, industry.name + ' technology architecture', industry.chain);
  return '<div class="industry-intro"><div><span class="eyebrow">' + industry.en + '</span><h3>' + industry.name + '</h3><p>' + industry.brief + '</p></div>' +
    '<dl class="facts"><dt>Product categories</dt><dd>' + industry.products + '</dd><dt>International demand</dt><dd>' + industry.market + '</dd><dt>Partner categories</dt><dd>' + industry.partners + '</dd></dl></div>' +
    technical + (industry.id === 'aidc' ? '<div class="chain-grid">' +
      aidcChains.map(chain => flow(chain.id, chain.name, chain.nodes)).join('') + '</div>' : '');
}
