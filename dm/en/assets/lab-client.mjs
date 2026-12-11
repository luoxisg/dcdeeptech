import { mountWhenVisible } from './lazy.mjs';

const methods = { radar: 'mountRadar', assessment: 'mountAssessment', matching: 'mountMatching', decision: 'mountDecision' };
for (const element of document.querySelectorAll('[data-feature]')) {
  const feature = element.dataset.feature;
  if (feature === 'graph') mountWhenVisible(element, () => import('./graph-client.mjs'), 'mountGraph');
  else mountWhenVisible(element, () => import('./lab-tools.mjs'), methods[feature]);
}
