import api from '../../../../../api/axiosInstance';
import {
  FREQUENCY_BASES,
  FREQUENCY_UNITS,
  TEXT_LIMITS
} from './qualityTestMasterConfig';

export async function loadMaterials(signal) {
  const { data } = await api.get('/api/material-master', { signal });
  if (!data.success || !Array.isArray(data.data))
    throw new Error('Invalid material response.');
  return data.data.map(({ materialCode, materialName }) => ({
    value: materialCode,
    label: `${materialCode} — ${materialName}`
  }));
}

export async function addQualityTest(payload) {
  const response = await api.post('/api/quality-test-master/add', payload);
  if (response.status !== 201 || !response.data.success) {
    throw new Error('Unexpected Add response.');
  }
  return response.data;
}

// Inspect the decimal representation before conversion to a JavaScript number.
function decimalParts(value) {
  const match =
    /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/.exec(value);
  if (!match) return null;
  const fraction = match[3] ?? match[4] ?? '';
  const exponent = Number(match[5] || 0);
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > 2147483647)
    return null;
  let digits = ((match[2] || '') + fraction).replace(/^0+/, '');
  const trailing = digits.match(/0+$/)?.[0].length || 0;
  digits = digits.slice(0, digits.length - trailing);
  return {
    negative: match[1] === '-',
    digits,
    scale: fraction.length - exponent - trailing
  };
}

export function buildPayload(draft) {
  const text = (value) => value?.trim() || null;
  const number = (value) => (value.trim() === '' ? null : Number(value));
  const weekly = draft.frequencyBasis === 'WEEKLY_TIME';
  return {
    materialCode: text(draft.material?.value),
    materialGroup: text(draft.materialGroup),
    testName: text(draft.testName),
    testMethodStandard: text(draft.testMethodStandard),
    acceptanceCriteria: text(draft.acceptanceCriteria),
    frequencyBasis: text(draft.frequencyBasis),
    frequencyQuantity: weekly ? null : number(draft.frequencyQuantity),
    frequencyUnit: weekly ? null : text(draft.frequencyUnit),
    periodDays: weekly ? number(draft.periodDays) : null,
    mandatoryAttachments: text(draft.mandatoryAttachments),
    active: draft.active
  };
}

export function validateDraft(draft, badInputs = {}) {
  const errors = {};
  const weekly = draft.frequencyBasis === 'WEEKLY_TIME';
  const values = {
    ...draft,
    materialCode: draft.material?.value || '',
    frequencyUnit: weekly ? '' : draft.frequencyUnit
  };
  ['materialCode', 'testName', 'frequencyBasis'].forEach((name) => {
    if (!values[name].trim()) errors[name] = 'This field is required.';
  });
  Object.entries(TEXT_LIMITS).forEach(([name, limit]) => {
    if (Array.from(values[name].trim()).length > limit)
      errors[name] = `Maximum ${limit} characters allowed.`;
  });
  if (draft.frequencyBasis && !FREQUENCY_BASES.includes(draft.frequencyBasis))
    errors.frequencyBasis = 'Select a valid frequency basis.';
  if (
    !weekly &&
    draft.frequencyUnit &&
    !FREQUENCY_UNITS.includes(draft.frequencyUnit)
  )
    errors.frequencyUnit = 'Select a valid frequency unit.';
  const name = weekly ? 'periodDays' : 'frequencyQuantity';
  const value = draft[name].trim();
  const parts = value ? decimalParts(value) : null;
  if (badInputs[name] || (value && !parts))
    errors[name] = 'Enter a valid number.';
  else if (parts && !weekly) {
    if (parts.negative || !parts.digits)
      errors[name] = 'Quantity must be positive.';
    else if (parts.scale > 3 || parts.digits.length - parts.scale > 11)
      errors[name] = 'Quantity must fit numeric(14,3) without rounding.';
  } else if (parts && parts.digits) {
    const length = parts.digits.length - parts.scale;
    if (parts.scale > 0 || length > 10)
      errors[name] = 'Period Days must be a 32-bit integer.';
    else {
      const integer = parts.digits + '0'.repeat(-parts.scale);
      const limit = parts.negative ? '2147483648' : '2147483647';
      if (integer.length === limit.length && integer > limit)
        errors[name] = 'Period Days must be a 32-bit integer.';
    }
  }
  if (typeof draft.active !== 'boolean') errors.active = 'Select Yes or No.';
  return errors;
}
