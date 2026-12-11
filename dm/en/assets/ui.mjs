export const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

export const selectOptions = values => values.map(value => '<option>' + escape(value) + '</option>').join('');

export function flow(id, name, nodes, { title = true, loop = false } = {}) {
  return '<figure class="diagram" id="arch-' + id + '"' + (title ? ' aria-labelledby="caption-' + id + '"' : ' aria-label="' + escape(name) + '"') + '>' +
    (title ? '<figcaption id="caption-' + id + '">' + escape(name) + '</figcaption>' : '') +
    '<ol class="flow">' + nodes.map(([name, detail]) => '<li><details><summary>' + escape(name) +
      '</summary><p>' + escape(detail) + '</p></details></li>').join('') + '</ol>' +
    (loop ? '<p class="loop-note">The final step feeds its results back into the next cycle.</p>' : '') + '</figure>';
}

export const status = (text, type = '') => '<span class="status ' + type + '">' + escape(text) + '</span>';
