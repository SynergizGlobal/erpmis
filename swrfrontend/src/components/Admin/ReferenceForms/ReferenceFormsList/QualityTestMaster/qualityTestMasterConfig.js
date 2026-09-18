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
export const FREQUENCY_UNITS = ['Cum', 'm', 'Sqm', 'MT', 'Bag'];
export const TEXT_LIMITS = {
  materialCode: 40, materialGroup: 100, testName: 150,
  testMethodStandard: 150, acceptanceCriteria: 300,
  frequencyBasis: 30, frequencyUnit: 20, mandatoryAttachments: 300
};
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
  material: null,
  materialGroup: '',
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
