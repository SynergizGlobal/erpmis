import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BiListPlus } from "react-icons/bi";
import { MdOutlineDeleteSweep } from "react-icons/md";
import { RiAttachment2 } from "react-icons/ri";
import Select from "react-select";
import styles from "./AddNewContractDocMain.module.css";
import { useEffect, useState } from "react";
import { getApi, postMultipartApi } from "../../../../api/apiService";





const PROJECT_OPTIONS = [
  { value: "northeast", label: "North East" },
  { value: "east", label: "East" },
  { value: "southeast", label: "South East" },
];

const CONTRACT_OPTIONS = [
  { value: "wwecontract", label: "WWE Contract" },
  { value: "tumpacontract", label: "Tumpa Contract" },
  { value: "milescontract", label: "Miles Contract" },
];

const EMPTY_DOCUMENT = {
  contract_file_types: "",
  contractDocumentNames: "",
  contractDocumentFiles: null,
};

const contractDocumentSchema = z.object({
  project: z
    .string()
    .trim()
    .min(1, { message: "Project is required" }),

  contract: z
    .string()
    .trim()
    .min(1, { message: "Contract is required" }),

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

        contractDocumentFiles: z
          .any()
          .refine(
            (files) => Boolean(files?.length && files[0]),
            { message: "Document file is required" }
          ),
      })
    )
    .min(1, {
      message: "At least one document must be uploaded",
    }),
});

const noop = () => { };

const FormSelect = ({
  control,
  error,
  name,
  options,
  placeholder,
  showErrorMessage = true,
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
          value={
            options.find((option) => option.value === field.value) || null
          }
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
            {...register(
              `documentsTable.${index}.contractDocumentFiles`
            )}
            className={styles.fileUploadInput}
            aria-invalid={Boolean(rowErrors?.contractDocumentFiles)}

          />
          {selectedFileName && (
            <p className={styles.selectedFile}>
              Selected: {selectedFileName}
            </p>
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

const AddNewContractDocMain = ({ createdBy, onSubmit = noop }) => {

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
        new Blob(
          [JSON.stringify(payload)],
          { type: "application/json" }
        )
      );

      // Call Spring Boot API
      const response = await postMultipartApi(
        "/api/boq-contract-documents/upload",
        multipartData
      );

      console.log("Upload response:", response);

      alert("Documents uploaded successfully!");

      // Reset form after successful upload
      reset({
        project: "",
        contract: "",
        documentsTable: [],
      });

      // Optional parent callback
      onSubmit(response);

    } catch (error) {

      console.error("Document upload error:", error);

      const errorMessage =
        error.response?.data ||
        error.message ||
        "Something went wrong while uploading documents";

      alert(
        typeof errorMessage === "string"
          ? errorMessage
          : "Document upload failed"
      );
    }
  };

  // Declare state here
  const [fileTypeOptions, setFileTypeOptions] = useState([]);

  // API call here
  useEffect(() => {
    const fetchDocumentTypes = async () => {
      try {
        const data = await getApi("/api/boq/document-types");

        setFileTypeOptions(
          data.map((item) => ({
            label: item.typeName,
            value: String(item.id),
          }))
        );

      } catch (error) {
        console.error("Error fetching document types:", error);
      }
    };

    fetchDocumentTypes();
  }, []);
  const {
    control,
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    reset,
  } = useForm({
    resolver: zodResolver(contractDocumentSchema),
    defaultValues: {
      project: "",
      contract: "",
      documentsTable: [],
    },
  });

  const {
    fields: documentsTableFields,
    append: appendDocument,
    remove: removeDocument,
  } = useFieldArray({
    control,
    name: "documentsTable"
  });

  const addDocument = () => appendDocument({ ...EMPTY_DOCUMENT });

  const hasDocumentFieldErrors =
    Array.isArray(errors.documentsTable) &&
    errors.documentsTable.some(Boolean);

  const documentsTableErrorMessage =
    errors.documentsTable?.root?.message ||
    errors.documentsTable?.message ||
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
                    options={PROJECT_OPTIONS}
                    placeholder="Select Project"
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
                    options={CONTRACT_OPTIONS}
                    placeholder="Select Contract"

                  />
                </div>
              </div>
            </section>

            <section className={styles.formSection}>
              <h6 className="d-flex justify-content-center mt-1 mb-2">
                Contract Documents
              </h6>

              <div className="table-responsive dataTable">
                <table className={`table table-bordered align-middle ${styles.documentsTable}`}>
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
                Save Contract Documents
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default AddNewContractDocMain;
