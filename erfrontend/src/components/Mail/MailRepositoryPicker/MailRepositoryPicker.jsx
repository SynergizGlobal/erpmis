// MailRepositoryPicker.jsx

import React, { useEffect, useState } from "react";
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
  ChevronRight,
  Home,
  Check,
  Download,
} from "lucide-react";

import styles from "./MailRepositoryPicker.module.css";
import { API_BASE_URL } from "../../../config";

export default function MailRepositoryPicker({
  open,
  onClose,
  onSelect,
}) {

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const [currentFolder, setCurrentFolder] =
    useState(null);

  const [breadcrumbs, setBreadcrumbs] = useState([
    {
      id: null,
      name: "My Repository",
    },
  ]);

  const [search, setSearch] = useState("");

  const [selectedFiles, setSelectedFiles] =
    useState([]);

  // ============================================================
  // LOAD ROOT WHEN POPUP OPENS
  // ============================================================

  useEffect(() => {

    if (!open) {
      return;
    }

    setCurrentFolder(null);

    setBreadcrumbs([
      {
        id: null,
        name: "My Repository",
      },
    ]);

    setSearch("");

    setSelectedFiles([]);

    loadItems(null);

  }, [open]);

  // ============================================================
  // LOAD ITEMS
  // ============================================================

  const loadItems = async (folderId) => {

    setLoading(true);

    try {

      const url = folderId
        ? `${API_BASE_URL}/api/documents/repository/folder/${folderId}`
        : `${API_BASE_URL}/api/documents/repository`;

      const response = await fetch(url, {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(
          "Unable to load repository"
        );
      }

      const data = await response.json();

      setItems(
        Array.isArray(data)
          ? data
          : []
      );

    } catch (error) {

      console.error(error);

      setItems([]);

    } finally {

      setLoading(false);

    }
  };

  // ============================================================
  // OPEN FOLDER
  // ============================================================

  const openFolder = async (folder) => {

    if (!folder.isFolder) {
      return;
    }

    await loadItems(folder.id);

    setCurrentFolder(folder.id);

    setBreadcrumbs(prev => [
      ...prev,
      {
        id: folder.id,
        name: folder.documentName,
      },
    ]);

    setSearch("");

    setSelectedFiles([]);
  };

  // ============================================================
  // BREADCRUMB
  // ============================================================

  const navigateBreadcrumb = async (index) => {

    const target =
      breadcrumbs[index];

    await loadItems(target.id);

    setCurrentFolder(target.id);

    setBreadcrumbs(
      breadcrumbs.slice(
        0,
        index + 1
      )
    );

    setSearch("");

    setSelectedFiles([]);
  };

  // ============================================================
  // SELECT FILE
  // ============================================================

  const toggleFileSelection = (item) => {

    if (item.isFolder) {
      return;
    }

    setSelectedFiles(prev => {

      const exists =
        prev.some(
          file =>
            file.id === item.id
        );

      if (exists) {

        return prev.filter(
          file =>
            file.id !== item.id
        );

      }

      return [
        ...prev,
        item,
      ];

    });

  };

  // ============================================================
  // CHECK SELECTED
  // ============================================================

  const isSelected = (item) => {

    return selectedFiles.some(
      file =>
        file.id === item.id
    );

  };

  // ============================================================
  // ATTACH SELECTED
  // ============================================================

  const handleAttach = () => {

    if (!selectedFiles.length) {
      return;
    }

    if (onSelect) {

      onSelect(
        selectedFiles
      );
    }

    onClose();
  };

  // ============================================================
  // DOWNLOAD
  // ============================================================

  const handleDownload = async (
    event,
    item
  ) => {

    event.stopPropagation();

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

      document.body.appendChild(link);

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

  // ============================================================
  // FILE ICON
  // ============================================================

  const getFileIcon = (item) => {

    if (item.isFolder) {

      return (
        <Folder
          size={34}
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
      /\.(jpg|jpeg|png|gif|webp|svg)$/i
        .test(name)
    ) {

      return (
        <FileImage
          size={34}
          strokeWidth={1.6}
        />
      );

    }

    if (
      /\.(xls|xlsx|csv)$/i
        .test(name)
    ) {

      return (
        <FileSpreadsheet
          size={34}
          strokeWidth={1.6}
        />
      );

    }

    if (
      /\.(zip|rar|7z|tar|gz)$/i
        .test(name)
    ) {

      return (
        <FileArchive
          size={34}
          strokeWidth={1.6}
        />
      );

    }

    if (
      /\.(mp4|avi|mov|mkv|webm)$/i
        .test(name)
    ) {

      return (
        <FileVideo
          size={34}
          strokeWidth={1.6}
        />
      );

    }

    if (
      /\.(mp3|wav|ogg|m4a)$/i
        .test(name)
    ) {

      return (
        <FileAudio
          size={34}
          strokeWidth={1.6}
        />
      );

    }

    if (
      /\.(pdf|doc|docx|txt)$/i
        .test(name)
    ) {

      return (
        <FileText
          size={34}
          strokeWidth={1.6}
        />
      );

    }

    return (
      <File
        size={34}
        strokeWidth={1.6}
      />
    );

  };

  // ============================================================
  // FORMAT SIZE
  // ============================================================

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

  // ============================================================
  // SEARCH
  // ============================================================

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

  // ============================================================
  // DON'T RENDER WHEN CLOSED
  // ============================================================

  if (!open) {
    return null;
  }

  // ============================================================
  // RENDER
  // ============================================================

  return (

    <div
      className={styles.overlay}
      onClick={onClose}
    >

      <div
        className={styles.modal}
        onClick={event =>
          event.stopPropagation()
        }
      >

        {/* ==================================================
            HEADER
        ================================================== */}

        <div className={styles.header}>

          <div>

            <div className={styles.titleRow}>

              <Folder
                size={21}
              />

              <h3>
                Attach from Repository
              </h3>

            </div>

            <p>
              Select files from your repository
            </p>

          </div>

          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
          >

            <X size={20} />

          </button>

        </div>


        {/* ==================================================
            BREADCRUMB
        ================================================== */}

        <div className={styles.breadcrumb}>

          {breadcrumbs.map(
            (crumb, index) => (

              <React.Fragment
                key={`${crumb.id}-${index}`}
              >

                {index > 0 && (

                  <ChevronRight
                    size={14}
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
                  onClick={() =>
                    navigateBreadcrumb(
                      index
                    )
                  }
                >

                  {index === 0 && (
                    <Home size={14} />
                  )}

                  {crumb.name}

                </button>

              </React.Fragment>

            )
          )}

        </div>


        {/* ==================================================
            SEARCH
        ================================================== */}

        <div className={styles.searchBox}>

          <Search size={16} />

          <input
            type="text"
            value={search}
            onChange={event =>
              setSearch(
                event.target.value
              )
            }
            placeholder="Search files..."
          />

          {search && (

            <button
              type="button"
              onClick={() =>
                setSearch("")
              }
            >

              <X size={14} />

            </button>

          )}

        </div>


        {/* ==================================================
            CONTENT
        ================================================== */}

        <div className={styles.content}>

          {loading ? (

            <div className={styles.loading}>

              Loading repository...

            </div>

          ) : filteredItems.length === 0 ? (

            <div className={styles.empty}>

              <Folder
                size={42}
              />

              <strong>
                {search
                  ? "No matching files"
                  : "This folder is empty"
                }
              </strong>

              <span>
                {search
                  ? "Try another search term."
                  : "There are no files available here."
                }
              </span>

            </div>

          ) : (

            <div className={styles.grid}>

              {filteredItems.map(item => (

                <div
                  key={item.id}
                  className={`
                    ${styles.item}
                    ${
                      isSelected(item)
                        ? styles.selected
                        : ""
                    }
                  `}
                  onDoubleClick={() => {

                    if (
                      item.isFolder
                    ) {

                      openFolder(item);

                    }

                  }}
                  onClick={() => {

                    if (
                      !item.isFolder
                    ) {

                      toggleFileSelection(
                        item
                      );

                    }

                  }}
                >

                  {/* SELECTION */}

                  {!item.isFolder && (
                    <div
                      className={
                        styles.checkbox
                      }
                    >

                      {isSelected(item) && (
                        <Check
                          size={13}
                        />
                      )}

                    </div>
                  )}


                  <div
                    className={
                      styles.icon
                    }
                    onClick={event => {

                      event.stopPropagation();

                      if (
                        item.isFolder
                      ) {

                        openFolder(item);

                      } else {

                        toggleFileSelection(
                          item
                        );

                      }

                    }}
                  >

                    {getFileIcon(item)}

                  </div>


                  <div
                    className={
                      styles.itemInfo
                    }
                  >

                    <div
                      className={
                        styles.itemName
                      }
                      title={
                        item.documentName
                      }
                    >

                      {item.documentName}

                    </div>

                    <div
                      className={
                        styles.itemMeta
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


                  {!item.isFolder && (

                    <button
                      type="button"
                      className={
                        styles.downloadButton
                      }
                      title="Download"
                      onClick={event =>
                        handleDownload(
                          event,
                          item
                        )
                      }
                    >

                      <Download
                        size={15}
                      />

                    </button>

                  )}

                </div>

              ))}

            </div>

          )}

        </div>


        {/* ==================================================
            FOOTER
        ================================================== */}

        <div className={styles.footer}>

          <span>

            {selectedFiles.length
              ? `${selectedFiles.length} file${
                  selectedFiles.length > 1
                    ? "s"
                    : ""
                } selected`
              : "Select one or more files"
            }

          </span>


          <div className={styles.footerActions}>

            <button
              type="button"
              className={
                styles.cancelButton
              }
              onClick={onClose}
            >

              Cancel

            </button>

            <button
              type="button"
              className={
                styles.attachButton
              }
              disabled={
                selectedFiles.length === 0
              }
              onClick={
                handleAttach
              }
            >

              <Check size={16} />

              Attach{" "}
              {selectedFiles.length > 0
                ? `(${selectedFiles.length})`
                : ""
              }

            </button>

          </div>

        </div>

      </div>

    </div>

  );
}