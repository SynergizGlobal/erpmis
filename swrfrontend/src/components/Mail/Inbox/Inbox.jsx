import React, { useMemo, useState } from "react";
import {
  Star,
  Paperclip,
  MoreVertical,
  Filter,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MailOpen,
  Trash2,
  Mail,
  x
} from "lucide-react";

import styles from "./Inbox.module.css";

import { X } from "lucide-react";

export default function Inbox() {

  const dummyMails = [

    {
      id: "MAIL-20260001",
      from: "Chief Project Manager",
      subject: "Submission of Bridge Inspection Report",
      preview:
        "Please review the attached bridge inspection report and provide your remarks before Friday.",
      date: "Today",
      time: "09:20 AM",
      unread: true,
      important: true,
      category: "Projects",
      attachment: true,
      status: "Pending",
      tags: [
        "Inspection",
        "Bridge",
        "Urgent"
      ]
    },

    {
      id: "MAIL-20260002",
      from: "Stores Department",
      subject: "Material Approval",
      preview:
        "Material approval documents are attached for your verification.",
      date: "Today",
      time: "08:40 AM",
      unread: false,
      important: false,
      category: "Stores",
      attachment: true,
      status: "Approved",
      tags: [
        "Material",
        "Approval"
      ]
    },

    {
      id: "MAIL-20260003",
      from: "Construction Manager",
      subject: "Concrete Pouring Schedule",
      preview:
        "Concrete pouring is planned tomorrow morning. Kindly ensure quality team presence.",
      date: "Yesterday",
      time: "04:30 PM",
      unread: true,
      important: false,
      category: "Execution",
      attachment: false,
      status: "Open",
      tags: [
        "Execution"
      ]
    },

    {
      id: "MAIL-20260004",
      from: "Finance",
      subject: "Monthly Billing",
      preview:
        "Monthly contractor billing statement has been uploaded.",
      date: "Yesterday",
      time: "10:10 AM",
      unread: false,
      important: false,
      category: "Finance",
      attachment: true,
      status: "Closed",
      tags: [
        "Finance"
      ]
    },

    {
      id: "MAIL-20260005",
      from: "Design Cell",
      subject: "Drawing Revision Approval",
      preview:
        "Drawing revision has been approved. Kindly circulate to site teams.",
      date: "02 Aug",
      time: "03:00 PM",
      unread: false,
      important: true,
      category: "Design",
      attachment: true,
      status: "Approved",
      tags: [
        "Drawing",
        "Revision"
      ]
    }

  ];

  const [search, setSearch] = useState("");

  const [selectedMail, setSelectedMail] = useState(null);

  const [showPreview, setShowPreview] = useState(false);

  const filteredMails = useMemo(() => {

    return dummyMails.filter(mail =>

      mail.from.toLowerCase().includes(search.toLowerCase()) ||

      mail.subject.toLowerCase().includes(search.toLowerCase()) ||

      mail.preview.toLowerCase().includes(search.toLowerCase())

    );

  }, [search]);

  return (

    <div className={styles.container}>

      {/* LEFT LIST */}

      <div
        className={
        showPreview
        ? styles.mailListPanel
        : `${styles.mailListPanel} ${styles.fullWidth}`
        }
        >

        {/* Toolbar */}

        <div className={styles.toolbar}>

          <div className={styles.toolbarLeft}>

            <button className={styles.toolButton}>
              <RefreshCw size={17} />
            </button>

            <button className={styles.toolButton}>
              <MailOpen size={17} />
            </button>

            <button className={styles.toolButton}>
              <Trash2 size={17} />
            </button>

          </div>

          <div className={styles.toolbarRight}>

            <button className={styles.toolButton}>
              <Filter size={17} />
            </button>

          </div>

        </div>

        {/* Search */}

        {/* <div className={styles.searchBox}>

          <Search
            size={18}
            className={styles.searchIcon}
          />

          <input
            type="text"
            placeholder="Search mail..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
          />

        </div> */}

        {/* List */}

        <div className={styles.mailList}>

          {filteredMails.map((mail) => (

            <div
              key={mail.id}
              className={`${styles.mailRow}
              ${
              selectedMail?.id === mail.id
              ? styles.activeRow
              : ""
              }`}
              onClick={()=>{
                  setSelectedMail(mail);
                  setShowPreview(true);
              }}
            >

              <div className={styles.mailTop}>

                <div className={styles.mailSender}>

                  {mail.unread &&

                    <span className={styles.unreadDot} />

                  }

                  {mail.from}

                </div>

                <div className={styles.mailTime}>
                  {mail.time}
                </div>

              </div>

              <div className={styles.mailSubjectRow}>

                <span className={styles.mailId}>
                    #{mail.id}
                </span>

                <span className={styles.mailSubject}>
                    {mail.subject}
                </span>

            </div>

              <div className={styles.mailPreview}>

                {mail.preview}

              </div>

              <div className={styles.mailBottom}>

                <div className={styles.tags}>

                  {mail.tags.map(tag => (

                    <span
                      key={tag}
                      className={styles.tag}
                    >
                      #{tag}
                    </span>

                  ))}

                </div>

                <div className={styles.rightIcons}>

                  {mail.attachment && (

                    <Paperclip size={15} />

                  )}

                  <Star
                    size={16}
                    fill={
                      mail.important
                        ? "#fbbf24"
                        : "none"
                    }
                  />

                </div>

              </div>

            </div>

          ))}

        </div>

      </div>

      {/* RIGHT PREVIEW STARTS IN PART 2 */}
      {showPreview && selectedMail && (

        <div className={styles.mailPreviewPanel}>
                  {/* ================= RIGHT PREVIEW ================= */}

          <div className={styles.previewHeader}>

            <div>

              <h2 className={styles.previewSubject}>
                {selectedMail.subject}
              </h2>

              <div className={styles.mailInfo}>

                <span className={styles.mailId}>
                  {selectedMail.id}
                </span>

                <span className={styles.mailDate}>
                  {selectedMail.date} • {selectedMail.time}
                </span>

              </div>

            </div>

            <div className={styles.previewButtons}>

              <button className={styles.moreBtn}>
                  <MoreVertical size={18}/>
              </button>

              <button
                  className={styles.closePreview}
                  onClick={()=>{
                      setShowPreview(false);
                      setSelectedMail(null);
                  }}
              >
                  <X size={18}/>
              </button>

          </div>

          </div>

          <div className={styles.senderCard}>

            <div className={styles.avatar}>
              {selectedMail.from.charAt(0)}
            </div>

            <div className={styles.senderDetails}>

              <h4>
                {selectedMail.from}
              </h4>

              <span>
                chief.project@swrpmis.gov.in
              </span>

              <small>
                To : You
              </small>

            </div>

          </div>

          <div className={styles.tagSection}>

            {selectedMail.tags.map(tag => (

              <span
                key={tag}
                className={styles.previewTag}
              >
                #{tag}
              </span>

            ))}

            <span className={styles.statusTag}>
              {selectedMail.status}
            </span>

          </div>

          <div className={styles.mailBody}>

            <p>

              Dear Sir,

            </p>

            <p>

              {selectedMail.preview}

            </p>

            <p>

              Kindly verify the attached documents and
              provide your approval/comments at the earliest.

            </p>

            <p>

              Regards,

              <br />

              <strong>
                {selectedMail.from}
              </strong>

            </p>

          </div>

          <div className={styles.attachmentSection}>

            <h4>

              Attachments

            </h4>

            <div className={styles.attachments}>

              <div className={styles.attachmentCard}>

                <div className={styles.fileIcon}>

                  📄

                </div>

                <div>

                  <div className={styles.fileName}>

                    Bridge_Inspection_Report.pdf

                  </div>

                  <div className={styles.fileSize}>

                    2.4 MB

                  </div>

                </div>

              </div>

              <div className={styles.attachmentCard}>

                <div className={styles.fileIcon}>

                  📷

                </div>

                <div>

                  <div className={styles.fileName}>

                    Site_Photos.zip

                  </div>

                  <div className={styles.fileSize}>

                    18.2 MB

                  </div>

                </div>

              </div>

            </div>

          </div>

          <div className={styles.bottomActions}>

            <button className={styles.primaryBtn}>
              Reply
            </button>

            <button className={styles.secondaryBtn}>
              Reply All
            </button>

            <button className={styles.secondaryBtn}>
              Forward
            </button>

          </div>

          <div className={styles.pagination}>

            <button className={styles.pageBtn}>
              <ChevronLeft size={18} />
            </button>

            <span>

              1 - {filteredMails.length} of {dummyMails.length}

            </span>

            <button className={styles.pageBtn}>
              <ChevronRight size={18} />
            </button>

          </div>

        </div>
        
      )}

    </div>

  );

}