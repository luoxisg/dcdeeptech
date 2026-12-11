import { maxLength } from './partners.mjs';
import { selectOptions } from './ui.mjs';

export function renderFields(partner) {
  return partner.fields.map(field => {
    const attrs = ' name="' + field.id + '" id="field-' + field.id + '" aria-describedby="error-' + field.id + '"' + (field.required ? ' required' : '');
    const length = ' maxlength="' + maxLength(field) + '"';
    const input = field.options ? '<select' + attrs + '><option value="">Select an option</option>' + selectOptions(field.options) + '</select>' :
      field.type === 'textarea' ? '<textarea' + attrs + length + ' rows="3"></textarea>' :
        '<input type="' + field.type + '"' + attrs + length + (field.id === 'email' ? ' autocomplete="email"' : '') + '>';
    return '<div class="field' + (field.type === 'textarea' ? ' full' : '') + '"><label for="field-' + field.id + '">' + field.label + ' <small>' +
      (field.required ? 'Required' : 'Optional') + '</small></label>' + input + '<span class="field-error" id="error-' + field.id + '"></span></div>';
  }).join('');
}
