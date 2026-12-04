// MailRepository.jsx

import React, { useEffect, useRef, useState } from "react";
import {
  Folder,
  File,
  FileText,
  FileImage,
  FileSpreadsheet,
  FileArchive,
  FileVideo,
  FileAudio,
  Search,
  X,
  Upload,
  FolderPlus,
  MoreVertical,
  Download,
  Trash2,
  ChevronRight,
  Home,
} from "lucide-react";

import styles from "./MailRepository.module.css";
import { API_BASE_URL } from "../../../config";

export default function MailRepository() {

  console.log("MAIL REPOSITORY COMPONENT IS RENDERING");

  const fileInputRef = useRef(null);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState("my-files");

  const [currentFolder, setCurrentFolder] = useState(null);

  const [breadcrumbs, setBreadcrumbs] = useState([
    {
      id: null,
      name: "My Repository",
    },
  ]);

  const [search, setSearch] = useState("");

  const [showFolderModal, setShowFolderModal] =
    useState(false);

  const [folderName, setFolderName] =
    useState("");

  const [uploading, setUploading] =
    useState(false);

  const [openMenu, setOpenMenu] =
    useState(null);

  /* ============================================================
     INITIAL LOAD
  ============================================================ */

  useEffect(() => {
    loadItems(null);
  }, []);

  /* ============================================================
     LOAD ITEMS
  ============================================================ */
  
    const INCOMING_FOLDER_ID = "mail-incoming";
    const OUTGOING_FOLDER_ID = "mail-outgoing";

    const isMailVirtualFolder = (folderId) =>
      folderId === INCOMING_FOLDER_ID ||
      folderId === OUTGOING_FOLDER_ID;

    const getVirtualFolders = () => [
      {
        id: INCOMING_FOLDER_ID,
        documentName: "Incoming Attachments",
        isFolder: true,
        isVirtualFolder: true,
      },
      {
        id: OUTGOING_FOLDER_ID,
        documentName: "Outgoing Attachments",
        isFolder: true,
        isVirtualFolder: true,
      },
    ];

    const loadItems = async (folderId) => {
      setLoading(true);

      try {
        if (isMailVirtualFolder(folderId)) {
          const direction =
            folderId === INCOMING_FOLDER_ID ? "incoming" : "outgoing";

          const response = await fetch(
            `${API_BASE_URL}/api/documents/repository/mail/${direction}`,
            { credentials: "include" }
          );

          if (!response.ok) {
            throw new Error(`Unable to load ${direction} attachments`);
          }

          const data = await response.json();

          setItems(
            (Array.isArray(data) ? data : []).map((attachment) => ({
              ...attachment,
              documentName: attachment.fileName,
              isFolder: false,
              isMailAttachment: true,
              mailDirection: direction,
            }))
          );

          return;
        }

        const url =
          folderId !== null
            ? `${API_BASE_URL}/api/documents/repository/folder/${folderId}`
            : `${API_BASE_URL}/api/documents/repository`;

        const response = await fetch(url, {
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Unable to load repository documents");
        }

        const data = await response.json();
        const repositoryItems = Array.isArray(data) ? data : [];

        console.log("Repository response:", data);
        console.log("Current folder ID:", folderId);
        console.log("Is root folder:", folderId === null);

        setItems(
          folderId === null
            ? [...getVirtualFolders(), ...repositoryItems]
            : repositoryItems
        );
      } catch (error) {
        console.error("Repository loading error:", error);

        // Keep the virtual folders visible at the root if the regular
        // repository endpoint fails.
        setItems(
          folderId === null ? getVirtualFolders() : []
        );

        alert(error.message || "Unable to load repository");
      } finally {
        setLoading(false);
      }
    };


  const loadMailAttachments = async (direction) => {
    setLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/documents/repository/mail/${direction}`,
        { credentials: "include" }
      );

      if (!response.ok) {
        throw new Error("Unable to load mail attachments");
      }

      const data = await response.json();
      setItems(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  /* ============================================================
     OPEN FOLDER
  ============================================================ */

  
  const openFolder = async (folder) => {
    if (!folder.isFolder) return;

    await loadItems(folder.id);

    setCurrentFolder(folder.id);

    setBreadcrumbs((prev) => [
      ...prev,
      {
        id: folder.id,
        name: folder.documentName,
      },
    ]);

    setSearch("");
    setOpenMenu(null);
  };


  /* ============================================================
     BREADCRUMB NAVIGATION
  ============================================================ */

  const navigateBreadcrumb = async (index) => {

    const target = breadcrumbs[index];

    await loadItems(target.id);

    setCurrentFolder(target.id);

    setBreadcrumbs(
      breadcrumbs.slice(
        0,
        index + 1
      )
    );

    setSearch("");
    setOpenMenu(null);
  };

  /* ============================================================
     UPLOAD
  ============================================================ */


    const handleUploadClick = () => {
      if (isMailVirtualFolder(currentFolder)) {
        alert("Uploads are not supported inside mail attachment folders.");
        return;
      }

      fileInputRef.current?.click();
    };


  const handleFileUpload = async (event) => {

    const files =
      Array.from(
        event.target.files || []
      );

    if (!files.length) {
      return;
    }

    setUploading(true);

    try {

      for (const file of files) {

        const formData =
          new FormData();

        formData.append(
          "file",
          file
        );

        if (currentFolder !== null) {

          formData.append(
            "parentId",
            currentFolder
          );

        }

        const response =
          await fetch(
            `${API_BASE_URL}/api/documents/repository/upload`,
            {
              method: "POST",
              body: formData,
              credentials: "include",
            }
          );

        if (!response.ok) {

          const message =
            await response.text();

          throw new Error(
            message ||
            `Failed to upload ${file.name}`
          );

        }

      }

      await loadItems(
        currentFolder
      );

    } catch (error) {

      console.error(error);

      alert(
        error.message ||
        "Unable to upload file"
      );

    } finally {

      setUploading(false);

      event.target.value = "";
    }

  };

  /* ============================================================
     CREATE FOLDER
  ============================================================ */

  const handleCreateFolder = async (event) => {

    event.preventDefault();

    const name =
      folderName.trim();

    if (!name) {
      return;
    }

    try {

      const response =
        await fetch(
          `${API_BASE_URL}/api/documents/repository/folder`,
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            credentials: "include",

            body: JSON.stringify({
              documentName: name,
              parentId:
                currentFolder,
            }),
          }
        );

      if (!response.ok) {

        const message =
          await response.text();

        throw new Error(
          message ||
          "Unable to create folder"
        );

      }

      setFolderName("");
      setShowFolderModal(false);

      await loadItems(
        currentFolder
      );

    } catch (error) {

      console.error(error);

      alert(
        error.message ||
        "Unable to create folder"
      );

    }

  };

  /* ============================================================
     DOWNLOAD
  ============================================================ */

  const handleDownload = async (item) => {

    setOpenMenu(null);

    if (item.isFolder) {
      return;
    }

    try {

      const response =
        await fetch(
          `${API_BASE_URL}/api/documents/repository/${item.id}/download`,
          {
            credentials: "include",
          }
        );

      if (!response.ok) {
        throw new Error(
          "Unable to download file"
        );
      }

      const blob =
        await response.blob();

      const url =
        window.URL.createObjectURL(
          blob
        );

      const link =
        document.createElement("a");

      link.href = url;

      link.download =
        item.fileName ||
        item.documentName;

      document.body.appendChild(
        link
      );

      link.click();

      link.remove();

      window.URL.revokeObjectURL(
        url
      );

    } catch (error) {

      console.error(error);

      alert(
        error.message ||
        "Unable to download file"
      );

    }

  };

  /* ============================================================
     DELETE
  ============================================================ */

  const handleDelete = async (item) => {

    setOpenMenu(null);

    const confirmed =
      window.confirm(
        item.isFolder
          ? `Delete folder "${item.documentName}" and its contents?`
          : `Delete "${item.documentName}"?`
      );

    if (!confirmed) {
      return;
    }

    try {

      const response =
        await fetch(
          `${API_BASE_URL}/api/documents/repository/${item.id}`,
          {
            method: "DELETE",
            credentials: "include",
          }
        );

      if (!response.ok) {

        const message =
          await response.text();

        throw new Error(
          message ||
          "Unable to delete"
        );

      }

      await loadItems(
        currentFolder
      );

    } catch (error) {

      console.error(error);

      alert(
        error.message ||
        "Unable to delete"
      );

    }

  };

  /* ============================================================
     FILE ICON
  ============================================================ */

  const getFileIcon = (item) => {

    if (item.isFolder) {

      return (
        <Folder
          size={42}
          strokeWidth={1.6}
        />
      );

    }

    const name = (
      item.fileName ||
      item.documentName ||
      ""
    ).toLowerCase();

    if (
      /\.(jpg|jpeg|png|gif|webp|svg)$/
        .test(name)
    ) {

      return (
        <FileImage
          size={42}
          strokeWidth={1.6}
        />
      );

    }

    if (
      /\.(xls|xlsx|csv)$/
        .test(name)
    ) {

      return (
        <FileSpreadsheet
          size={42}
          strokeWidth={1.6}
        />
      );

    }

    if (
      /\.(zip|rar|7z|tar|gz)$/
        .test(name)
    ) {

      return (
        <FileArchive
          size={42}
          strokeWidth={1.6}
        />
      );

    }

    if (
      /\.(mp4|avi|mov|mkv|webm)$/
        .test(name)
    ) {

      return (
        <FileVideo
          size={42}
          strokeWidth={1.6}
        />
      );

    }

    if (
      /\.(mp3|wav|ogg|m4a)$/
        .test(name)
    ) {

      return (
        <FileAudio
          size={42}
          strokeWidth={1.6}
        />
      );

    }

    if (
      /\.(pdf|doc|docx|txt)$/
        .test(name)
    ) {

      return (
        <FileText
          size={42}
          strokeWidth={1.6}
        />
      );

    }

    return (
      <File
        size={42}
        strokeWidth={1.6}
      />
    );

  };

  /* ============================================================
     FORMAT FILE SIZE
  ============================================================ */

  const formatFileSize = (bytes) => {

    if (
      bytes === null ||
      bytes === undefined
    ) {
      return "";
    }

    if (bytes === 0) {
      return "0 Bytes";
    }

    const units = [
      "Bytes",
      "KB",
      "MB",
      "GB",
      "TB",
    ];

    const index =
      Math.floor(
        Math.log(bytes) /
        Math.log(1024)
      );

    return `${parseFloat(
      (
        bytes /
        Math.pow(
          1024,
          index
        )
      ).toFixed(2)
    )} ${units[index]}`;

  };

  /* ============================================================
     FILTER
  ============================================================ */

  const filteredItems =
    items.filter(item =>
      (
        item.documentName ||
        item.fileName ||
        ""
      )
        .toLowerCase()
        .includes(
          search.toLowerCase()
        )
    );

  /* ============================================================
     RENDER
  ============================================================ */

  return (

    <div
      className={styles.container}
      onClick={() =>
        setOpenMenu(null)
      }
    >

      {/* ======================================================
          HEADER
      ====================================================== */}

      <div className={styles.header}>

        <div>

          <div className={styles.titleRow}>

            <Folder
              size={22}
            />

            <h2>
              My Repository
            </h2>

          </div>

          <p className={styles.subtitle}>
            Store and manage files used by your mail system.
          </p>

        </div>


        <div className={styles.headerActions}>

          <button
            type="button"
            className={styles.secondaryButton}
            onClick={(event) => {

              event.stopPropagation();

              setShowFolderModal(
                true
              );

            }}
          >

            <FolderPlus
              size={17}
            />

            New Folder

          </button>


          <button
            type="button"
            className={styles.primaryButton}
            onClick={(event) => {

              event.stopPropagation();

              handleUploadClick();

            }}
            disabled={uploading}
          >

            <Upload
              size={17}
            />

            {uploading
              ? "Uploading..."
              : "Upload Files"
            }

          </button>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            hidden
            onChange={
              handleFileUpload
            }
          />

        </div>

      </div>


      {/* ======================================================
          BREADCRUMB
      ====================================================== */}

      <div className={styles.breadcrumb}>

        {breadcrumbs.map(
          (crumb, index) => (

            <React.Fragment
              key={`${crumb.id}-${index}`}
            >

              {index > 0 && (
                <ChevronRight
                  size={14}
                  className={
                    styles.breadcrumbArrow
                  }
                />
              )}

              <button
                type="button"
                className={
                  index ===
                  breadcrumbs.length - 1
                    ? styles.currentBreadcrumb
                    : styles.breadcrumbButton
                }
                onClick={(event) => {

                  event.stopPropagation();

                  navigateBreadcrumb(
                    index
                  );

                }}
              >

                {index === 0 && (
                  <Home
                    size={14}
                  />
                )}

                {crumb.name}

              </button>

            </React.Fragment>

          )
        )}

      </div>


      {/* ======================================================
          TOOLBAR
      ====================================================== */}

      <div className={styles.toolbar}>

        <div className={styles.searchBox}>

          <Search
            size={16}
          />

          <input
            type="text"
            value={search}
            onChange={event =>
              setSearch(
                event.target.value
              )
            }
            placeholder="Search files and folders..."
          />

          {search && (

            <button
              type="button"
              className={
                styles.clearSearch
              }
              onClick={() =>
                setSearch("")
              }
            >

              <X size={14} />

            </button>

          )}

        </div>


        <span
          className={styles.itemCount}
        >

          {filteredItems.length}{" "}
          {filteredItems.length === 1
            ? "item"
            : "items"
          }

        </span>

      </div>


      {/* ======================================================
          CONTENT
      ====================================================== */}

      <div className={styles.content}>

        {loading ? (

          <div className={styles.loading}>
            Loading repository...
          </div>

        ) : filteredItems.length === 0 ? (

          <div className={styles.emptyState}>

            <div className={styles.emptyIcon}>

              <Folder
                size={40}
              />

            </div>

            <h3>

              {search
                ? "No matching files"
                : "Repository is empty"
              }

            </h3>

            <p>

              {search
                ? "Try another search term."
                : "Upload files or create a folder to get started."
              }

            </p>


            {!search && (

              <div
                className={
                  styles.emptyActions
                }
              >

                <button
                  type="button"
                  className={
                    styles.secondaryButton
                  }
                  onClick={() =>
                    setShowFolderModal(
                      true
                    )
                  }
                >

                  <FolderPlus
                    size={16}
                  />

                  New Folder

                </button>


                <button
                  type="button"
                  className={
                    styles.primaryButton
                  }
                  onClick={
                    handleUploadClick
                  }
                >

                  <Upload
                    size={16}
                  />

                  Upload Files

                </button>

              </div>

            )}

          </div>

        ) : (

          <div className={styles.grid}>

            {filteredItems.map(
              item => (

                <div
                  key={item.id}
                  className={styles.fileCard}
                  onDoubleClick={() =>
                    item.isFolder &&
                    openFolder(item)
                  }
                >

                  {/* ==================================================
                      ICON
                  ================================================== */}

                  <div
                    className={styles.fileIcon}
                    onClick={() => {

                      if (
                        item.isFolder
                      ) {

                        openFolder(
                          item
                        );

                      }

                    }}
                  >

                    {getFileIcon(item)}

                  </div>


                  {/* ==================================================
                      FILE INFO
                  ================================================== */}

                  <div
                    className={
                      styles.fileInfo
                    }
                  >

                    <div
                      className={
                        styles.fileName
                      }
                      title={item.documentName || item.fileName}
                    >

                      {item.documentName || item.fileName}

                    </div>

                    <div
                      className={
                        styles.fileMeta
                      }
                    >

                      {item.isFolder
                        ? "Folder"
                        : formatFileSize(
                            item.fileSize
                          )
                      }

                    </div>

                  </div>


                  {/* ==================================================
                      MENU
                  ================================================== */}

                  <div
                    className={
                      styles.cardMenu
                    }
                    onClick={event =>
                      event.stopPropagation()
                    }
                  >

                    <button
                      type="button"
                      className={
                        styles.menuButton
                      }
                      onClick={() =>
                        setOpenMenu(
                          openMenu === item.id
                            ? null
                            : item.id
                        )
                      }
                    >

                      <MoreVertical
                        size={17}
                      />

                    </button>


                    {openMenu === item.id && (

                      <div
                        className={
                          styles.dropdown
                        }
                      >

                        {!item.isFolder && (

                          <button
                            type="button"
                            onClick={() =>
                              handleDownload(
                                item
                              )
                            }
                          >

                            <Download
                              size={15}
                            />

                            Download

                          </button>

                        )}


                        <button
                          type="button"
                          className={
                            styles.deleteAction
                          }
                          onClick={() =>
                            handleDelete(
                              item
                            )
                          }
                        >

                          <Trash2
                            size={15}
                          />

                          Delete

                        </button>

                      </div>

                    )}

                  </div>

                </div>

              )
            )}

          </div>

        )}

      </div>


      {/* ======================================================
          CREATE FOLDER MODAL
      ====================================================== */}

      {showFolderModal && (

        <div
          className={
            styles.modalOverlay
          }
          onClick={() =>
            setShowFolderModal(
              false
            )
          }
        >

          <div
            className={styles.modal}
            onClick={event =>
              event.stopPropagation()
            }
          >

            <div
              className={
                styles.modalHeader
              }
            >

              <div>

                <h3>
                  Create Folder
                </h3>

                <p>
                  Create a folder in the current location.
                </p>

              </div>


              <button
                type="button"
                className={
                  styles.closeButton
                }
                onClick={() =>
                  setShowFolderModal(
                    false
                  )
                }
              >

                <X size={18} />

              </button>

            </div>


            <form
              onSubmit={
                handleCreateFolder
              }
            >

              <div
                className={
                  styles.formGroup
                }
              >

                <label>
                  Folder Name
                </label>

                <input
                  type="text"
                  value={folderName}
                  onChange={event =>
                    setFolderName(
                      event.target.value
                    )
                  }
                  placeholder="Enter folder name"
                  autoFocus
                />

              </div>


              <div
                className={
                  styles.modalActions
                }
              >

                <button
                  type="button"
                  className={
                    styles.cancelButton
                  }
                  onClick={() => {

                    setFolderName("");

                    setShowFolderModal(
                      false
                    );

                  }}
                >

                  Cancel

                </button>


                <button
                  type="submit"
                  className={
                    styles.primaryButton
                  }
                  disabled={
                    !folderName.trim()
                  }
                >

                  <FolderPlus
                    size={16}
                  />

                  Create Folder

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>

  );
}