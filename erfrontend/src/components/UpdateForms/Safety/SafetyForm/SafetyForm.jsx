import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Select from "react-select";
import styles from './SafetyForm.module.css';

import { API_BASE_URL } from "../../../../config";

import { MdOutlineDeleteSweep } from 'react-icons/md';
import { BiListPlus } from 'react-icons/bi';
import { RiAttachment2 } from 'react-icons/ri';


export default function SafetyForm() {

  const navigate = useNavigate();

  const location = useLocation();

  const editData = location.state;

  const isEdit = !!editData;

  const [shortDescription, setShortDescription] = useState("");

  const [fullDescription, setFullDescription] = useState("");

  const [shortTermMeasure, setShortTermMeasure] = useState("");

  const [longTermMeasure, setLongTermMeasure] = useState("");

  const MAX_SHORT_CHARACTERS = 100;

  const MAX_CHARACTERS = 1000;

  const [submitted, setSubmitted] = useState(false);

  const [isSafetyIncident, setIsSafetyIncident] = useState("No");

  const [committeeRequired, setCommitteeRequired] = useState(false);

  const [formData, setFormData] = useState({

    project: "",
    work: "",
    contract: "",
    category: "",
    rootCause: "",
    incidentDate: "",
    location: "",
    committeeMembers: "",
    responsiblePerson: "",
    nominatedAuthority: "",
    status: "",

  });

  const hasError = (value) => {
    return submitted && !value;
  };


  return (
    <div className={`${styles.container} container-padding`}>

      <div className="card">

        {/* Header */}
        <div className="formHeading">
          <h2 className="center-align ps-relative">
            {isEdit
            ? `Update Safety Incident (${editData?.id || ""})`
            : "Add Safety Incident"}
          </h2>
        </div>

        <div className="innerPage">

          {/* FILTER SECTION */}

          <div className="form-row">

            <div className="form-field">
              <label>Project <span class="red">*</span></label>
              <Select
                options={[]}
                placeholder="Select Project"
                classNamePrefix="react-select"
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    project: e?.value || "",
                  })
                }
              />

              {hasError(formData.project) && (
                <span className={styles.errorText}>
                  Project is required
                </span>
              )}
            </div>

            <div className="form-field">
              <label>Work <span class="red">*</span></label>
              <Select
                options={[]}
                placeholder="Select Work"
                classNamePrefix="react-select"
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    work: e?.value || "",
                  })
                }
              />
              {hasError(formData.work) && (
                <span className={styles.errorText}>
                  Work is required
                </span>
              )}
            </div>

            <div className="form-field">
              <label>Contract <span class="red">*</span></label>
              <Select
                options={[]}
                placeholder="Select Contract"
                classNamePrefix="react-select"
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    contract: e?.value || "",
                  })
                }
              />
              {hasError(formData.contract) && (
                <span className={styles.errorText}>
                  Contract is required
                </span>
              )}
            </div>

          </div>

          <div className="form-row">

            <div className="form-field">
              <label>Category <span class="red">*</span></label>
              <Select
                options={[]}
                placeholder="Select Category"
                classNamePrefix="react-select"
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    category: e?.value || "",
                  })
                }
              />
              {hasError(formData.category) && (
                <span className={styles.errorText}>
                  Category is required
                </span>
              )}
            </div>

            <div className="form-field">
              <label>Impact</label>
              <Select
                options={[]}
                placeholder="Select Impact"
                classNamePrefix="react-select"
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    impact: e?.value || "",
                  })
                }
              />

            </div>

            <div className="form-field">
              <label>Root Cause <span class="red">*</span></label>
              <Select
                options={[]}
                placeholder="Select Root Cause"
                classNamePrefix="react-select"
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    rootCause: e?.value || "",
                  })
                }
              />
              {hasError(formData.rootCause) && (
                <span className={styles.errorText}>
                  Root Cause is required
                </span>
              )}
            </div>

          </div>

          <div className="form-row">

            <div className="form-field">

            <label>
              Short Description <span className="red">*</span>
            </label>

            <textarea
              rows="2"
              value={shortDescription}
              maxLength={MAX_SHORT_CHARACTERS}
              onChange={(e) => setShortDescription(e.target.value)}
            ></textarea>

            <div className={styles.fieldFooter}>

              {submitted && !shortDescription.trim() && (
                <span className={styles.errorText}>
                  Short Description is required
                </span>
              )}

              <span className={styles.charCount}>
                {shortDescription.length}/{MAX_SHORT_CHARACTERS}
              </span>

            </div>

          </div>

          </div>

          <div className="form-row">

            <div className="form-field">

              <label>
                Full Description <span className="red">*</span>
              </label>

              <textarea
                rows="4"
                value={fullDescription}
                maxLength={MAX_CHARACTERS}
                onChange={(e) => setFullDescription(e.target.value)}
              ></textarea>

              <div className={styles.fieldFooter}>
                
                {submitted && !fullDescription.trim() && (
                  <span className={styles.errorText}>
                    Full Description is required
                  </span>
                )}

                <span className={styles.charCount}>
                  {fullDescription.length}/{MAX_CHARACTERS}
                </span>

              </div>

            </div>

          </div>

          <div className="form-row">

            <div className="form-field">
              <label>Date of Incident <span class="red">*</span></label>
              <input 
                type="date" 
                onChange={(e) =>
                setFormData({
                  ...formData,
                  incidentDate: e.target.value,
                })
              }
              />
              {hasError(formData.incidentDate) && (
                <span className={styles.errorText}>
                  Incident Date is required
                </span>
              )}
            </div>

            <div className="form-field">
              <label>Location/Station/KM <span class="red">*</span></label>
              <input 
                type="text" 
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    location: e.target.value,
                  })
                }
              />
              {hasError(formData.location) && (
                <span className={styles.errorText}>
                  Location is required
                </span>
              )}
            </div>

            <div className="form-field">
              <label>Latitude </label>
              <input type="text" />
            </div>

            <div className="form-field">
              <label>Longitude</label>
              <input type="text" />
            </div>

            <div className="form-field">
              <label>Inspection By</label>
              <input type="text" value="Current User" readOnly />
            </div>

          </div>

          {/* FOOTER */}

          <div className="form-row">

          <div className="form-field">
            <label>Add Attachment / Photo</label>
            <input type="file" />
          </div>

          </div>

          {isEdit && (

            <>
            
              <div className="section-divider"></div>

              <div className="form-row">

                <div className="form-field">
                  <label>Safety Incident</label>

                  <div className={styles.radioGroup}>

                    <label>
                      <input
                        type="radio"
                        name="incident"
                        checked={isSafetyIncident === "Yes"}
                        onChange={() => setIsSafetyIncident("Yes")}
                      />
                      Yes
                    </label>

                    <label>
                      <input
                        type="radio"
                        name="incident"
                        checked={isSafetyIncident === "No"}
                        onChange={() => {

                          setIsSafetyIncident("No");

                          setCommitteeRequired(false);

                        }}
                      />
                      No
                    </label>

                  </div>

                </div>

              </div>

              {isSafetyIncident === "Yes" && (

                <>

                  <div className="form-row">

                    <div className="form-field">

                      <label className={styles.checkboxLabel}>

                        <input
                          type="checkbox"
                          checked={committeeRequired}
                          onChange={(e) =>
                            setCommitteeRequired(e.target.checked)
                          }
                        />

                        Committee Required

                      </label>

                    </div>

                  </div>

                  <div className="form-row">

                    {committeeRequired && (

                      <div className="form-field">

                        <label>
                          Name of Committee Members
                          <span className="red">*</span>
                        </label>

                        <input
                          type="text"
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              committeeMembers: e.target.value,
                            })
                          }
                        />

                      </div>

                    )}

                    <div className="form-field">

                      <label>
                        Person Responsible in MRVC
                        <span className="red">*</span>
                      </label>

                      <Select
                        options={[]}
                        placeholder="Select"
                        classNamePrefix="react-select"
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            responsiblePerson: e?.value || "",
                          })
                        }
                      />

                      {hasError(formData.responsiblePerson) && (
                        <span className={styles.errorText}>
                          Responsible Person is required
                        </span>
                      )}

                    </div>

                    <div className="form-field">

                      <label>
                        Nominated Authority
                        <span className="red">*</span>
                      </label>

                      <Select
                        options={[]}
                        placeholder="Select"
                        classNamePrefix="react-select"
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            nominatedAuthority: e?.value || "",
                          })
                        }
                      />

                      {hasError(formData.nominatedAuthority) && (
                        <span className={styles.errorText}>
                          Nominated Authority is required
                        </span>
                      )}

                    </div>

                  </div>

                </>

              )}

              <div className="form-row">

                <div className="form-field">
                  <label>Investigation Completion Date</label>
                  <input type="date" />
                </div>

                <div className="form-field">
                  <label>LTI in Hours</label>
                  <input type="text" />
                </div>

              </div>

              <div className="form-row">

                <div className="form-field">
                  <label>Equipment Impact</label>
                  <input type="text" />
                </div>

                <div className="form-field">
                  <label>People Impact</label>
                  <input type="text" />
                </div>

                <div className="form-field">
                  <label>Work Impact</label>
                  <input type="text" />
                </div>

              </div>

              <div className="form-row">

                <div className="form-field">

                <label>
                  Corrective Measure (Short Term)
                  <span className="red">*</span>
                </label>

                <textarea
                  rows="3"
                  value={shortTermMeasure}
                  maxLength={MAX_CHARACTERS}
                  onChange={(e) => setShortTermMeasure(e.target.value)}
                ></textarea>

                <div className={styles.fieldFooter}>

                  {submitted && !shortTermMeasure.trim() && (
                    <span className={styles.errorText}>
                      Corrective Measure is required
                    </span>
                  )}

                  <span className={styles.charCount}>
                    {shortTermMeasure.length}/{MAX_CHARACTERS}
                  </span>

                </div>

              </div>

              </div>

              <div className="form-row">

                <div className="form-field">

                <label>Corrective Measure (Long Term)</label>

                <textarea
                  rows="3"
                  value={longTermMeasure}
                  maxLength={MAX_CHARACTERS}
                  onChange={(e) => setLongTermMeasure(e.target.value)}
                ></textarea>

                <div className={styles.fieldFooter}>

                  <span></span>

                  <span className={styles.charCount}>
                    {longTermMeasure.length}/{MAX_CHARACTERS}
                  </span>

                </div>

              </div>

              </div>

              <div className="form-row">

                <div className="form-field">
                  <label>Payment Date</label>
                  <input type="date" />
                </div>

                <div className="form-field">
                  <label>Compensation</label>
                  <input type="number" />
                </div>

                <div className="form-field">
                  <label>Currency</label>

                  <Select
                    options={[
                      { value: "INR", label: "INR" },
                      { value: "USD", label: "USD" },
                    ]}
                    placeholder="Select"
                    classNamePrefix="react-select"
                  />

                </div>

              </div>

            </>

          )}

          {/* BUTTONS */}

          <div className="form-post-buttons">

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {

                setSubmitted(true);

                if (

                  !formData.project ||
                  !formData.work ||
                  !formData.contract ||
                  !formData.category ||
                  !formData.rootCause ||
                  !shortDescription.trim() ||
                  !fullDescription.trim() ||
                  !formData.incidentDate ||
                  !formData.location ||

                  (isEdit &&
                    isSafetyIncident === "Yes" &&
                    (
                      !formData.responsiblePerson ||
                      !formData.nominatedAuthority
                    )
                  )

                ) {

                  return;

                }

                console.log("FORM SUBMITTED");

              }}
            >
              {isEdit ? "UPDATE" : "ADD"}
            </button>

            <button
              type="button"
              className="btn btn-white"
              onClick={() => navigate(-1)}
            >
              CANCEL
            </button>

          </div>

        </div>

      </div>

    </div>
  );
}