const createRecord = ({
  testName,
  batchLotNumber,
  description,
  documentName,
  ...record
}) => ({
  ...record,
  timeRaised: "10:15 AM",
  testName,
  batchLotNumber,
  description,
  supportingDocuments: [
    {
      id: `${record.id}-supporting-document-1`,
      name: documentName,
      size: "1.24 MB",
      type: "pdf"
    }
  ],
  contractorAction: {
    actionTaken:
      record.status === "Open" || record.status === "Overdue"
        ? ""
        : `Corrective action taken for ${record.materialName} and submitted for review.`,
    completionDate:
      record.status === "Open" || record.status === "Overdue"
        ? ""
        : record.dateRaised,
    attachments:
      record.status === "Open" || record.status === "Overdue"
        ? []
        : [
            {
              id: `${record.id}-corrective-document-1`,
              name: "Corrective_Action_Report.pdf",
              size: "1.36 MB",
              type: "pdf"
            }
          ]
  },
  verification: {
    remarks:
      record.status === "Closed"
        ? "The corrective action has been verified and the item can be closed."
        : "",
    decision: record.status === "Returned" ? "return" : "close",
    attachments: []
  }
});

export const NCR_OBSERVATIONS = [
  createRecord({
    id: "NCR-2026-00045",
    type: "NCR",
    dateRaised: "2026-09-08",
    project: "Doubling Hospet–Hubballi",
    section: "Hospet–Hubballi",
    contract: "SWR/HSPL-HB/CIVIL/01",
    source: "Quality Test",
    testName: "Grain Size Analysis",
    materialName: "Borrow Soil",
    materialReceiptId: "MR-2026-00045",
    batchLotNumber: "BS-07082026-01",
    severity: "Critical",
    pendingWith: "Contractor",
    status: "Open",
    description:
      "Grain size analysis result does not conform to the limits specified in specification clause 400.3.2.",
    documentName: "GSA_Result_BS07082026-01.pdf"
  }),
  createRecord({
    id: "OBS-2026-00044",
    type: "Observation",
    dateRaised: "2026-09-07",
    project: "Doubling Hospet–Hubballi",
    section: "Hospet–Hubballi",
    contract: "SWR/HSPL-HB/CIVIL/01",
    source: "Quality Test",
    testName: "Cement Consistency Test",
    materialName: "Cement",
    materialReceiptId: "MR-2026-00044",
    batchLotNumber: "CEM-06092026-02",
    severity: "Minor",
    pendingWith: "Engineer",
    status: "Action Submitted",
    description:
      "Minor variation was observed in the cement consistency result and requires verification.",
    documentName: "Cement_Consistency_Result.pdf"
  }),
  createRecord({
    id: "NCR-2026-00043",
    type: "NCR",
    dateRaised: "2026-09-06",
    project: "Ballari–Chikjajur",
    section: "Ballari–Chikjajur",
    contract: "SWR/BLR-CKJ/CIVIL/02",
    source: "Quality Test",
    testName: "Sieve Analysis",
    materialName: "M-Sand",
    materialReceiptId: "MR-2026-00043",
    batchLotNumber: "MS-05092026-03",
    severity: "Major",
    pendingWith: "Contractor",
    status: "Returned",
    description:
      "The submitted M-Sand sample does not meet the approved grading requirements.",
    documentName: "M_Sand_Sieve_Analysis.pdf"
  }),
  createRecord({
    id: "OBS-2026-00042",
    type: "Observation",
    dateRaised: "2026-09-05",
    project: "Davanagere–Harihar",
    section: "Davanagere–Harihar",
    contract: "SWR/DVG-HR/CIVIL/03",
    source: "Quality Test",
    testName: "Compressive Strength Test",
    materialName: "PCC",
    materialReceiptId: "MR-2026-00042",
    batchLotNumber: "PCC-04092026-01",
    severity: "Moderate",
    pendingWith: "—",
    status: "Closed",
    description:
      "The initial PCC strength result required clarification and supporting test evidence.",
    documentName: "PCC_Strength_Result.pdf"
  }),
  createRecord({
    id: "NCR-2026-00041",
    type: "NCR",
    dateRaised: "2026-09-04",
    project: "Chitradurga–Hosadurga",
    section: "Chitradurga–Hosadurga",
    contract: "SWR/CHD-HDG/CIVIL/04",
    source: "Quality Test",
    testName: "Concrete Cube Test",
    materialName: "Concrete",
    materialReceiptId: "MR-2026-00041",
    batchLotNumber: "RMC-03092026-01",
    severity: "Major",
    pendingWith: "Contractor",
    status: "Overdue",
    description:
      "Concrete cube strength is below the specified acceptance criteria and corrective action is overdue.",
    documentName: "Concrete_Cube_Test_Result.pdf"
  }),
  createRecord({
    id: "NCR-2026-00040",
    type: "NCR",
    dateRaised: "2026-09-03",
    project: "Tumakuru–Kadur",
    section: "Tumakuru–Kadur",
    contract: "SWR/TMK-KDR/CIVIL/05",
    source: "Quality Test",
    testName: "Tensile Strength Test",
    materialName: "Steel",
    materialReceiptId: "MR-2026-00040",
    batchLotNumber: "STL-02092026-01",
    severity: "Moderate",
    pendingWith: "Contractor",
    status: "Open",
    description:
      "The steel test certificate requires corrective evidence against the specified tensile strength.",
    documentName: "Steel_Tensile_Test.pdf"
  }),
  createRecord({
    id: "OBS-2026-00039",
    type: "Observation",
    dateRaised: "2026-09-02",
    project: "Doubling Hospet–Hubballi",
    section: "Hubballi Yard",
    contract: "SWR/HSPL-HB/CIVIL/02",
    source: "Quality Test",
    testName: "Fineness Test",
    materialName: "Fly Ash",
    materialReceiptId: "MR-2026-00039",
    batchLotNumber: "FA-01092026-02",
    severity: "Minor",
    pendingWith: "—",
    status: "Closed",
    description:
      "A minor documentation variance was observed in the fly ash fineness test record.",
    documentName: "Fly_Ash_Fineness_Result.pdf"
  }),
  createRecord({
    id: "NCR-2026-00038",
    type: "NCR",
    dateRaised: "2026-09-01",
    project: "Ballari–Chikjajur",
    section: "Ballari–Chikjajur",
    contract: "SWR/BLR-CKJ/CIVIL/02",
    source: "Quality Test",
    testName: "CBR Test",
    materialName: "Borrow Soil",
    materialReceiptId: "MR-2026-00038",
    batchLotNumber: "BS-31082026-02",
    severity: "Minor",
    pendingWith: "Engineer",
    status: "Action Submitted",
    description:
      "The CBR result requires engineer verification against the approved borrow-soil criteria.",
    documentName: "Borrow_Soil_CBR_Result.pdf"
  }),
  createRecord({
    id: "OBS-2026-00037",
    type: "Observation",
    dateRaised: "2026-08-31",
    project: "Davanagere–Harihar",
    section: "Harihar Yard",
    contract: "SWR/DVG-HR/CIVIL/03",
    source: "Quality Test",
    testName: "Water Quality Test",
    materialName: "Water",
    materialReceiptId: "MR-2026-00037",
    batchLotNumber: "WTR-30082026-01",
    severity: "Moderate",
    pendingWith: "Contractor",
    status: "Returned",
    description:
      "The submitted water-quality result requires additional corrective documentation.",
    documentName: "Water_Quality_Result.pdf"
  }),
  createRecord({
    id: "NCR-2026-00036",
    type: "NCR",
    dateRaised: "2026-08-30",
    project: "Chitradurga–Hosadurga",
    section: "Chitradurga–Hosadurga",
    contract: "SWR/CHD-HDG/CIVIL/04",
    source: "Quality Test",
    testName: "Penetration Test",
    materialName: "Bitumen",
    materialReceiptId: "MR-2026-00036",
    batchLotNumber: "BIT-29082026-01",
    severity: "Critical",
    pendingWith: "Contractor",
    status: "Overdue",
    description:
      "Bitumen penetration results are outside the permitted range and corrective action is overdue.",
    documentName: "Bitumen_Penetration_Result.pdf"
  }),
  createRecord({
    id: "NCR-2026-00035",
    type: "NCR",
    dateRaised: "2026-08-29",
    project: "Tumakuru–Kadur",
    section: "Tumakuru–Kadur",
    contract: "SWR/TMK-KDR/CIVIL/05",
    source: "Quality Test",
    testName: "Gradation Test",
    materialName: "GSB",
    materialReceiptId: "MR-2026-00035",
    batchLotNumber: "GSB-28082026-01",
    severity: "Major",
    pendingWith: "—",
    status: "Closed",
    description:
      "The GSB gradation variance was reviewed after submission of the corrective test result.",
    documentName: "GSB_Gradation_Result.pdf"
  }),
  createRecord({
    id: "OBS-2026-00034",
    type: "Observation",
    dateRaised: "2026-08-28",
    project: "Doubling Hospet–Hubballi",
    section: "Hubballi Yard",
    contract: "SWR/HSPL-HB/CIVIL/02",
    source: "Quality Test",
    testName: "Aggregate Impact Test",
    materialName: "Aggregate",
    materialReceiptId: "MR-2026-00034",
    batchLotNumber: "AGG-27082026-01",
    severity: "Minor",
    pendingWith: "Contractor",
    status: "Open",
    description:
      "Supporting evidence is required for a minor variance in the aggregate impact test.",
    documentName: "Aggregate_Impact_Result.pdf"
  }),
  createRecord({
    id: "NCR-2026-00033",
    type: "NCR",
    dateRaised: "2026-08-27",
    project: "Ballari–Chikjajur",
    section: "Chikjajur Yard",
    contract: "SWR/BLR-CKJ/CIVIL/03",
    source: "Quality Test",
    testName: "Soundness Test",
    materialName: "Cement",
    materialReceiptId: "MR-2026-00033",
    batchLotNumber: "CEM-26082026-01",
    severity: "Moderate",
    pendingWith: "Engineer",
    status: "Action Submitted",
    description:
      "Cement soundness documentation has been resubmitted for engineer verification.",
    documentName: "Cement_Soundness_Result.pdf"
  }),
  createRecord({
    id: "OBS-2026-00032",
    type: "Observation",
    dateRaised: "2026-08-26",
    project: "Davanagere–Harihar",
    section: "Davanagere–Harihar",
    contract: "SWR/DVG-HR/CIVIL/03",
    source: "Quality Test",
    testName: "Sieve Analysis",
    materialName: "M-Sand",
    materialReceiptId: "MR-2026-00032",
    batchLotNumber: "MS-25082026-01",
    severity: "Moderate",
    pendingWith: "Contractor",
    status: "Overdue",
    description:
      "The observation on the submitted M-Sand grading evidence remains overdue for action.",
    documentName: "M_Sand_Grading_Result.pdf"
  })
];

export const getNcrObservationById = (id) =>
  NCR_OBSERVATIONS.find((record) => record.id === id);

export const formatDisplayDate = (isoDate) => {
  if (!isoDate) return "—";

  const [year, month, day] = isoDate.split("-");
  return `${day}-${month}-${year}`;
};
