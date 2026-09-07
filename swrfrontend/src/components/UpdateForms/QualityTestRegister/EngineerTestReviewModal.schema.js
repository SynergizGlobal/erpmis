import { z } from "zod";
import { format, isMatch, isValid, parse } from "date-fns";

const normalizedString = z.preprocess(
  (value) => value ?? "",
  z.string()
);

const requiredText = (label) =>
  normalizedString
    .refine((value) => value.trim().length > 0, {
      message: `${label} is required.`
    })
    .refine((value) => value.trim().length <= 250, {
      message: `${label} cannot exceed 250 characters.`
    });

const requiredDate = normalizedString
  .refine((value) => value.trim().length > 0, {
    message: "Review Date is required."
  })
  .refine((value) => {
    if (!isMatch(value, "yyyy-MM-dd")) {
      return false;
    }

    const parsedDate = parse(value, "yyyy-MM-dd", new Date());
    return isValid(parsedDate) && format(parsedDate, "yyyy-MM-dd") === value;
  }, {
    message: "Enter a valid Review Date."
  });

const decisionSchema = z.enum(["approve", "return", "ncr"], {
  message: "Engineer Decision is required."
});

const ncrTypeSchema = z.enum(["NCR", "Observation"], {
  message: "Type is required."
});

const ncrSeveritySchema = normalizedString.refine(
  (value) => value.trim().length > 0,
  { message: "Severity is required." }
);

export const INITIAL_REVIEW_FIELDS = [
  "reviewDate",
  "reviewedBy",
  "reviewComments",
  "decision"
];

export const RETURN_FIELDS = ["returnComments", "returnContractorAction"];

export const NCR_FIELDS = [
  "ncrType",
  "ncrSeverity",
  "ncrComments",
  "ncrContractorAction"
];

export const getEngineerTestReviewSchema = (phase) => {
  if (phase === "return") {
    return z.object({
      returnComments: requiredText("Review Comments"),
      returnContractorAction: requiredText("Action Required From Contractor")
    });
  }

  if (phase === "ncr") {
    return z.object({
      ncrType: ncrTypeSchema,
      ncrSeverity: ncrSeveritySchema,
      ncrComments: requiredText("Review Comments / Observation"),
      ncrContractorAction: requiredText("Action Required From Contractor")
    }).superRefine((values, context) => {
      const validSeverities = values.ncrType === "NCR"
        ? ["Critical", "Major", "Minor", "Moderate"]
        : ["Moderate", "Minor"];

      if (!validSeverities.includes(values.ncrSeverity)) {
        context.addIssue({
          code: "custom",
          path: ["ncrSeverity"],
          message: "Select a valid Severity for the chosen Type."
        });
      }
    });
  }

  return z.object({
    reviewDate: requiredDate,
    reviewedBy: requiredText("Reviewed By"),
    reviewComments: requiredText("Review Comments"),
    decision: decisionSchema
  });
};
