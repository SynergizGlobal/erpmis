// Sample material options for UI review; API integration is deferred.
export const MATERIAL_OPTIONS = [
  { value: 'cement', label: 'Cement' },
  { value: 'aggregate', label: 'Aggregate' },
  { value: 'steel', label: 'Steel' }
];
export const FREQUENCY_BASES = [
  'QUANTITY_BASED',
  'PER_BATCH_LOT',
  'PER_SOURCE',
  'WEEKLY_TIME',
  'LENGTH_BASED',
  'AREA_BASED',
  'PER_STRUCTURE',
  'AS_REQUIRED'
];
export const FREQUENCY_UNITS = ['Cum', 'm', 'Sqm'];
export const PERIOD_DAY_OPTIONS = [7, 28, 84, 365];
export const TEXT_FIELDS = [
  ['testName', 'Test Name', 'Enter test name'],
  [
    'testMethodStandard',
    'Test Method / Standard',
    'Enter method, standard or IS code'
  ],
  [
    'acceptanceCriteria',
    'Acceptance Criteria',
    'Enter criteria or permissible limits'
  ]
];
export const createEmptyTest = () => ({
  materials: [],
  testName: '',
  testMethodStandard: '',
  acceptanceCriteria: '',
  frequencyBasis: '',
  frequencyQuantity: '',
  frequencyUnit: '',
  periodDays: '',
  mandatoryAttachments: '',
  active: true
});
