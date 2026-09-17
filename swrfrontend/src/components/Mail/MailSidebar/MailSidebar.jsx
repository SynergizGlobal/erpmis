import React, { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
  Mail,
  Send,
  FileText,
  Trash2,
  Star,
  PenSquare,
  Plus,
  ChevronDown,
  ChevronRight,
  HardDrive,
  X,
} from "lucide-react";

import styles from "./MailSidebar.module.css";
import { API_BASE_URL } from "../../../config.js";

export default function MailSidebar() {

  const navigate = useNavigate();

  // =========================================================
  // LABEL STATE
  // =========================================================

  const [labelsOpen, setLabelsOpen] = useState(true);

  const [labels, setLabels] = useState([]);

  const [showAddLabel, setShowAddLabel] = useState(false);

  const [labelName, setLabelName] = useState("");

  const [selectedColor, setSelectedColor] =
    useState("#2563EB");

  const [labelSaving, setLabelSaving] =
    useState(false);

  const [labelError, setLabelError] =
    useState("");

  // =========================================================
  // FRONTEND COLOR OPTIONS
  // =========================================================

  const colorOptions = [
    "#2563EB",
    "#8B5CF6",
    "#22C55E",
    "#F59E0B",
    "#EF4444",
    "#06B6D4",
    "#EC4899",
    "#64748B",
  ];

  // =========================================================
  // FETCH LABELS
  // =========================================================

  const fetchLabels = async () => {

    try {

      const response = await fetch(
        `${API_BASE_URL}/api/labels`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const responseText =
        await response.text();

      console.log(
        "LABELS STATUS:",
        response.status
      );

      console.log(
        "LABELS RESPONSE:",
        responseText
      );

      if (!response.ok) {

        throw new Error(
          responseText ||
          "Failed to load labels"
        );
      }

      let data = [];

      if (responseText) {

        try {

          data = JSON.parse(responseText);

        } catch (error) {

          console.error(
            "Labels JSON parse error:",
            error
          );

          throw new Error(
            "Invalid labels response from backend"
          );
        }
      }

      setLabels(
        Array.isArray(data)
          ? data
          : []
      );

    } catch (error) {

      console.error(
        "Failed to fetch labels:",
        error
      );

      setLabels([]);
    }
  };

  // =========================================================
  // INITIAL LOAD
  // =========================================================

  useEffect(() => {

    fetchLabels();

  }, []);

  // =========================================================
  // OPEN ADD LABEL POPUP
  // =========================================================

  const handleAddLabel = (event) => {

    if (event) {
      event.stopPropagation();
    }

    setLabelName("");

    setSelectedColor(
      colorOptions[0]
    );

    setLabelError("");

    setShowAddLabel(true);
  };

  // =========================================================
  // CLOSE ADD LABEL POPUP
  // =========================================================

  const closeAddLabel = () => {

    if (labelSaving) {
      return;
    }

    setShowAddLabel(false);

    setLabelName("");

    setSelectedColor(
      colorOptions[0]
    );

    setLabelError("");
  };

  // =========================================================
  // SAVE LABEL
  // =========================================================

  const handleSaveLabel = async () => {

    const name =
      labelName.trim();

    if (!name) {

      setLabelError(
        "Please enter a label name."
      );

      return;
    }

    // Prevent duplicate labels in frontend
    const duplicate =
      labels.some(
        (label) =>
          String(label.name || "")
            .trim()
            .toLowerCase() ===
          name.toLowerCase()
      );

    if (duplicate) {

      setLabelError(
        "A label with this name already exists."
      );

      return;
    }

    try {

      setLabelSaving(true);

      setLabelError("");

      const response = await fetch(
        `${API_BASE_URL}/api/labels`,
        {
          method: "POST",

          credentials: "include",

          headers: {
            "Content-Type":
              "application/json",

            Accept:
              "application/json",
          },

          body: JSON.stringify({
            name: name,
            color: selectedColor,
          }),
        }
      );

      const responseText =
        await response.text();

      console.log(
        "CREATE LABEL STATUS:",
        response.status
      );

      console.log(
        "CREATE LABEL RESPONSE:",
        responseText
      );

      if (!response.ok) {

        let errorMessage =
          "Failed to create label.";

        if (responseText) {

          try {

            const result =
              JSON.parse(responseText);

            errorMessage =
              result?.message ||
              result?.error ||
              errorMessage;

          } catch {
            errorMessage =
              responseText;
          }
        }

        throw new Error(
          errorMessage
        );
      }

      // Close popup
      setShowAddLabel(false);

      setLabelName("");

      setSelectedColor(
        colorOptions[0]
      );

      // Reload labels from database
      await fetchLabels();

    } catch (error) {

      console.error(
        "Create label error:",
        error
      );

      setLabelError(
        error?.message ||
        "Failed to create label."
      );

    } finally {

      setLabelSaving(false);
    }
  };

  // =========================================================
  // ENTER KEY
  // =========================================================

  const handleLabelKeyDown = (event) => {

    if (event.key === "Enter") {

      event.preventDefault();

      handleSaveLabel();
    }

    if (event.key === "Escape") {

      closeAddLabel();
    }
  };

  return (

    <aside className={styles.sidebar}>

      {/* =====================================================
          COMPOSE
      ===================================================== */}

      <button
        type="button"
        className={styles.composeBtn}
        onClick={() =>
          navigate("/mail/composemail")
        }
      >

        <PenSquare size={18} />

        <span>
          Compose Mail
        </span>

      </button>


      {/* =====================================================
          MAILBOX
      ===================================================== */}

      <div className={styles.section}>

        <div className={styles.sectionTitle}>
          MAILBOX
        </div>


        {/* INBOX */}

        <NavLink
          to="/mail/inbox"
          className={({ isActive }) =>
            `${styles.menuItem} ${
              isActive
                ? styles.active
                : ""
            }`
          }
        >

          <div className={styles.left}>

            <Mail size={18} />

            <span>
              Inbox
            </span>

          </div>

          <span className={styles.badge}>
            24
          </span>

        </NavLink>


        {/* SENT MAIL */}

        <NavLink
          to="/mail/sentmail"
          className={({ isActive }) =>
            `${styles.menuItem} ${
              isActive
                ? styles.active
                : ""
            }`
          }
        >

          <div className={styles.left}>

            <Send size={18} />

            <span>
              Sent Mail
            </span>

          </div>

        </NavLink>


        {/* DRAFTS */}

        <NavLink
          to="/mail/drafts"
          className={({ isActive }) =>
            `${styles.menuItem} ${
              isActive
                ? styles.active
                : ""
            }`
          }
        >

          <div className={styles.left}>

            <FileText size={18} />

            <span>
              Drafts
            </span>

          </div>

          <span className={styles.badge}>
            6
          </span>

        </NavLink>


        {/* TRASH */}

        <NavLink
          to="/mail/trash"
          className={({ isActive }) =>
            `${styles.menuItem} ${
              isActive
                ? styles.active
                : ""
            }`
          }
        >

          <div className={styles.left}>

            <Trash2 size={18} />

            <span>
              Trash
            </span>

          </div>

        </NavLink>


        {/* IMPORTANT */}

        <NavLink
          to="/mail/important"
          className={({ isActive }) =>
            `${styles.menuItem} ${
              isActive
                ? styles.active
                : ""
            }`
          }
        >

          <div className={styles.left}>

            <Star size={18} />

            <span>
              Important
            </span>

          </div>

        </NavLink>

      </div>


      <div className={styles.divider} />


      {/* =====================================================
          REPOSITORY
      ===================================================== */}

      <div className={styles.section}>

        <div className={styles.sectionTitle}>
          STORAGE
        </div>

        <NavLink
          to="/mail/repository"
          className={({ isActive }) =>
            `${styles.menuItem} ${
              isActive
                ? styles.active
                : ""
            }`
          }
        >

          <div className={styles.left}>

            <HardDrive size={18} />

            <span>
              My Repository
            </span>

          </div>

        </NavLink>

      </div>


      <div className={styles.divider} />


      {/* =====================================================
          VIEWS
      ===================================================== */}

      <div className={styles.section}>

        <div className={styles.sectionTitle}>
          VIEWS
        </div>

        <NavLink
          to="/mail/flagged"
          className={({ isActive }) =>
            `${styles.menuItem} ${
              isActive
                ? styles.active
                : ""
            }`
          }
        >

          <div className={styles.left}>

            <Star size={18} />

            <span>
              Flagged
            </span>

          </div>

        </NavLink>

      </div>


      <div className={styles.divider} />


      {/* =====================================================
          LABELS
      ===================================================== */}

      <div className={styles.section}>

        {/* LABEL HEADER */}

        <div className={styles.labelHeader}>

          <button
            type="button"
            className={styles.labelHeaderLeft}
            onClick={() =>
              setLabelsOpen(
                previous => !previous
              )
            }
          >

            {labelsOpen ? (
              <ChevronDown size={16} />
            ) : (
              <ChevronRight size={16} />
            )}

            <span>
              LABELS
            </span>

          </button>


          {/* ADD LABEL */}

          <button
            type="button"
            className={styles.addBtn}
            onClick={handleAddLabel}
            aria-label="Add label"
            title="Add label"
          >

            <Plus size={15} />

          </button>

        </div>


        {/* =================================================
            DYNAMIC LABEL LIST
        ================================================= */}

        {labelsOpen && (

          <div className={styles.labelsList}>

            {labels.length === 0 ? (

              <div className={styles.noLabels}>
                No labels yet
              </div>

            ) : (

              labels.map((label) => (

                <NavLink
                  key={label.id}
                  to={`/mail/label/${encodeURIComponent(
                    label.name
                  )}`}
                  className={({ isActive }) =>
                    `${styles.labelItem} ${
                      isActive
                        ? styles.labelActive
                        : ""
                    }`
                  }
                >

                  <span
                    className={styles.dot}
                    style={{
                      backgroundColor:
                        label.color ||
                        "#2563EB",
                    }}
                  />

                  <span>
                    {label.name}
                  </span>

                </NavLink>

              ))

            )}

          </div>

        )}

      </div>


      {/* =====================================================
          ADD LABEL MODAL
      ===================================================== */}

      {showAddLabel && (

        <div
          className={styles.labelModalOverlay}
          onMouseDown={(event) => {

            if (
              event.target ===
              event.currentTarget
            ) {
              closeAddLabel();
            }

          }}
        >

          <div
            className={styles.labelModal}
            onMouseDown={(event) =>
              event.stopPropagation()
            }
          >

            {/* HEADER */}

            <div
              className={
                styles.labelModalHeader
              }
            >

              <div>

                <h3>
                  Add Label
                </h3>

                <p>
                  Create a label for organizing mails.
                </p>

              </div>

              <button
                type="button"
                className={
                  styles.labelModalClose
                }
                onClick={closeAddLabel}
                disabled={labelSaving}
              >

                <X size={18} />

              </button>

            </div>


            {/* BODY */}

            <div
              className={
                styles.labelModalBody
              }
            >

              {/* LABEL NAME */}

              <div
                className={
                  styles.labelField
                }
              >

                <label>
                  Label Name
                </label>

                <input
                  type="text"
                  value={labelName}
                  onChange={(event) =>
                    setLabelName(
                      event.target.value
                    )
                  }
                  onKeyDown={
                    handleLabelKeyDown
                  }
                  placeholder="Enter label name"
                  maxLength={100}
                  autoFocus
                  disabled={labelSaving}
                />

              </div>


              {/* COLOR */}

              <div
                className={
                  styles.labelField
                }
              >

                <label>
                  Label Color
                </label>

                <div
                  className={
                    styles.colorOptions
                  }
                >

                  {colorOptions.map(
                    (color) => (

                      <button
                        key={color}
                        type="button"
                        className={`
                          ${styles.colorOption}
                          ${
                            selectedColor ===
                            color
                              ? styles.selectedColor
                              : ""
                          }
                        `}
                        style={{
                          backgroundColor:
                            color,
                        }}
                        onClick={() =>
                          setSelectedColor(
                            color
                          )
                        }
                        aria-label={`Select ${color}`}
                        title={color}
                        disabled={labelSaving}
                      />

                    )
                  )}

                </div>

              </div>


              {/* ERROR */}

              {labelError && (

                <div
                  className={
                    styles.labelError
                  }
                >
                  {labelError}
                </div>

              )}

            </div>


            {/* FOOTER */}

            <div
              className={
                styles.labelModalFooter
              }
            >

              <button
                type="button"
                className={
                  styles.labelCancelBtn
                }
                onClick={closeAddLabel}
                disabled={labelSaving}
              >
                Cancel
              </button>

              <button
                type="button"
                className={
                  styles.labelAddBtn
                }
                onClick={handleSaveLabel}
                disabled={
                  labelSaving ||
                  !labelName.trim()
                }
              >

                {labelSaving
                  ? "Adding..."
                  : "Add Label"}

              </button>

            </div>

          </div>

        </div>

      )}

    </aside>

  );
}