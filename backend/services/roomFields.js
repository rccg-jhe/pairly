import { cleanText } from '../utils/generate.js';

export const genderOptions = ['Male', 'Female'];
const fieldId = /^(gender|f_[a-f0-9]{16})$/;
const badRequest = (message) => Object.assign(new Error(message), { status: 400 });

export function normaliseFields(input, previous = []) {
  if (!Array.isArray(input) || input.length > 8) throw badRequest('Use up to eight participant questions.');
  const seen = new Set();
  const labels = new Set();
  const fields = input.map((field) => {
    if (!field || typeof field.id !== 'string' || !fieldId.test(field.id) || seen.has(field.id) ||
        typeof field.required !== 'boolean' || typeof field.active !== 'boolean' ||
        (field.shareWithMatch !== undefined && typeof field.shareWithMatch !== 'boolean')) {
      throw badRequest('Invalid participant question.');
    }
    const label = field.id === 'gender' ? 'Gender' : cleanText(field.label);
    if (!label || label.length > 60) throw badRequest('Give each question a label of 1–60 characters.');
    const labelKey = label.toLowerCase();
    if (labels.has(labelKey)) throw badRequest('Give each question a different label.');
    seen.add(field.id);
    labels.add(labelKey);
    return {
      id: field.id,
      label,
      required: field.required,
      active: field.active,
      shareWithMatch: field.shareWithMatch === true,
    };
  });
  if (previous.some((field) => !seen.has(field.id))) {
    throw badRequest('Turn off an existing question to keep its previous answers.');
  }
  return fields;
}

export function sharedAnswers(answers, fields) {
  const values = answers instanceof Map ? Object.fromEntries(answers) : answers ?? {};
  return fields
    .filter((field) => field.shareWithMatch === true && typeof values[field.id] === 'string' && values[field.id])
    .map(({ id, label }) => ({ id, label, value: values[id] }));
}

export function joinFields(fields) {
  return fields.filter((field) => field.active).map(({ id, label, required }) => ({
    id, label, required, ...(id === 'gender' ? { choices: genderOptions } : {}),
  }));
}

export function validateAnswers(answers, fields) {
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) throw badRequest('Invalid answers.');
  const active = fields.filter((field) => field.active);
  const ids = new Set(active.map((field) => field.id));
  if (Object.keys(answers).some((id) => !ids.has(id))) throw badRequest('The room questions have changed. Review them and try again.');
  const result = {};
  for (const { id, label, required } of active) {
    const raw = Object.hasOwn(answers, id) ? answers[id] : '';
    if (typeof raw !== 'string') throw badRequest(`Enter a valid answer for ${label}.`);
    const value = cleanText(raw);
    if (!value && required) throw badRequest(`Please answer ${label}.`);
    if (value.length > 120 || (id === 'gender' && value && !genderOptions.includes(value))) {
      throw badRequest(`Enter a valid answer for ${label}.`);
    }
    if (value) result[id] = value;
  }
  return result;
}
