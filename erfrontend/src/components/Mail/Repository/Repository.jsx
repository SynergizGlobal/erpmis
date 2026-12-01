// Repository.jsx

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
  Upload,
  FolderPlus,
  Download,
  MoreVertical,
  Pencil,
  Trash2,
  ChevronRight,
  Home,
  Search,
  X,
} from "lucide-react";

import styles from "./Repository.module.css";
import { API_BASE_URL } from "../../../config";

export default function Repository() {

  // ============================================================
  // STATE
  // ============================================================

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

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

  const [activeMenu, setActiveMenu] =
    useState(null);

  const [showRenameModal, setShowRenameModal] =
    useState(false);

  const [renameItem, setRenameItem] =
    useState(null);

  const [renameValue, setRenameValue] =
    useState("");

  const [showDeleteModal, setShowDeleteModal] =
    useState(false);

  const [deleteItem, setDeleteItem] =
    useState(null);

  const fileInputRef = useRef(null);

  // ============================================================
  // LOAD ROOT
  // ============================================================

  useEffect(() => {
    loadItems(null);
  }, []);

  // ============================================================
  // LOAD ITEMS
  // ============================================================

  const loadItems = async (folderId) => {

    setLoading(true);

    try {

      const url = folderId
        ? `${API_BASE_URL}/api/documents/repository/folder/${folderId}`
        : `${API_BASE_URL}/api/documents/repository`;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Unable to load repository");
      }

      const data = await response.json();

      setItems(
        Array.isArray(data)
          ? data
          : []
      );

    } catch (error) {

      console.error(error);

      alert(
        error.message ||
        "Unable to load repository"
      );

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

    setActiveMenu(null);

    await loadItems(folder.id);

    setCurrentFolder(folder.id);

    setBreadcrumbs(prev => [
      ...prev,
      {
        id: folder.id,
        name: folder.documentName,
      },
    ]);
  };

  // ============================================================
  // BREADCRUMB NAVIGATION
  // ============================================================

  const navigateBreadcrumb = async (index) => {

    const target =
      breadcrumbs[index];

    setActiveMenu(null);

    await loadItems(target.id);

    setCurrentFolder(target.id);

    setBreadcrumbs(
      breadcrumbs.slice(
        0,
        index + 1
      )
    );
  };

  // ============================================================
  // CREATE FOLDER
  // ============================================================

  const handleCreateFolder = async (event) => {

    event.preventDefault();

    const name =
      folderName.trim();

    if (!name) {

      alert("Please enter folder name.");

      return;
    }

    try {

      const params =
        new URLSearchParams();

      params.append(
        "folderName",
        name
      );

      if (currentFolder !== null) {

        params.append(
          "parentId",
          currentFolder
        );
      }

      const response =
        await fetch(
          `${API_BASE_URL}/api/documents/repository/folder?${params.toString()}`,
          {
            method: "POST",
            credentials: "include",
          }
        );

      const text =
        await response.text();

      if (!response.ok) {

        throw new Error(
          text ||
          "Unable to create folder"
        );
      }

      const newFolder =
        JSON.parse(text);

      setItems(prev => [
        newFolder,
        ...prev,
      ]);

      setFolderName("");

      setShowFolderModal(false);

    } catch (error) {

      console.error(error);

      alert(
        error.message ||
        "Unable to create folder"
      );
    }
  };

  // ============================================================
  // OPEN FILE SELECTOR
  // ============================================================

  const openUploadDialog = () => {

    setActiveMenu(null);

    if (fileInputRef.current) {

      fileInputRef.current.click();
    }
  };

  // ============================================================
  // UPLOAD FILE
  // ============================================================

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
              credentials: "include",
              body: formData,
            }
          );

        const text =
          await response.text();

        if (!response.ok) {

          throw new Error(
            text ||
            `Unable to upload ${file.name}`
          );
        }

        const uploaded =
          JSON.parse(text);

        setItems(prev => [
          uploaded,
          ...prev,
        ]);
      }

    } catch (error) {

      console.error(error);

      alert(
        error.message ||
        "Unable to upload file"
      );

    } finally {

      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // ============================================================
  // DOWNLOAD
  // ============================================================

  const handleDownload = async (item) => {

    setActiveMenu(null);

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

        const text =
          await response.text();

        throw new Error(
          text ||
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
  // RENAME
  // ============================================================

  const openRename = (item) => {

    setActiveMenu(null);

    setRenameItem(item);

    setRenameValue(
      item.documentName || ""
    );

    setShowRenameModal(true);
  };

  const handleRename = async (event) => {

    event.preventDefault();

    const name =
      renameValue.trim();

    if (!name) {

      alert("Please enter a name.");

      return;
    }

    if (!renameItem) {
      return;
    }

    try {

      const params =
        new URLSearchParams();

      params.append(
        "newName",
        name
      );

      const response =
        await fetch(
          `${API_BASE_URL}/api/documents/repository/${renameItem.id}/rename?${params.toString()}`,
          {
            method: "PUT",
            credentials: "include",
          }
        );

      const text =
        await response.text();

      if (!response.ok) {

        throw new Error(
          text ||
          "Unable to rename item"
        );
      }

      const updated =
        JSON.parse(text);

      setItems(prev =>
        prev.map(item =>
          item.id === updated.id
            ? updated
            : item
        )
      );

      setShowRenameModal(false);

      setRenameItem(null);

      setRenameValue("");

    } catch (error) {

      console.error(error);

      alert(
        error.message ||
        "Unable to rename item"
      );
    }
  };

  // ============================================================
  // DELETE
  // ============================================================

  const openDelete = (item) => {

    setActiveMenu(null);

    setDeleteItem(item);

    setShowDeleteModal(true);
  };

  const handleDelete = async () => {

    if (!deleteItem) {
      return;
    }

    try {

      const response =
        await fetch(
          `${API_BASE_URL}/api/documents/repository/${deleteItem.id}`,
          {
            method: "DELETE",
            credentials: "include",
          }
        );

      const text =
        await response.text();

      if (!response.ok) {

        throw new Error(
          text ||
          "Unable to delete item"
        );
      }

      setItems(prev =>
        prev.filter(
          item =>
            item.id !==
            deleteItem.id
        )
      );

      setShowDeleteModal(false);

      setDeleteItem(null);

    } catch (error) {

      console.error(error);

      alert(
        error.message ||
        "Unable to delete item"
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
          size={42}
          strokeWidth={1.6}
        />
      );
    }

    const name =
      (
        item.fileName ||
        item.documentName ||
        ""
      ).toLowerCase();

    if (
      /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(name)
    ) {

      return (
        <FileImage
          size={42}
          strokeWidth={1.6}
        />
      );
    }

    if (
      /\.(xls|xlsx|csv)$/i.test(name)
    ) {

      return (
        <FileSpreadsheet
          size={42}
          strokeWidth={1.6}
        />
      );
    }

    if (
      /\.(zip|rar|7z|tar|gz)$/i.test(name)
    ) {

      return (
        <FileArchive
          size={42}
          strokeWidth={1.6}
        />
      );
    }

    if (
      /\.(mp4|avi|mov|mkv|webm)$/i.test(name)
    ) {

      return (
        <FileVideo
          size={42}
          strokeWidth={1.6}
        />
      );
    }

    if (
      /\.(mp3|wav|ogg|m4a)$/i.test(name)
    ) {

      return (
        <FileAudio
          size={42}
          strokeWidth={1.6}
        />
      );
    }

    if (
      /\.(pdf|doc|docx|txt)$/i.test(name)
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

  // ============================================================
  // FORMAT FILE SIZE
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

    return (
      `${parseFloat(
        (bytes /
          Math.pow(
            1024,
            index
          )
        ).toFixed(2)
      )} ${units[index]}`
    );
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
  // CLOSE MENU WHEN CLICKING OUTSIDE
  // ============================================================

  useEffect(() => {

    const handleOutsideClick = () => {
      setActiveMenu(null);
    };

    document.addEventListener(
      "click",
      handleOutsideClick
    );

    return () => {

      document.removeEventListener(
        "click",
        handleOutsideClick
      );

    };

  }, []);

  // ============================================================
  // RENDER
  // ============================================================

  return (

    <div className={styles.container}>

      {/* ======================================================
          HEADER
      ====================================================== */}

      <div className={styles.header}>

        <div>

          <div className={styles.titleRow}>

            <Folder
              size={25}
              strokeWidth={2}
            />

            <h2>
              My Repository
            </h2>

          </div>

          <p className={styles.subtitle}>
            Store and manage your documents and files
          </p>

        </div>


        <div className={styles.headerActions}>

          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() =>
              setShowFolderModal(true)
            }
          >

            <FolderPlus size={17} />

            New Folder

          </button>


          <button
            type="button"
            className={styles.primaryButton}
            onClick={openUploadDialog}
            disabled={uploading}
          >

            <Upload size={17} />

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
            onChange={handleFileUpload}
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
                  size={15}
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
                onClick={() =>
                  navigateBreadcrumb(index)
                }
              >

                {index === 0 && (
                  <Home size={15} />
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

          <Search size={17} />

          <input
            type="text"
            value={search}
            onChange={e =>
              setSearch(
                e.target.value
              )
            }
            placeholder="Search files and folders..."
          />

          {search && (

            <button
              type="button"
              className={styles.clearSearch}
              onClick={() =>
                setSearch("")
              }
            >

              <X size={15} />

            </button>

          )}

        </div>

        <div className={styles.itemCount}>

          {filteredItems.length}{" "}
          {filteredItems.length === 1
            ? "item"
            : "items"
          }

        </div>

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
                size={48}
                strokeWidth={1.3}
              />

            </div>

            <h3>
              {search
                ? "No matching items"
                : "This folder is empty"
              }
            </h3>

            <p>
              {search
                ? "Try a different search term."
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
                    setShowFolderModal(true)
                  }
                >

                  <FolderPlus size={16} />

                  New Folder

                </button>

                <button
                  type="button"
                  className={
                    styles.primaryButton
                  }
                  onClick={
                    openUploadDialog
                  }
                >

                  <Upload size={16} />

                  Upload Files

                </button>

              </div>

            )}

          </div>

        ) : (

          <div className={styles.grid}>

            {filteredItems.map(item => (

              <div
                key={item.id}
                className={
                  styles.fileCard
                }
                onDoubleClick={() => {

                  if (item.isFolder) {
                    openFolder(item);
                  }

                }}
              >

                <div
                  className={
                    styles.fileIcon
                  }
                  onClick={() => {

                    if (item.isFolder) {
                      openFolder(item);
                    }

                  }}
                >

                  {getFileIcon(item)}

                </div>


                <div
                  className={
                    styles.fileInfo
                  }
                >

                  <div
                    className={
                      styles.fileName
                    }
                    title={
                      item.documentName
                    }
                  >

                    {item.documentName}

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


                {/* =================================================
                    MENU
                ================================================= */}

                <div
                  className={
                    styles.cardMenu
                  }
                  onClick={e =>
                    e.stopPropagation()
                  }
                >

                  <button
                    type="button"
                    className={
                      styles.menuButton
                    }
                    onClick={e => {

                      e.stopPropagation();

                      setActiveMenu(
                        activeMenu ===
                        item.id
                          ? null
                          : item.id
                      );

                    }}
                  >

                    <MoreVertical
                      size={18}
                    />

                  </button>


                  {activeMenu ===
                    item.id && (

                    <div
                      className={
                        styles.dropdown
                      }
                      onClick={e =>
                        e.stopPropagation()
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
                        onClick={() =>
                          openRename(item)
                        }
                      >

                        <Pencil
                          size={15}
                        />

                        Rename

                      </button>


                      <button
                        type="button"
                        className={
                          styles.deleteAction
                        }
                        onClick={() =>
                          openDelete(item)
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

            ))}

          </div>

        )}

      </div>


      {/* ======================================================
          NEW FOLDER MODAL
      ====================================================== */}

      {showFolderModal && (

        <div
          className={
            styles.modalOverlay
          }
          onClick={() =>
            setShowFolderModal(false)
          }
        >

          <div
            className={styles.modal}
            onClick={e =>
              e.stopPropagation()
            }
          >

            <div
              className={
                styles.modalHeader
              }
            >

              <div>

                <h3>
                  New Folder
                </h3>

                <p>
                  Create a folder in{" "}
                  {
                    breadcrumbs[
                      breadcrumbs.length - 1
                    ]?.name
                  }
                </p>

              </div>

              <button
                type="button"
                className={
                  styles.closeButton
                }
                onClick={() =>
                  setShowFolderModal(false)
                }
              >

                <X size={19} />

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
                  onChange={e =>
                    setFolderName(
                      e.target.value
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
                  onClick={() =>
                    setShowFolderModal(false)
                  }
                >

                  Cancel

                </button>

                <button
                  type="submit"
                  className={
                    styles.primaryButton
                  }
                >

                  <FolderPlus size={16} />

                  Create Folder

                </button>

              </div>

            </form>

          </div>

        </div>

      )}


      {/* ======================================================
          RENAME MODAL
      ====================================================== */}

      {showRenameModal && (

        <div
          className={
            styles.modalOverlay
          }
          onClick={() =>
            setShowRenameModal(false)
          }
        >

          <div
            className={styles.modal}
            onClick={e =>
              e.stopPropagation()
            }
          >

            <div
              className={
                styles.modalHeader
              }
            >

              <div>

                <h3>
                  Rename
                </h3>

                <p>
                  Enter the new name
                </p>

              </div>

              <button
                type="button"
                className={
                  styles.closeButton
                }
                onClick={() =>
                  setShowRenameModal(false)
                }
              >

                <X size={19} />

              </button>

            </div>


            <form
              onSubmit={
                handleRename
              }
            >

              <div
                className={
                  styles.formGroup
                }
              >

                <label>
                  Name
                </label>

                <input
                  type="text"
                  value={renameValue}
                  onChange={e =>
                    setRenameValue(
                      e.target.value
                    )
                  }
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
                  onClick={() =>
                    setShowRenameModal(false)
                  }
                >

                  Cancel

                </button>

                <button
                  type="submit"
                  className={
                    styles.primaryButton
                  }
                >

                  <Pencil size={16} />

                  Rename

                </button>

              </div>

            </form>

          </div>

        </div>

      )}


      {/* ======================================================
          DELETE MODAL
      ====================================================== */}

      {showDeleteModal && (

        <div
          className={
            styles.modalOverlay
          }
          onClick={() =>
            setShowDeleteModal(false)
          }
        >

          <div
            className={styles.modal}
            onClick={e =>
              e.stopPropagation()
            }
          >

            <div
              className={
                styles.modalHeader
              }
            >

              <div>

                <h3>
                  Delete Item
                </h3>

                <p>
                  This action cannot be undone.
                </p>

              </div>

              <button
                type="button"
                className={
                  styles.closeButton
                }
                onClick={() =>
                  setShowDeleteModal(false)
                }
              >

                <X size={19} />

              </button>

            </div>


            <div
              className={
                styles.deleteMessage
              }
            >

              <Trash2
                size={34}
              />

              <p>

                Are you sure you want to
                delete{" "}

                <strong>
                  {
                    deleteItem?.documentName
                  }
                </strong>

                ?

              </p>

              {deleteItem?.isFolder && (

                <small>
                  Only empty folders can
                  be deleted.
                </small>

              )}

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
                onClick={() =>
                  setShowDeleteModal(false)
                }
              >

                Cancel

              </button>

              <button
                type="button"
                className={
                  styles.deleteButton
                }
                onClick={
                  handleDelete
                }
              >

                <Trash2 size={16} />

                Delete

              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}