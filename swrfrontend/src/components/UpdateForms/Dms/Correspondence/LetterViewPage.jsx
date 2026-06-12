import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../../../../api/axiosInstance";
import "./LetterViewPage.css";

const formatDate = (v) => {
  if (!v) return "";
  if (Array.isArray(v)) {
    const [year, month, day] = v;
    return `${String(day).padStart(2, "0")}-${String(month).padStart(2, "0")}-${year}`;
  }
  const d = new Date(v);
  if (isNaN(d)) return v;
  return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
};

export default function LetterViewPage() {
  const [searchParams] = useSearchParams();
  const [letterData, setLetterData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchLetter = async () => {
      try {
        const letterNumber = searchParams.get("letterNumber");
        console.log("Letter Number from URL:", letterNumber);

        if (!letterNumber) {
          setError("No letter number provided in URL");
          setLoading(false);
          return;
        }

        console.log("Fetching letter from API with number:", letterNumber);
        const res = await api.get(`/api/correspondence/view/letter/${encodeURIComponent(letterNumber)}`);
        console.log("API Response:", res.data);

        const transformedData = {
          ...res.data,
          referenceLetters: res.data.refLetters || [],
          attachments: (res.data.files || []).map((f) => ({
            name: f.fileName,
            url: f.downloadUrl,
            type: f.fileType,
            path: f.filePath,
          })),
        };
        
        setLetterData(transformedData);
        setLoading(false);
      } catch (err) {
        console.error("Error fetching letter:", err);
        setError(err.response?.data?.message || err.message || "Failed to load letter details");
        setLoading(false);
      }
    };

    fetchLetter();
  }, [searchParams]);

  if (loading) {
    return (
      <div className="letter-container">
        <div className="loading-state">
          <div className="spinner"></div>
          <h2>Loading letter details...</h2>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="letter-container">
        <div className="error-state">
          <div className="error-icon">⚠️</div>
          <h2>Error</h2>
          <p>{error}</p>
          <button onClick={() => window.close()} className="btn btn-close">
            Close
          </button>
        </div>
      </div>
    );
  }

  if (!letterData) {
    return (
      <div className="letter-container">
        <div className="not-found-state">
          <div className="not-found-icon">📭</div>
          <h2>Letter not found</h2>
          <button onClick={() => window.close()} className="btn btn-close">
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="letter-container">
      <div className="letter-wrapper">
        {/* Header */}
        <div className="letter-header">
          <div className="header-content">
            <h1>📄 Letter Details</h1>
            <p className="letter-number">Letter #{letterData.letterNumber}</p>
          </div>
          <button 
            onClick={() => window.close()} 
            className="btn btn-close"
            title="Close this window"
          >
            ✕
          </button>
        </div>

        {/* Main Content */}
        <div className="letter-content">
          
          {/* Section 1: Basic Information */}
          <section className="info-section">
            <h2 className="section-title">📋 Basic Information</h2>
            <div className="info-grid">
              <DetailField label="Category" value={letterData.category} icon="🏷️" />
              <DetailField label="Letter Number" value={letterData.letterNumber} icon="🔢" />
              <DetailField label="Letter Date" value={formatDate(letterData.letterDate)} icon="📅" />
              <DetailField label="Status" value={letterData.currentStatus || letterData.status} icon="✅" />
              <DetailField label="Required Response" value={letterData.requiredResponse} icon="📬" />
              <DetailField label="Due Date" value={formatDate(letterData.dueDate)} icon="⏰" />
            </div>
          </section>

          {/* Section 2: Project & Contract */}
          <section className="info-section">
            <h2 className="section-title">🏢 Project & Contract</h2>
            <div className="info-grid">
              <DetailField label="Project Name" value={letterData.projectName} icon="📊" />
              <DetailField label="Contract Name" value={letterData.contractName} icon="📝" />
              <DetailField label="Department" value={letterData.department} icon="🏛️" />
            </div>
          </section>

          {/* Section 3: Correspondence Details */}
          <section className="info-section">
            <h2 className="section-title">💬 Correspondence Details</h2>
            <div className="info-grid">
              <DetailField label="Sender" value={letterData.sender} icon="👤" />
              <DetailField label="Copied To" value={letterData.copiedTo} icon="👥" />
              <DetailField label="CC" value={letterData.ccRecipient} icon="📨" />
            </div>
          </section>

          {/* Section 4: Subject */}
          <section className="info-section full-width">
            <h2 className="section-title">📌 Subject</h2>
            <div className="text-content">
              {letterData.subject || "N/A"}
            </div>
          </section>

          {/* Section 5: Key Information */}
          {letterData.keyInformation && (
            <section className="info-section full-width">
              <h2 className="section-title">💡 Key Information</h2>
              <div className="text-content">
                {letterData.keyInformation}
              </div>
            </section>
          )}

          {/* Section 6: Reference Letters */}
          <section className="info-section full-width">
            <h2 className="section-title">🔗 Reference Letters</h2>
            <div className="reference-letters">
              {letterData.referenceLetters?.length > 0 ? (
                <div className="reference-list">
                  {letterData.referenceLetters.map((ref, index) => (
                    <button
                      key={index}
                      onClick={() => window.open(`/swrpmis/letter-view?letterNumber=${encodeURIComponent(ref)}`, "_blank")}
                      className="reference-item"
                      title="Click to open in new tab"
                    >
                      <span className="reference-icon">📄</span>
                      <span className="reference-text">{ref}</span>
                      <span className="reference-arrow">→</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <p>No reference letters</p>
                </div>
              )}
            </div>
          </section>

          {/* Section 7: Attachments */}
          {letterData.attachments?.length > 0 && (
            <section className="info-section full-width">
              <h2 className="section-title">📎 Attachments</h2>
              <div className="attachments-grid">
                {letterData.attachments.map((file, index) => (
                  <a
                    key={index}
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="attachment-card"
                    title={`Download ${file.name}`}
                  >
                    <div className="attachment-icon">📎</div>
                    <div className="attachment-name">{file.name}</div>
                    <div className="attachment-action">Download</div>
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="letter-footer">

          <button
            className="btn btn-primary"
            onClick={() => {

              const referenceLetter =
                encodeURIComponent(letterData?.letterNumber || "");

              const subject =
                encodeURIComponent(
                  letterData?.subject
                    ? `Re: ${letterData.subject}`
                    : ""
                );

              const to =
                encodeURIComponent(letterData?.sender || "");

              window.location.href =
                `/swrpmis/updateforms/dms/correspondence` +
                `?reply=true` +
                `&referenceLetter=${referenceLetter}` +
                `&subject=${subject}` +
                `&to=${to}`;
            }}
          >
            Reply
          </button>
          
          <button
            onClick={() => window.close()}
            className="btn btn-close btn-large"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function DetailField({ label, value, icon }) {
  return (
    <div className="detail-field">
      <div className="field-label">
        <span className="field-icon">{icon}</span>
        {label}
      </div>
      <div className="field-value">
        {value || "—"}
      </div>
    </div>
  );
}