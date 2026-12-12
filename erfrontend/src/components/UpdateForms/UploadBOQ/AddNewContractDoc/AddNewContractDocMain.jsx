import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BiListPlus } from "react-icons/bi";
import { MdOutlineDeleteSweep } from "react-icons/md";
import { RiAttachment2 } from "react-icons/ri";
import Select from "react-select";
import styles from "./AddNewContractDocMain.module.css";
import { useEffect, useState } from "react";
import { getApi, postMultipartApi } from "../../../../api/apiService";
import api from "../../../../api/axiosInstance";
import { API_BASE_URL } from "../../../../config";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// ─────────────────────────────────────────────────────────────
// Config
// ─────────────────────────────────────────────────────────────

// TODO: set to the @RequestMapping of your Quality Inspection controller
const QI_BASE = `${API_BASE_URL}/material-receipt`;

// ProjectDropdownDTO: { projectIdFk, projectName }
const mapProject = (p) => ({
  value: String(p.projectIdFk),
  label: p.projectName,
});

// ContractDTO: { id, name }
const mapContract = (c) => ({
  value: String(c.id),
  label: c.name,
});

// Handles both a raw list and ApiResponseDTO { success, data, message }
const unwrap = (res) => (Array.isArray(res) ? res : res?.data ?? []);

const EMPTY_DOCUMENT = {
  contract_file_types: "",
  contractDocumentNames: "",
  contractDocumentFiles: null,
};

// ─────────────────────────────────────────────────────────────
// Validation schema
// ─────────────────────────────────────────────────────────────
const MAX_DOCUMENT_SIZE_BYTES = 20 * 1024 * 1024;

const ACCEPTED_PDF_MIME_TYPES = new Set([
  "application/pdf",
  "",
  "application/octet-stream",
]);

const isPdfExtension = (fileName = "") =>
  fileName.toLowerCase().endsWith(".pdf");

const documentFileListSchema = z.any().superRefine((files, context) => {
  const file = files?.[0];

  if (!file) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Document file is required",
    });
    return;
  }

  if (file.size === 0) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "The selected PDF file is empty",
    });
    return;
  }

  const hasPdfExtension = isPdfExtension(file.name);
  const hasAllowedMimeType = ACCEPTED_PDF_MIME_TYPES.has(file.type);

  if (!hasPdfExtension || !hasAllowedMimeType) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Only PDF files are allowed",
    });
    return;
  }

  if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "File size must not exceed 20 MB",
    });
  }
});

const contractDocumentSchema = z.object({
  project: z.string().trim().min(1, { message: "Project is required" }),

  contract: z.string().trim().min(1, { message: "Contract is required" }),

  documentsTable: z
    .array(
      z.object({
        contract_file_types: z
          .string()
          .trim()
          .min(1, { message: "File type is required" }),

        contractDocumentNames: z
          .string()
          .trim()
          .min(1, { message: "Document name is required" }),
        contractDocumentFiles: documentFileListSchema,
      })
    )
    .min(1, { message: "At least one document must be uploaded" }),
});

const noop = () => { };

// ─────────────────────────────────────────────────────────────
// Reusable react-select bound to RHF
// ─────────────────────────────────────────────────────────────

const FormSelect = ({
  control,
  error,
  name,
  options,
  placeholder,
  showErrorMessage = true,
  isDisabled = false,
  isLoading = false,
}) => (
  <>
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <Select
          inputId={name}
          name={field.name}
          ref={field.ref}
          options={options}
          className={error ? styles.invalidSelect : undefined}
          classNamePrefix="react-select"
          placeholder={placeholder}
          isSearchable
          isClearable
          isDisabled={isDisabled}
          isLoading={isLoading}
          value={options.find((option) => option.value === field.value) || null}
          onBlur={field.onBlur}
          onChange={(option) => field.onChange(option?.value || "")}
          aria-invalid={Boolean(error)}
        />
      )}
    />

    {showErrorMessage && error?.message && (
      <p className="red" role="alert">
        {error.message}
      </p>
    )}
  </>
);

// ─────────────────────────────────────────────────────────────
// One document row
// ─────────────────────────────────────────────────────────────

const DocumentRow = ({
  control,
  errors,
  fileTypeOptions,
  index,
  register,
  remove,
}) => {
  const selectedFiles = useWatch({
    control,
    name: `documentsTable.${index}.contractDocumentFiles`,
  });
  const rowErrors = errors.documentsTable?.[index];
  const selectedFileName = selectedFiles?.[0]?.name;

  return (
    <tr>
      <td>
        <FormSelect
          control={control}
          error={rowErrors?.contract_file_types}
          name={`documentsTable.${index}.contract_file_types`}
          options={fileTypeOptions}
          placeholder="Select File Type"
          showErrorMessage={false}
        />
      </td>
      <td>
        <input
          type="text"
          {...register(`documentsTable.${index}.contractDocumentNames`)}
          className={rowErrors?.contractDocumentNames ? styles.invalidInput : ""}
          placeholder="Enter File Name"
          aria-invalid={Boolean(rowErrors?.contractDocumentNames)}
        />
      </td>
      <td>
        <div className={styles.fileUploadWrapper}>
          <label
            htmlFor={`contract-document-file-${index}`}
            className={styles.fileUploadLabel}
          >
            <RiAttachment2 size={20} />
            Upload File
          </label>

          <input
            id={`contract-document-file-${index}`}
            type="file"
            accept=".pdf,application/pdf"
            {...register(`documentsTable.${index}.contractDocumentFiles`)}
            className={styles.fileUploadInput}
            aria-invalid={Boolean(rowErrors?.contractDocumentFiles)}
          />
          {selectedFileName && (
            <p className={styles.selectedFile}>Selected: {selectedFileName}</p>
          )}
        </div>
      </td>
      <td>
        <button
          type="button"
          className="btn btn-outline-danger"
          onClick={() => remove(index)}
          aria-label={`Remove document ${index + 1}`}
        >
          <MdOutlineDeleteSweep size={26} />
        </button>
      </td>
    </tr>
  );
};

// ─────────────────────────────────────────────────────────────
// Main form
// ─────────────────────────────────────────────────────────────

const AddNewContractDocMain = ({ createdBy, onSubmit = noop }) => {
  // ── Dropdown state ──
  const [projectOptions, setProjectOptions] = useState([]);
  const [contractOptions, setContractOptions] = useState([]);
  const [fileTypeOptions, setFileTypeOptions] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [contractsLoading, setContractsLoading] = useState(false);

  const navigate = useNavigate();

  // ── Form ──
  const {
    control,
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    reset,
    setValue,
  } = useForm({
    resolver: zodResolver(contractDocumentSchema),
    defaultValues: {
      project: "",
      contract: "",
      documentsTable: [{
        contract_file_types: "",
        contractDocumentNames: "",
        contractDocumentFiles: null,
      }],
    },
  });

  const {
    fields: documentsTableFields,
    append: appendDocument,
    remove: removeDocument,
  } = useFieldArray({
    control,
    name: "documentsTable",
  });

  const selectedProject = useWatch({ control, name: "project" });

  // ── Load projects + document types once ──
  useEffect(() => {
    const fetchProjects = async () => {
      setProjectsLoading(true);
      try {
        const res = await api.get(`${QI_BASE}/dropdown-projects`, {
          withCredentials: true,
        });
        setProjectOptions(unwrap(res.data).map(mapProject));
      } catch (error) {
        console.error("Error fetching projects:", error);
      } finally {
        setProjectsLoading(false);
      }
    };

    const fetchDocumentTypes = async () => {
      try {
        const res = await getApi("/api/boq/document-types");
        setFileTypeOptions(
          unwrap(res).map((item) => ({
            label: item.typeName,
            value: String(item.id),
          }))
        );
      } catch (error) {
        console.error("Error fetching document types:", error);
      }
    };

    fetchProjects();
    fetchDocumentTypes();
  }, []);

  // ── Load contracts whenever project changes ──
  useEffect(() => {
    setValue("contract", "");
    setContractOptions([]);

    if (!selectedProject) return;

    let cancelled = false;

    const fetchContracts = async () => {
      setContractsLoading(true);
      try {
        const res = await api.get(`${QI_BASE}/dropdown-contracts`, {
          params: { projectIdFk: selectedProject },
          withCredentials: true,
        });
        if (!cancelled) {
          setContractOptions(unwrap(res.data).map(mapContract));
        }
      } catch (error) {
        if (!cancelled) console.error("Error fetching contracts:", error);
      } finally {
        if (!cancelled) setContractsLoading(false);
      }
    };

    fetchContracts();

    // Ignore late responses if the project changes again
    return () => {
      cancelled = true;
    };
  }, [selectedProject, setValue]);

  // ── Submit ──
  const uploadDocuments = async (formData) => {
    try {
      const payload = {
        projectId: formData.project,
        contractId: formData.contract,
        createdBy: createdBy,
        documents: [],
      };

      const multipartData = new FormData();

      // Prepare document metadata and attach files
      formData.documentsTable.forEach((document, index) => {
        const file = document.contractDocumentFiles?.[0];
        const filePartName = `file${index}`;

        payload.documents.push({
          documentTypeId: Number(document.contract_file_types),
          fileName: document.contractDocumentNames.trim(),
          filePartName: filePartName,
        });

        multipartData.append(filePartName, file);
      });

      // Append JSON metadata
      multipartData.append(
        "metadata",
        new Blob([JSON.stringify(payload)], { type: "application/json" })
      );

      const response = await postMultipartApi(
        "/api/boq-contract-documents/upload",
        multipartData
      );

      console.log("Upload response:", response);
      toast.success("Documents uploaded successfully!");

      // Contracts are cleared automatically by the project effect
      reset({
        project: "",
        contract: "",
        documentsTable: [],
      });

      onSubmit(response);
      setTimeout(() => navigate("/updateforms/upload-boq"), 3000);
    } catch (error) {
      console.error("Document upload error:", error);

      const errorMessage =
        error.response?.data?.message ||
        error.response?.data ||
        error.message ||
        "Something went wrong while uploading documents";
      toast.error(
        typeof errorMessage === "string" ? errorMessage : "Document upload failed"
      );
    }
  };

  const addDocument = () => appendDocument({ ...EMPTY_DOCUMENT });

  const firstAttachmentError =
    Array.isArray(errors.documentsTable)
      ? errors.documentsTable
        .map((rowError) => {
          const message = rowError?.contractDocumentFiles?.message;
          return message ? `${message}.` : "";
        })
        .find(Boolean) || ""
      : "";

  const hasDocumentFieldErrors =
    Array.isArray(errors.documentsTable) && errors.documentsTable.some(Boolean);

  const documentsTableErrorMessage =
    errors.documentsTable?.root?.message ||
    errors.documentsTable?.message ||
    firstAttachmentError ||
    (hasDocumentFieldErrors
      ? "Please complete all required document fields."
      : "");

  return (
    <div className={`contractForm ${styles.container}`}>
      <form onSubmit={handleSubmit(uploadDocuments)} noValidate>
        <div className="card">
          <div className="formHeading">
            <h2 className="center-align ps-relative">
              Add New Contract Document
            </h2>
          </div>

          <div className="innerPage">
            <section className={styles.formSection}>
              <h6 className="d-flex justify-content-center mt-1 mb-2">
                Contract Details
              </h6>

              <div className="form-row flex-2">
                <div className="form-field">
                  <label htmlFor="project">
                    Project <span className="red">*</span>
                  </label>
                  <FormSelect
                    control={control}
                    error={errors.project}
                    name="project"
                    options={projectOptions}
                    placeholder="Select Project"
                    isLoading={projectsLoading}
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="contract">
                    Contract <span className="red">*</span>
                  </label>
                  <FormSelect
                    control={control}
                    error={errors.contract}
                    name="contract"
                    options={contractOptions}
                    placeholder={
                      selectedProject ? "Select Contract" : "Select a project first"
                    }
                    isDisabled={!selectedProject}
                    isLoading={contractsLoading}
                  />
                </div>
              </div>
            </section>

            <section className={styles.formSection}>
              <h6 className="d-flex justify-content-center mt-1 mb-2">
                Contract Documents
              </h6>

              <div className="table-responsive dataTable">
                <table
                  className={`table table-bordered align-middle ${styles.documentsTable}`}
                >
                  <thead>
                    <tr>
                      <th style={{ width: "25%" }}>File Type</th>
                      <th style={{ width: "25%" }}>Name</th>
                      <th style={{ width: "40%" }}>Attachment</th>
                      <th style={{ width: "10%" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documentsTableFields.length > 0 ? (
                      documentsTableFields.map((item, index) => (
                        <DocumentRow
                          key={item.id}
                          control={control}
                          errors={errors}
                          fileTypeOptions={fileTypeOptions}
                          index={index}
                          register={register}
                          remove={removeDocument}
                        />
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className={styles.emptyState}>
                          No documents added yet. Use the add button below to
                          create a document row.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {documentsTableErrorMessage && (
                <p
                  id="documents-table-error"
                  className={styles.tableValidationError}
                  role="alert"
                >
                  {documentsTableErrorMessage}
                </p>
              )}

              <div className="d-flex align-center justify-content-center mt-1">
                <button
                  type="button"
                  className="btn-2 btn-green"
                  onClick={addDocument}
                  aria-label="Add contract document"
                  title="Add contract document"
                >
                  <BiListPlus size={24} />
                </button>
              </div>
            </section>

            <div className="form-action-btns">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Saving..." : "Save Contract Documents"}
              </button>
            </div>
          </div>
        </div>
      </form>
      <ToastContainer
        position="top-right"
        autoClose={4000}
        newestOnTop
        closeOnClick
        pauseOnHover
      />
    </div>
  );
};

export default AddNewContractDocMain;