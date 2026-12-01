import React, { useState } from "react";
import styles from "./TutorialVideos.module.css";

const videoList = [
  {
    id: 1,
    title: "User Login & Access",
    url: "/wcrpmis/tutorialvideos/Login 1.mp4",
    desc: "How to login and access the system"
  },
  {
    id: 2,
    title: "Home Page & Project Overview",
    url: "/wcrpmis/tutorialvideos/_Home Page & Project Overview.mp4",
    desc: "Home page navigation and project overview"
  },
  {
    id: 3,
    title: "Execution Overview & Execution Strip Chart",
    url: "/wcrpmis/tutorialvideos/Execution Overview & Execution Strip Chart.mp4",
    desc: "Execution tracking and strip chart view"
  },
  {
    id: 4,
    title: "Timeline Schedule & Progress Table",
    url: "/wcrpmis/tutorialvideos/_Timeline Schedule & Progress Table .mp4",
    desc: "Project timeline and progress tracking"
  },
  {
    id: 5,
    title: "Land Acquisition Overview & Update Form",
    url: "/wcrpmis/tutorialvideos/_Land Acquisition Overview & Update Form .mp4",
    desc: "Land acquisition overview and update form"
  },
  {
    id: 6,
    title: "Utility Shifting Overview & Update Form",
    url: "/wcrpmis/tutorialvideos/Utility Shifting Overview & Update Form.mp4",
    desc: "Utility shifting overview and update form"
  },
  {
    id: 7,
    title: "Design & Drawing Overview & Update Form",
    url: "/wcrpmis/tutorialvideos/Design & Drawing Overview & Update Form.mp4",
    desc: "Design and drawing update process"
  },
  {
    id: 8,
    title: "Issues Overview & Update Form",
    url: "/wcrpmis/tutorialvideos/Issues Overview & Update Form.mp4",
    desc: "Issue tracking and update form"
  },
  {
    id: 9,
    title: "Daily Progress Updates, Site Photos & Update Form",
    url: "/wcrpmis/tutorialvideos/Daily progress updates, site photos, incl. update form.mp4",
    desc: "Daily progress reporting and site photo updates"
  },
  {
    id: 10,
    title: "Quality Inspection",
    url: "/wcrpmis/tutorialvideos/Quality inspection.mp4",
    desc: "Quality inspection process"
  },
  {
    id: 11,
    title: "Document Management System - Correspondence",
    url: "/wcrpmis/tutorialvideos/Document Management System Correspondence.mp4",
    desc: "Manage correspondence documents"
  },
  {
    id: 12,
    title: "Document Management System - Documents",
    url: "/wcrpmis/tutorialvideos/DMS Document.mp4",
    desc: "Document repository and management"
  },
  {
    id: 13,
    title: "RFI - Create RFI",
    url: "/wcrpmis/tutorialvideos/Create RFI.mp4",
    desc: "Create and submit an RFI"
  },
  {
    id: 14,
    title: "RFI - Site Engineer Inspection",
    url: "/wcrpmis/tutorialvideos/Site Engineer Inspection.mp4",
    desc: "Site Engineer inspection workflow"
  },
  {
    id: 15,
    title: "RFI - PSSA/PMS/Employer Inspection & Validation",
    url: "/wcrpmis/tutorialvideos/PSSA PMS Employer Inspection & Validation.mp4",
    desc: "Inspection validation and approval workflow"
  },
  {
    id: 16,
    title: "Left Navigation Menu Overview",
    url: "/wcrpmis/tutorialvideos/_Left Navigation Menu Overview.mp4",
    desc: "Overview of the left navigation menu and available modules"
  }
];

export default function TutorialVideos() {
  const [selectedVideo, setSelectedVideo] = useState(videoList[0]);

  return (
    <div className={styles.container}>

      {/* LEFT PANEL */}
      <div className={styles.sidebar}>
        <div className={styles.title}>📘 Tutorial Videos</div>

        {videoList.map((video) => (
          <div
            key={video.id}
            onClick={() => setSelectedVideo(video)}
            className={`${styles.videoItem} ${
              selectedVideo.id === video.id ? styles.activeVideo : ""
            }`}
          >
            ▶ {video.title}
          </div>
        ))}
      </div>

      {/* RIGHT PANEL */}
      <div className={styles.playerSection}>

        <video
          key={selectedVideo.id}      // Reload video when selection changes
          className={styles.videoFrame}
          controls
          autoPlay                    // Play automatically
          controlsList="nodownload noplaybackrate"
          disablePictureInPicture
        >
          <source src={selectedVideo.url} type="video/mp4" />
          Your browser does not support the video tag.
        </video>

        <div className={styles.videoTitle}>
          {selectedVideo.title}
        </div>

        <div className={styles.description}>
          {selectedVideo.desc}
        </div>

      </div>

    </div>
  );
}