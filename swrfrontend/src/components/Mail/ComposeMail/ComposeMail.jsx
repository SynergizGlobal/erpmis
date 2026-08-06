import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import styles from "./ComposeMail.module.css";

import {
  Search,
  Calendar,
  Paperclip,
  FolderOpen,
  Link2,
  ChevronDown,
  Send,
  Eye,
  Save,
  Plus
} from "lucide-react";

export default function ComposeMail() {

  const [requiredResponse, setRequiredResponse] = useState(true);

  const [mailData, setMailData] = useState({
    to: "",
    cc: "",
    bcc: "",
    subject: "",
    referenceId: "#MAIL-2026-00001",
    category: "Inspection",
    responseDate: "",
    priority: "Normal"
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    setMailData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <div className={styles.container}>

      {/* ================= PAGE HEADER ================= */}

      <div className={styles.pageHeader}>

        <div>
          <h2>Compose Mail</h2>
        </div>

        <div className={styles.headerButtons}>

          <button className={styles.secondaryBtn}>
            Save Draft
          </button>

          <button className={styles.iconBtn}>
            ↗
          </button>

        </div>

      </div>

      {/* ================= MAIL FORM ================= */}

      <div className={styles.formGrid}>

        {/* TO */}

        <div className={styles.formField}>

          <label>
            To <span>*</span>
          </label>

          <input
            type="text"
            name="to"
            placeholder="Enter recipients..."
            value={mailData.to}
            onChange={handleChange}
          />

        </div>

        {/* CC */}

        <div className={styles.formField}>

          <label>CC</label>

          <input
            type="text"
            name="cc"
            placeholder="Enter CC recipients..."
            value={mailData.cc}
            onChange={handleChange}
          />

        </div>

        {/* BCC */}

        <div className={styles.formField}>

          <label>BCC</label>

          <input
            type="text"
            name="bcc"
            placeholder="Enter BCC recipients..."
            value={mailData.bcc}
            onChange={handleChange}
          />

        </div>

        {/* SUBJECT */}

        <div className={styles.formField}>

          <label>
            Subject <span>*</span>
          </label>

          <input
            type="text"
            name="subject"
            placeholder="Enter subject..."
            value={mailData.subject}
            onChange={handleChange}
          />

        </div>

      </div>

      {/* ================= REFERENCE ================= */}

      <div className={styles.referenceBox}>

        <span>Reference / Mail ID (Auto)</span>

        <strong>{mailData.referenceId}</strong>

      </div>

      {/* ================= OPTIONS ================= */}

      <div className={styles.optionGrid}>

        {/* CATEGORY */}

        <div className={styles.optionCard}>

          <label>
            Category <span>*</span>
          </label>

          <select
            name="category"
            value={mailData.category}
            onChange={handleChange}
          >
            <option>Inspection</option>
            <option>Finance</option>
            <option>HR</option>
            <option>Projects</option>
            <option>Contracts</option>
          </select>

          <button
            type="button"
            className={styles.linkButton}
          >
            <Plus size={14} />
            New Category
          </button>

        </div>

        {/* REQUIRED RESPONSE */}

        <div className={styles.optionCard}>

          <label>
            Required Response <span>*</span>
          </label>

          <div className={styles.radioRow}>

            <label>

              <input
                type="radio"
                checked={!requiredResponse}
                onChange={() => setRequiredResponse(false)}
              />

              No

            </label>

            <label>

              <input
                type="radio"
                checked={requiredResponse}
                onChange={() => setRequiredResponse(true)}
              />

              Yes

            </label>

          </div>

        </div>

        {/* TARGET DATE */}

        <div className={styles.optionCard}>

          <label>
            Target Response Date <span>*</span>
          </label>

          <div className={styles.dateInput}>

            <Calendar size={18} />

            <input
              type="date"
              name="responseDate"
              value={mailData.responseDate}
              onChange={handleChange}
              disabled={!requiredResponse}
            />

          </div>

          <small>
            You will be reminded before due date.
          </small>

        </div>

        {/* PRIORITY */}

        <div className={styles.optionCard}>

          <label>Priority</label>

          <div className={styles.priorityRow}>

            <label className={styles.low}>

              <input
                type="radio"
                name="priority"
                value="Low"
                checked={mailData.priority === "Low"}
                onChange={handleChange}
              />

              Low

            </label>

            <label className={styles.normal}>

              <input
                type="radio"
                name="priority"
                value="Normal"
                checked={mailData.priority === "Normal"}
                onChange={handleChange}
              />

              Normal

            </label>

            <label className={styles.high}>

              <input
                type="radio"
                name="priority"
                value="High"
                checked={mailData.priority === "High"}
                onChange={handleChange}
              />

              High

            </label>

            <label className={styles.urgent}>

              <input
                type="radio"
                name="priority"
                value="Urgent"
                checked={mailData.priority === "Urgent"}
                onChange={handleChange}
              />

              Urgent

            </label>

          </div>

        </div>

      </div>

            {/* ================= ATTACHMENTS ================= */}

      <div className={styles.section}>

        <h4 className={styles.sectionTitle}>
          Attachments
        </h4>

        <div className={styles.attachmentActions}>

          <button
            type="button"
            className={styles.attachmentBtn}
          >
            <Paperclip size={18} />
            Upload Files
          </button>

          <button
            type="button"
            className={styles.attachmentBtn}
          >
            <FolderOpen size={18} />
            From Repository
          </button>

          <button
            type="button"
            className={styles.attachmentBtn}
          >
            <Link2 size={18} />
            Link Document
          </button>

        </div>

      </div>

      {/* ================= MESSAGE ================= */}

      <div className={styles.section}>

        <label className={styles.editorLabel}>
          Message <span>*</span>
        </label>

        {/* Toolbar */}

        <div className={styles.editorToolbar}>

          <select className={styles.toolbarSelect}>
            <option>Calibri</option>
            <option>Arial</option>
            <option>Times New Roman</option>
            <option>Verdana</option>
          </select>

          <select className={styles.toolbarSize}>
            <option>11</option>
            <option>12</option>
            <option>14</option>
            <option>16</option>
            <option>18</option>
          </select>

          <button type="button" className={styles.toolBtn}>
            <b>B</b>
          </button>

          <button type="button" className={styles.toolBtn}>
            <i>I</i>
          </button>

          <button type="button" className={styles.toolBtn}>
            <u>U</u>
          </button>

          <button type="button" className={styles.toolBtn}>
            A
          </button>

          <button type="button" className={styles.toolBtn}>
            ☰
          </button>

          <button type="button" className={styles.toolBtn}>
            ≡
          </button>

          <button type="button" className={styles.toolBtn}>
            •
          </button>

          <button type="button" className={styles.toolBtn}>
            1.
          </button>

          <button type="button" className={styles.toolBtn}>
            🔗
          </button>

          <button type="button" className={styles.toolBtn}>
            🖼
          </button>

          <button type="button" className={styles.toolBtn}>
            😀
          </button>

          <button type="button" className={styles.toolBtn}>
            ⋯
          </button>

        </div>

        {/* Rich Text Area */}

        <textarea
          className={styles.messageEditor}
          placeholder="Type your message here..."
          rows={12}
        />

      </div>

            {/* ================= TAGS / LABELS ================= */}

      <div className={styles.section}>

        <label className={styles.editorLabel}>
          Tags / Labels
        </label>

        <div className={styles.tagSection}>

          {/* LEFT SIDE */}

          <div className={styles.tagSuggestionPanel}>

            <input
              type="text"
              className={styles.tagInput}
              placeholder="#Type tag..."
            />

            <div className={styles.tagSuggestionList}>

              <div className={styles.tagSuggestionItem}>
                <span>#Inspection</span>
                <span className={styles.existingTag}>Existing</span>
              </div>

              <div className={styles.tagSuggestionItem}>
                <span>#InspectionReport</span>
                <span className={styles.existingTag}>Existing</span>
              </div>

              <div className={styles.tagSuggestionItem}>
                <span>#InspectionCompleted</span>
                <span className={styles.existingTag}>Existing</span>
              </div>

              <div className={styles.tagSuggestionItem}>
                <span>#InspectionSchedule</span>
                <span className={styles.existingTag}>Existing</span>
              </div>

              <div className={styles.createTag}>
                <Plus size={15} />
                Create new tag "#ins"
                <span className={styles.newTag}>New</span>
              </div>

            </div>

          </div>

          {/* RIGHT SIDE */}

          <div className={styles.selectedTagPanel}>

            <div className={styles.selectedTags}>

              <span className={`${styles.tagChip} ${styles.blue}`}>
                #Track
                <button type="button">×</button>
              </span>

              <span className={`${styles.tagChip} ${styles.green}`}>
                #Hubballi Division
                <button type="button">×</button>
              </span>

              <span className={`${styles.tagChip} ${styles.red}`}>
                #Urgent
                <button type="button">×</button>
              </span>

            </div>

            <div className={styles.infoBox}>

              <div className={styles.infoIcon}>
                ℹ
              </div>

              <div>

                <strong>Tags help categorize your mails.</strong>

                <p>
                  Existing tags are suggested automatically.
                  <br />
                  New tags will be created after sending the mail.
                </p>

              </div>

            </div>

          </div>

        </div>

      </div>

      {/* ================= FOOTER BUTTONS ================= */}

      <div className={styles.footerButtons}>

        <button
          type="button"
          className={styles.previewBtn}
        >
          <Eye size={18} />
          Preview
        </button>

        <button
          type="button"
          className={styles.draftBtn}
        >
          <Save size={18} />
          Save Draft
        </button>

        <button
          type="submit"
          className={styles.sendBtn}
        >
          <Send size={18} />
          Send
          <ChevronDown size={16} />
        </button>

      </div>

      <Outlet />

    </div>
  );
}