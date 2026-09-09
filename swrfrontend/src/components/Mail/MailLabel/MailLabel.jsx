import React from "react";
import { useParams } from "react-router-dom";
import {
  Mail,
  Search
} from "lucide-react";

import styles from "./MailLabel.module.css";

const mails = [
  {
    id: 1,
    label: "Projects",
    to: "DRM Office, Bengaluru",
    subject: "Track Inspection Report Submission",
    date: "May 24, 2025 10:30 AM",
    status: "Sent"
  },

  {
    id: 2,
    label: "Finance",
    to: "Accounts Department",
    subject: "Budget Allocation for Q2",
    date: "May 23, 2025 09:15 AM",
    status: "Sent"
  },

  {
    id: 3,
    label: "HR",
    to: "HR Department",
    subject: "Recruitment Drive Notification",
    date: "May 22, 2025 04:20 PM",
    status: "Sent"
  }
];

export default function MailLabel() {

  const { labelName } = useParams();

  const label =
    decodeURIComponent(labelName || "");

  const filteredMails =
    mails.filter(
      mail =>
        mail.label.toLowerCase() ===
        label.toLowerCase()
    );

  return (
    <div className={styles.container}>

      <div className={styles.header}>

        <div>
          <span className={styles.eyebrow}>
            LABEL
          </span>

          <h1>
            {label}
          </h1>

          <p>
            Mails assigned to this label
          </p>
        </div>

        <div className={styles.count}>
          {filteredMails.length} mails
        </div>

      </div>


      {filteredMails.length > 0 ? (

        <div className={styles.mailList}>

          {filteredMails.map(mail => (

            <div
              className={styles.mailRow}
              key={mail.id}
            >

              <div className={styles.mailIcon}>
                <Mail size={18} />
              </div>

              <div className={styles.mailInfo}>

                <strong>
                  {mail.to}
                </strong>

                <span>
                  {mail.subject}
                </span>

              </div>

              <div className={styles.mailDate}>
                {mail.date}
              </div>

              <div className={styles.status}>
                {mail.status}
              </div>

            </div>

          ))}

        </div>

      ) : (

        <div className={styles.empty}>

          <div className={styles.emptyIcon}>
            <Mail size={32} />
          </div>

          <h2>
            No mails found
          </h2>

          <p>
            There are currently no mails
            assigned to the "{label}" label.
          </p>

        </div>

      )}

    </div>
  );
}