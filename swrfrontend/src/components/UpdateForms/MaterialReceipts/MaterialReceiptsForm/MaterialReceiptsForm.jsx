import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FaUpload, FaTrash } from "react-icons/fa";
import styles from "./MaterialReceiptsForm.module.css";

export default function MaterialReceiptsForm() {

  const { id } = useParams();
  const isEditMode = !!id;

  const navigate = useNavigate();

  /* =====================================================
     FORM DATA
  ===================================================== */

  const [formData, setFormData] = useState({
    project: isEditMode
      ? "Doubling Hospet–Hubballi"
      : "",
    section: isEditMode
      ? "Hospet – Hubballi"
      : "",
    contract: isEditMode
      ? "SWR/HPL/HL/CI/01"
      : "",
    workPackage: isEditMode
      ? "Earthwork"
      : "",
    material: isEditMode
      ? "Borrow Soil"
      : "",
    supplier: isEditMode
      ? "ABC Suppliers"
      : "",
    batchLotNo: isEditMode
      ? "BOS-08082026-01"
      : "",
    invoiceNo: isEditMode
      ? "INV-784512"
      : "",
    vehicleChallanNo: isEditMode
      ? "KA-34-M-1234"
      : "",
    dateOfDelivery: isEditMode
      ? "2026-08-08"
      : "",
    quantityReceived: isEditMode
      ? "650.000"
      : "",
    unit: isEditMode
      ? "Cum"
      : "",
    remarks: ""
  });

  /* =====================================================
     DOCUMENTS
  ===================================================== */

  const [documents, setDocuments] = useState([
    {
      id: 1,
      name: "Invoice / Tax Invoice *",
      description: "Supplier invoice for this material",
      file: null
    },
    {
      id: 2,
      name: "Delivery Challan *",
      description: "Material delivery challan / LR",
      file: null
    },
    {
      id: 3,
      name: "Manufacturer Test Certificate (MTC) *",
      description: "Manufacturer test certificate (if applicable)",
      file: null
    },
    {
      id: 4,
      name: "Material Photograph *",
      description: "Clear photograph of material at site",
      file: null
    },
    {
      id: 5,
      name: "Source Approval",
      description: "Source approval / quarry license (if applicable)",
      file: null
    },
    {
      id: 6,
      name: "Weigh Bridge Slip",
      description: "Weight slip (if applicable)",
      file: null
    },
    {
      id: 7,
      name: "Source Approval / Quarry License",
      description: "Optional",
      file: null
    },
    {
      id: 8,
      name: "Other Documents",
      description: "Optional",
      file: null
    }
  ]);

  /* =====================================================
     ENGINEER REVIEW
  ===================================================== */

  const [reviewData, setReviewData] = useState({
    verifiedQuantity: isEditMode ? "650.000" : "",
    unit: isEditMode ? "Cum" : "",
    acceptedRejected: "",
    remarks: "",
    reviewedBy: "",
    reviewDate: ""
  });

  /* =====================================================
     FORM CHANGE
  ===================================================== */

  const handleChange = (e) => {

    const {
      name,
      value
    } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  /* =====================================================
     REVIEW CHANGE
  ===================================================== */

  const handleReviewChange = (e) => {

    const {
      name,
      value
    } = e.target;

    setReviewData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  /* =====================================================
     DOCUMENT UPLOAD
  ===================================================== */

  const handleUpload = (id, e) => {

    const file = e.target.files?.[0];

    if (!file) {
      return;
    }

    setDocuments((prev) =>
      prev.map((doc) =>
        doc.id === id
          ? {
              ...doc,
              file: file
            }
          : doc
      )
    );
  };

  /* =====================================================
     DELETE DOCUMENT
  ===================================================== */

  const handleDeleteDocument = (id) => {

    setDocuments((prev) =>
      prev.map((doc) =>
        doc.id === id
          ? {
              ...doc,
              file: null
            }
          : doc
      )
    );
  };

  /* =====================================================
     SUBMIT
  ===================================================== */

  const handleSubmit = (e) => {

    e.preventDefault();

    console.log("Material Receipt Data:", formData);
    console.log("Documents:", documents);

    if (isEditMode) {
      console.log(
        "Engineer Review:",
        reviewData
      );

      alert("Material Receipt updated successfully.");
    } else {
      alert("Material Receipt submitted successfully.");
    }

    navigate(-1);
  };

  /* =====================================================
     SAVE DRAFT
  ===================================================== */

  const handleSaveDraft = () => {

    console.log("Draft Data:", formData);
    console.log("Draft Documents:", documents);

    alert(
      isEditMode
        ? "Material Receipt draft updated."
        : "Material Receipt saved as draft."
    );
  };

  /* =====================================================
     CANCEL
  ===================================================== */

  const handleCancel = () => {
    navigate(-1);
  };

  return (

    <div
      className={`${styles.container} container-padding`}
    >

      <div className="card">

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="formHeading">

          <h2 className="center-align ps-relative">

            {isEditMode
              ? "Material Receipt"
              : "Material Receipt Form"}

          </h2>

        </div>


        <div className={`innerPage ${styles.materialReceiptFormInner}`}>

          <form onSubmit={handleSubmit}>

            {/* =================================================
                MATERIAL RECEIPT DETAILS
            ================================================= */}

            <h6 className="d-flex align-items-center mt-1 mb-2">

              <span className={styles.sectionNumber}>
                1
              </span>

              <span className="ms-1">
                Material Receipt Details
              </span>

            </h6>


            <div className="form-row">

              {/* PROJECT */}

              <div className="form-field">

                <label>
                  Project <span className="red">*</span>
                </label>

                <select
                  name="project"
                  value={formData.project}
                  onChange={handleChange}
                  className="form-control"
                  disabled={isEditMode}
                >

                  <option value="">
                    Select Project
                  </option>

                  <option>
                    Doubling Hospet–Hubballi
                  </option>

                  <option>
                    Ballari–Chikjajur
                  </option>

                  <option>
                    Devangere–Harhar
                  </option>

                  <option>
                    Chindwara–Hosadurga
                  </option>

                  <option>
                    Tumakuru–Kadur
                  </option>

                </select>

              </div>


              {/* SECTION */}

              <div className="form-field">

                <label>
                  Section <span className="red">*</span>
                </label>

                <select
                  name="section"
                  value={formData.section}
                  onChange={handleChange}
                  className="form-control"
                >

                  <option value="">
                    Select Section
                  </option>

                  <option>
                    Hospet – Hubballi
                  </option>

                  <option>
                    Ballari – Chikjajur
                  </option>

                  <option>
                    Dvg – Harhar
                  </option>

                  <option>
                    Chd – Hosadurga
                  </option>

                  <option>
                    Trnk – Kadur
                  </option>

                </select>

              </div>


              {/* CONTRACT */}

              <div className="form-field">

                <label>
                  Contract <span className="red">*</span>
                </label>

                <select
                  name="contract"
                  value={formData.contract}
                  onChange={handleChange}
                  className="form-control"
                >

                  <option value="">
                    Select Contract
                  </option>

                  <option>
                    SWR/HPL/HL/CI/01
                  </option>

                  <option>
                    SWR/HPL/HL/CI/02
                  </option>

                  <option>
                    SWR/BLR/CKJ/01
                  </option>

                  <option>
                    SWR/DVG/HRG/01
                  </option>

                </select>

              </div>


              {/* WORK PACKAGE */}

              <div className="form-field">

                <label>
                  Work Package
                </label>

                <select
                  name="workPackage"
                  value={formData.workPackage}
                  onChange={handleChange}
                  className="form-control"
                >

                  <option value="">
                    Select Work Package
                  </option>

                  <option>
                    Earthwork
                  </option>

                  <option>
                    Bridge Works
                  </option>

                  <option>
                    Track Works
                  </option>

                  <option>
                    Structures
                  </option>

                </select>

              </div>


              {/* MATERIAL */}

              <div className="form-field">

                <label>
                  Material <span className="red">*</span>
                </label>

                <select
                  name="material"
                  value={formData.material}
                  onChange={handleChange}
                  className="form-control"
                >

                  <option value="">
                    Select Material
                  </option>

                  <option>Borrow Soil</option>
                  <option>M-Sand</option>
                  <option>Cement</option>
                  <option>Steel</option>
                  <option>ACC</option>
                  <option>Sand</option>
                  <option>Bitumen</option>
                  <option>GSB</option>
                  <option>Concrete</option>
                  <option>Fly Ash</option>

                </select>

              </div>


              {/* SUPPLIER */}

              <div className="form-field">

                <label>
                  Source / Supplier
                </label>

                <input
                  type="text"
                  name="supplier"
                  value={formData.supplier}
                  onChange={handleChange}
                  className="form-control"
                  placeholder="Enter Source / Supplier"
                />

              </div>


              {/* BATCH */}

              <div className="form-field">

                <label>
                  Batch / Lot No.
                  <span className="red">*</span>
                </label>

                <input
                  type="text"
                  name="batchLotNo"
                  value={formData.batchLotNo}
                  onChange={handleChange}
                  className="form-control"
                  placeholder="Enter Batch / Lot No."
                />

              </div>


              {/* INVOICE */}

              <div className="form-field">

                <label>
                  Invoice No. <span className="red">*</span>
                </label>

                <input
                  type="text"
                  name="invoiceNo"
                  value={formData.invoiceNo}
                  onChange={handleChange}
                  className="form-control"
                  placeholder="Enter Invoice No."
                />

              </div>


              {/* VEHICLE */}

              <div className="form-field">

                <label>
                  Vehicle / Challan No.
                  <span className="red">*</span>
                </label>

                <input
                  type="text"
                  name="vehicleChallanNo"
                  value={formData.vehicleChallanNo}
                  onChange={handleChange}
                  className="form-control"
                  placeholder="Enter Vehicle / Challan No."
                />

              </div>


              {/* DATE */}

              <div className="form-field">

                <label>
                  Date of Delivery
                  <span className="red">*</span>
                </label>

                <input
                  type="date"
                  name="dateOfDelivery"
                  value={formData.dateOfDelivery}
                  onChange={handleChange}
                  className="form-control"
                />

              </div>


              {/* QUANTITY */}

              <div className="form-field">

                <label>
                  Quantity Received
                  <span className="red">*</span>
                </label>

                <div className={styles.quantityRow}>

                  <input
                    type="number"
                    step="0.001"
                    name="quantityReceived"
                    value={formData.quantityReceived}
                    onChange={handleChange}
                    className="form-control"
                    placeholder="Enter Quantity"
                  />

                  <select
                    name="unit"
                    value={formData.unit}
                    onChange={handleChange}
                    className="form-control"
                  >

                    <option value="">
                      Select Unit
                    </option>

                    <option>Cum</option>
                    <option>MT</option>
                    <option>Bag</option>
                    <option>Nos</option>
                    <option>Kg</option>

                  </select>

                </div>

              </div>


              {/* REMARKS */}

              <div className="form-field">

                <label>
                  Remarks
                </label>

                <textarea
                  name="remarks"
                  value={formData.remarks}
                  onChange={handleChange}
                  className="form-control"
                  placeholder="Enter Remarks (Optional)"
                  rows="2"
                />

              </div>

            </div>


            {/* =================================================
    DOCUMENT CHECKLIST
================================================= */}

<h6 className="d-flex align-items-center mt-2 mb-1">

  <span className={styles.sectionNumber}>
    2
  </span>

  <span className="ms-1">
    Documents Checklist
  </span>

</h6>

<small className={styles.sectionHint}>
  Upload all required documents for this material receipt.
</small>


{/* =================================================
    ADD MODE - TABLE
================================================= */}

{!isEditMode && (

  <div className="row mt-1 mb-2">

    <div className="table-responsive dataTable">

      <table className="table table-bordered align-middle">

        <thead className="table-light">

          <tr>

            <th>
              Document Name
            </th>

            <th>
              Description
            </th>

            <th>
              Upload
            </th>

          </tr>

        </thead>

        <tbody>

          {documents.map((doc) => (

            <tr key={doc.id}>

              <td>

                <span className={styles.documentIcon}>
                  📄
                </span>

                {doc.name}

              </td>

              <td>

                {doc.file
                  ? doc.file.name
                  : doc.description}

              </td>

              <td className="text-center">

                {doc.file ? (

                  <button
                    type="button"
                    className="btn btn-outline-danger"
                    onClick={() =>
                      handleDeleteDocument(doc.id)
                    }
                  >
                    <FaTrash size={11} />
                  </button>

                ) : (

                  <label className={styles.uploadBtn}>

                    <FaUpload size={10} />

                    <span>
                      Upload
                    </span>

                    <input
                      type="file"
                      hidden
                      onChange={(e) =>
                        handleUpload(
                          doc.id,
                          e
                        )
                      }
                    />

                  </label>

                )}

              </td>

            </tr>

          ))}

        </tbody>

      </table>

    </div>

  </div>

)}


  {/* =================================================
      EDIT MODE - DOCUMENT CARDS
  ================================================= */}

  {isEditMode && (

    <div className={styles.editDocumentsGrid}>

      {documents.map((doc) => (

        <div
          key={doc.id}
          className={styles.documentCard}
        >

          {/* DOCUMENT HEADER */}

          <div className={styles.documentCardHeader}>

            <div className={styles.documentCardTitle}>

              <span className={styles.documentIcon}>
                📄
              </span>

              <span>
                {doc.name}
              </span>

            </div>

            <span
              className={
                doc.name.includes("*")
                  ? styles.requiredBadge
                  : styles.optionalBadge
              }
            >
              {doc.name.includes("*")
                ? "Required"
                : "Optional"}
            </span>

          </div>


          {/* DOCUMENT DESCRIPTION */}

          <div className={styles.documentCardDescription}>

            {doc.description}

          </div>


          {/* UPLOADED FILE */}

          {doc.file ? (

            <div className={styles.uploadedFile}>

              <div className={styles.uploadedFileInfo}>

                <span className={styles.fileSuccess}>
                  ✓
                </span>

                <span className={styles.fileName}>
                  {doc.file.name}
                </span>

              </div>

              <button
                type="button"
                className={styles.deleteDocumentBtn}
                onClick={() =>
                  handleDeleteDocument(doc.id)
                }
                title="Delete document"
              >
                <FaTrash size={11} />
              </button>

            </div>

          ) : (

            <div className={styles.documentUploadArea}>

              <label className={styles.editUploadBtn}>

                <FaUpload size={11} />

                <span>
                  Upload
                </span>

                <input
                  type="file"
                  hidden
                  onChange={(e) =>
                    handleUpload(
                      doc.id,
                      e
                    )
                  }
                />

              </label>

            </div>

          )}

        </div>

      ))}

    </div>

  )}


            {/* =================================================
                ENGINEER REVIEW - EDIT ONLY
            ================================================= */}

            {isEditMode && (

              <>

                <h6 className="d-flex align-items-center mt-2 mb-1">

                  <span className={styles.sectionNumber}>
                    3
                  </span>

                  <span className="ms-1">
                    Engineer Review
                  </span>

                  <span className={styles.pendingBadge}>
                    Pending
                  </span>

                </h6>


                <div className="form-row">

                  {/* VERIFIED QUANTITY */}

                  <div className="form-field">

                    <label>
                      Verified Quantity
                      <span className="red">*</span>
                    </label>

                    <div className={styles.quantityRow}>

                      <input
                        type="number"
                        step="0.001"
                        name="verifiedQuantity"
                        value={
                          reviewData.verifiedQuantity
                        }
                        onChange={
                          handleReviewChange
                        }
                        className="form-control"
                      />

                      <select
                        name="unit"
                        value={
                          reviewData.unit
                        }
                        onChange={
                          handleReviewChange
                        }
                        className="form-control"
                      >

                        <option value="">
                          Select
                        </option>

                        <option>Cum</option>
                        <option>MT</option>
                        <option>Bag</option>

                      </select>

                    </div>

                  </div>


                  {/* ACCEPTED / REJECTED */}

                  <div className="form-field">

                    <label>
                      Accepted / Rejected
                      <span className="red">*</span>
                    </label>

                    <select
                      name="acceptedRejected"
                      value={
                        reviewData.acceptedRejected
                      }
                      onChange={
                        handleReviewChange
                      }
                      className="form-control"
                    >

                      <option value="">
                        Select
                      </option>

                      <option value="Accepted">
                        Accepted
                      </option>

                      <option value="Rejected">
                        Rejected
                      </option>

                    </select>

                  </div>


                  {/* REMARKS */}

                  <div className="form-field">

                    <label>
                      Remarks
                    </label>

                    <textarea
                      name="remarks"
                      value={
                        reviewData.remarks
                      }
                      onChange={
                        handleReviewChange
                      }
                      className="form-control"
                      placeholder="Enter remarks (optional)"
                      rows="3"
                    />

                  </div>


                  {/* REVIEWED BY */}

                  <div className="form-field">

                    <label>
                      Reviewed By
                      <span className="red">*</span>
                    </label>

                    <select
                      name="reviewedBy"
                      value={
                        reviewData.reviewedBy
                      }
                      onChange={
                        handleReviewChange
                      }
                      className="form-control"
                    >

                      <option value="">
                        Select Engineer
                      </option>

                      <option>
                        Engineer 1
                      </option>

                      <option>
                        Engineer 2
                      </option>

                    </select>

                  </div>


                  {/* REVIEW DATE */}

                  <div className="form-field">

                    <label>
                      Review Date
                      <span className="red">*</span>
                    </label>

                    <input
                      type="date"
                      name="reviewDate"
                      value={
                        reviewData.reviewDate
                      }
                      onChange={
                        handleReviewChange
                      }
                      className="form-control"
                    />

                  </div>

                </div>

              </>

            )}


            {/* =================================================
                BUTTONS
            ================================================= */}

            <div className="form-post-buttons">

              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSaveDraft}
              >
                SAVE AS DRAFT
              </button>


              {isEditMode ? (

                <>
                  <button
                    type="submit"
                    className="btn btn-primary"
                  >
                    ✓ Accept
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => {

                      setReviewData((prev) => ({
                        ...prev,
                        acceptedRejected:
                          "Rejected"
                      }));

                      alert(
                        "Material Receipt marked as rejected."
                      );

                    }}
                  >
                    ✕ Reject
                  </button>
                </>

              ) : (

                <button
                  type="submit"
                  className="btn btn-primary"
                >
                  SUBMIT
                </button>

              )}


              <button
                type="button"
                className="btn btn-white"
                onClick={handleCancel}
              >
                CANCEL
              </button>

            </div>

          </form>

        </div>

      </div>

    </div>
  );
}