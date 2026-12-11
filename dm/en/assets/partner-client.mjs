import { connectApplications, sendApplication } from '/dm/assets/application-service.mjs';
import { partners, validateApplication } from './partners.mjs';
import { renderFields } from './partner-fields.mjs';

const form = document.querySelector('#application-form');
const buttons = [...document.querySelectorAll('#partner-types [data-partner]')];
const fields = document.querySelector('#application-fields');
const result = document.querySelector('#application-status');
const submit = form.querySelector('[type=submit]');
const drafts = new Map();

function showPartner(partner) {
  const current = form.elements.type.value;
  drafts.set(current, Object.fromEntries(new FormData(form)));
  form.elements.type.value = partner.id;
  fields.innerHTML = renderFields(partner);
  for (const field of partner.fields) {
    form.elements[field.id].value = drafts.get(partner.id)?.[field.id] ?? '';
  }
  document.querySelector('#application-title').textContent = partner.name;
  document.querySelector('#application-value').textContent = partner.value;
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.partner === partner.id)));
  result.textContent = '';
  displayErrors({});
}

function displayErrors(errors) {
  for (const element of form.querySelectorAll('.field-error')) {
    const id = element.id.replace('error-', '');
    element.textContent = errors[id] ?? '';
    const field = form.elements.namedItem(id);
    if (errors[id]) field?.setAttribute('aria-invalid', 'true');
    else field?.removeAttribute('aria-invalid');
  }
}

for (const button of buttons) {
  button.addEventListener('click', () => {
    const partner = partners.find(item => item.id === button.dataset.partner);
    showPartner(partner);
    const url = new URL(location.href);
    if (url.searchParams.get('type') !== partner.id) {
      url.searchParams.delete('opportunity');
      document.querySelector('#application-opportunity').textContent = '';
    }
    url.searchParams.set('type', partner.id);
    history.replaceState(history.state, '', url);
    window.dispatchEvent(new Event('dm-routechange'));
  });
}
const initial = partners.find(item => item.id === new URLSearchParams(location.search).get('type'));
if (initial) showPartner(initial);
await connectApplications(form);
submit.disabled = false;

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  const payload = Object.fromEntries(new FormData(form));
  payload.consent = form.elements.consent.checked;
  const { errors } = validateApplication(payload);
  displayErrors(errors);
  if (Object.keys(errors).length) {
    result.textContent = 'Review the highlighted application fields.';
    form.querySelector('[aria-invalid=true]')?.focus();
    return;
  }
  if (form.hasAttribute('data-preview')) {
    result.textContent = 'Browser validation passed. The application was not submitted.';
    result.focus();
    return;
  }
  submit.disabled = true;
  for (const button of buttons) button.disabled = true;
  result.textContent = 'Validating application details…';
  try {
    const data = await sendApplication(form, payload);
    displayErrors(data.errors ?? {});
    result.textContent = data.message;
    if (data.saved) {
      form.reset();
      drafts.clear();
      form.elements.type.value = buttons.find(button => button.getAttribute('aria-pressed') === 'true').dataset.partner;
    }
    const invalid = form.querySelector('[aria-invalid=true]');
    (invalid ?? result).focus();
  } catch {
    result.textContent = 'Could not reach the validation service. Submission was not confirmed. Try again later.';
    result.focus();
  } finally {
    submit.disabled = false;
    for (const button of buttons) button.disabled = false;
  }
});
