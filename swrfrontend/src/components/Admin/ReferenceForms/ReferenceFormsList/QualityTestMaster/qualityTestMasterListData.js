export const QUALITY_TEST_MASTER_PAGE_SIZE = 5;

export const QUALITY_TEST_MASTER_RECORDS = [
  {
    testCode: 'QTM-001',
    testName: 'Fineness Test',
    testMethodStandard: 'IS 4031 (Part 1)',
    material: 'Cement',
    frequency: 'Per Batch/Lot',
    active: true
  },
  {
    testCode: 'QTM-002',
    testName: 'Compressive Strength',
    testMethodStandard: 'IS 4031 (Part 6)',
    material: 'Cement',
    frequency: '7 Days',
    active: true
  },
  {
    testCode: 'QTM-003',
    testName: 'Sieve Analysis',
    testMethodStandard: 'IS 2386 (Part 1)',
    material: 'Fine Aggregate',
    frequency: '100 MT',
    active: true
  },
  {
    testCode: 'QTM-004',
    testName: 'Tensile Strength',
    testMethodStandard: 'IS 1608: Mechanical testing of metals',
    material: 'Reinforcement Steel',
    frequency: 'Per Source',
    active: false
  },
  {
    testCode: 'QTM-005',
    testName: 'Water Absorption',
    testMethodStandard: 'IS 3495 (Part 2)',
    material: 'Bricks',
    frequency: 'As Required',
    active: true
  },
  {
    testCode: 'QTM-006',
    testName: 'Impact Value',
    testMethodStandard: 'IS 2386 (Part 4)',
    material: 'Coarse Aggregate',
    frequency: 'Per Structure',
    active: false
  }
];
