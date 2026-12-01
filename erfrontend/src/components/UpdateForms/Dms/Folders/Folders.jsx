import React, { useEffect, useState, useRef, useCallback } from "react";
import styles from "./Folders.module.css";
import api from "../../../../api/axiosInstance";

import folderIcon from "../../../../assets/images/icons/folder.svg";
import pdfIcon from "../../../../assets/images/icons/pdf.svg";
import fileIcon from "../../../../assets/images/icons/file.svg";

const BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:8080";

const CORRESPONDENCE_FOLDER = {
  id: "__correspondence__",
  name: "Correspondence",
  isCorrespondence: true,
  subFolders: [
    { id: "__incoming__", name: "Incoming", isCorrespondenceType: "Incoming" },
    { id: "__outgoing__", name: "Outgoing", isCorrespondenceType: "Outgoing" },
  ],
};

export default function Folders() {
  const [project, setProject] = useState("");
  const [contract, setContract] = useState("");

  const [allFolders, setAllFolders] = useState([]);
  const [displayData, setDisplayData] = useState([]);
  const [rootFiles, setRootFiles] = useState([]);

  const [view, setView] = useState("folders");
  const [breadcrumb, setBreadcrumb] = useState([]);
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [currentType, setCurrentType] = useState(null);
  const [currentModule, setCurrentModule] = useState("dms");

  const [loading, setLoading] = useState(false);

  const [projects, setProjects] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [isFetchingContracts, setIsFetchingContracts] = useState(false);

  const [contextMenu, setContextMenu] = useState({
    visible: false,
    x: 0,
    y: 0,
    file: null,
  });

  const [detailsModal, setDetailsModal] = useState({
    visible: false,
    file: null,
  });

  const contextMenuRef = useRef(null);
  const modalRef = useRef(null);
  const abortControllerRef = useRef(null);
 
  /* ===========================================================
     HELPERS
  =========================================================== */

  const buildFolderTree = (list) => {
    const map = {};
    const roots = [];

    list.forEach((item) => {
      map[item.id] = {
        ...item,
        subFolders: [],
      };
    });

    list.forEach((item) => {
      if (item.parentId != null && map[item.parentId]) {
        map[item.parentId].subFolders.push(map[item.id]);
      } else {
        roots.push(map[item.id]);
      }
    });

    return roots;
  };

  const getChildrenFolders = (list, parentId) => {
    return list.filter((item) => item.parentId === parentId);
  };

  const getFileIcon = (fileType) => {
    if (!fileType) return fileIcon;
    return fileType.toLowerCase().includes("pdf") ? pdfIcon : fileIcon;
  };

  /* ===========================================================
     FETCH PROJECTS
  =========================================================== */

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const res = await api.get("/projects/get-project-name", {
          withCredentials: true,
        });
        setProjects(res.data || []);
      } catch (err) {
        console.error(err);
      }
    };

    fetchProjects();
  }, []);

  /* ===========================================================
     FETCH CONTRACTS
  =========================================================== */

  useEffect(() => {
    if (!project) {
      setContracts([]);
      setContract("");
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const fetchContracts = async () => {
      setIsFetchingContracts(true);
      abortControllerRef.current = new AbortController();

      try {
        const res = await api.get(
          `/api/documents/contracts-by-project?projectName=${encodeURIComponent(
            project
          )}`,
          {
            withCredentials: true,
            signal: abortControllerRef.current.signal,
          }
        );

        const formatted = (res.data || []).map((name, index) => ({
          id: index,
          name,
        }));

        setContracts(formatted);
        setContract("");
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error(err);
          setContracts([]);
        }
      } finally {
        setIsFetchingContracts(false);
      }
    };

    fetchContracts();

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [project]);

  /* ===========================================================
     CLOSE MENUS
  =========================================================== */

  useEffect(() => {
    const closeMenu = (e) => {
      if (
        contextMenuRef.current &&
        !contextMenuRef.current.contains(e.target)
      ) {
        setContextMenu({
          visible: false,
          x: 0,
          y: 0,
          file: null,
        });
      }
    };

    document.addEventListener("click", closeMenu);
    return () => document.removeEventListener("click", closeMenu);
  }, []);

  useEffect(() => {
    const closeEsc = (e) => {
      if (e.key === "Escape") {
        setDetailsModal({ visible: false, file: null });
        setContextMenu({ visible: false, x: 0, y: 0, file: null });
      }
    };

    document.addEventListener("keydown", closeEsc);
    return () => document.removeEventListener("keydown", closeEsc);
  }, []);

  /* ===========================================================
     LOAD ALL FOLDERS
  =========================================================== */

  const loadFolders = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/folders/get", {
        withCredentials: true,
      });

      const data = Array.isArray(res.data) ? res.data : [];
      setAllFolders(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFolders();
  }, [loadFolders]);

  /* ===========================================================
     ROOT FILES
  =========================================================== */

  const fetchRootFiles = useCallback(async () => {
    if (!project && !contract) return;

    try {
      const body = {
        projects: project ? [project] : [],
        contracts: contract ? [contract] : [],
      };

      const res = await api.post("/api/documents/root-files", body, {
        withCredentials: true,
      });

      const files = Array.isArray(res.data) ? res.data : [];

      const formatted = files.map((item) => ({
        ...item,
        id: item.id,
        name: item.fileName,
        fileName: item.fileName,
        fileType: item.fileType,
        revisionNo: item.revisionNo,
        filePath: item.filePath,
        isFile: true,
        isRootFile: true,
      }));

      setRootFiles(formatted);
    } catch (err) {
      console.error(err);
    }
  }, [project, contract]);

  /* ===========================================================
     FILTER CHANGE RESET
  =========================================================== */

  useEffect(() => {
    setDisplayData([]);
    setRootFiles([]);
    setView("folders");
    setBreadcrumb([]);
    setCurrentFolderId(null);
    setCurrentType(null);
    setCurrentModule("dms");

    if (project || contract) {
      fetchRootFiles();
    }
  }, [project, contract, fetchRootFiles]);

  /* ===========================================================
     HOME VIEW DATA
  =========================================================== */

  const getHomeData = useCallback(() => {
    if (!project && !contract) return [];

    const roots = buildFolderTree(allFolders);
    let items = [...roots];

    if (rootFiles.length > 0) {
      items = [...items, ...rootFiles];
    }

    items.push(CORRESPONDENCE_FOLDER);

    return items;
  }, [allFolders, rootFiles]);

  useEffect(() => {
    if (view === "folders") {
      setDisplayData(getHomeData());
    }
  }, [view, getHomeData]);

  /* ===========================================================
     LOAD CHILD FOLDERS + FILES
  =========================================================== */

  const loadFolderChildren = useCallback(
  async (folderId, folderName, pushBreadcrumb = true) => {
    setLoading(true);

    try {
      const children = getChildrenFolders(allFolders, folderId);

      const body = {
        projects: project ? [project] : [],
        contracts: contract ? [contract] : [],
      };

      let files = [];

      try {
        const res = await api.post(
          `/api/subfolders/files/${folderId}`,
          body,
          { withCredentials: true }
        );

        files = Array.isArray(res.data)
          ? res.data.map((item) => ({
              ...item,
              id: item.id,
              name: item.fileName,
              fileName: item.fileName,
              fileType: item.fileType,
              revisionNo: item.revisionNo,
              filePath: item.filePath,
              isFile: true,
            }))
          : [];
      } catch (err) {}

      setDisplayData([...children, ...files]);
      setView("subfolders");
      setCurrentFolderId(folderId);

      if (pushBreadcrumb) {
        setBreadcrumb((prev) => [
          ...prev,
          {
            id: folderId,
            name: folderName,
          },
        ]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  },
  [allFolders, project, contract]
);


  /* ===========================================================
     CORRESPONDENCE
  =========================================================== */

  const loadCorrespondenceFiles = useCallback(
    async (type, name) => {
      setLoading(true);

      try {
        const res = await api.post(
          `/api/correspondence/getFolderFiles?type=${type}`,
          {
            projects: project ? [project] : [],
            contracts: contract ? [contract] : [],
          },
          { withCredentials: true }
        );

        const files = Array.isArray(res.data) ? res.data : [];

        const seen = new Set();
        const formatted = files
          .map((item, index) => ({
            ...item,
            id: item.filePath || item.id || index,
            name: item.fileName,
            fileName: item.fileName,
            fileType: item.fileType,
            filePath: item.filePath,
            correspondenceType: type,
            isCorrespondenceFile: true, // ← mark as correspondence file
          }))
          .filter((item) => {
            const key = item.filePath || item.id;
            if (!key || seen.has(key)) return false;
            seen.add(key);
            return true;
          });

        setDisplayData(formatted);
        setView("files");
        setCurrentModule("correspondence"); // ← ensure module is set

        setBreadcrumb((prev) => [
          ...prev,
          {
            name,
          },
        ]);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    },
    [project, contract]
  );

  /* ===========================================================
     FILE VIEW URL
  =========================================================== */

  const getFileViewUrl = (file) => {
    if (file.isCorrespondenceFile && file.filePath) {
      return `${BASE_URL}/api/correspondence/files/${file.filePath}`;
    }
    return `${BASE_URL}/api/documents/download/${file.id}`;
  };

  const openFile = (file) => {
    const url = getFileViewUrl(file);
    window.open(url, "_blank");
  };

  /* ===========================================================
     CLICK
  =========================================================== */

  const handleClick = (item) => {
    const isFile =
      item.isFile ||
      (item.fileType &&
        !item.subFolders &&
        !item.isCorrespondence &&
        !item.isCorrespondenceType);

    if (isFile) {
      openFile(item);
      return;
    }

    if (item.isCorrespondence) {
      setDisplayData(item.subFolders);
      setView("subfolders");
      setCurrentModule("correspondence");
      setCurrentFolderId(item.id);
      setBreadcrumb([{ name: item.name, id: item.id }]);
      return;
    }

    if (item.isCorrespondenceType) {
      loadCorrespondenceFiles(item.isCorrespondenceType, item.name);
      return;
    }

    loadFolderChildren(item.id, item.name);
  };

  /* ===========================================================
     BACK
  =========================================================== */

  const goBack = async () => {
  // files -> folder
  if (view === "files") {
    const updated = [...breadcrumb];
    updated.pop();

    if (updated.length === 0) {
      setBreadcrumb([]);
      setView("folders");
      setDisplayData(getHomeData());
      return;
    }

    const parent = updated[updated.length - 1];
    setBreadcrumb(updated);

    if (parent.id === "__correspondence__") {
      setDisplayData(CORRESPONDENCE_FOLDER.subFolders);
      setView("subfolders");
      return;
    }

    await loadFolderChildren(parent.id, parent.name, false);
    return;
  }

  // subfolders -> parent/home
  if (view === "subfolders") {
    const updated = [...breadcrumb];
    updated.pop();

    if (updated.length === 0) {
      setBreadcrumb([]);
      setView("folders");
      setDisplayData(getHomeData());
      return;
    }

    const parent = updated[updated.length - 1];
    setBreadcrumb(updated);

    if (parent.id === "__correspondence__") {
      setDisplayData(CORRESPONDENCE_FOLDER.subFolders);
      return;
    }

    await loadFolderChildren(parent.id, parent.name, false);
  }
};

  const resetToFolders = () => {
    setView("folders");
    setBreadcrumb([]);
    setCurrentModule("dms");
    setDisplayData(getHomeData());
  };

  /* ===========================================================
     CONTEXT MENU
  =========================================================== */

  const handleContextMenu = (e, item) => {
    const isFile =
      item.isFile ||
      item.fileType ||
      view === "files";

    if (!isFile) return;

    e.preventDefault();

    setContextMenu({
      visible: true,
      x: e.pageX,
      y: e.pageY,
      file: item,
    });
  };

  const handleViewFile = () => {
    if (contextMenu.file) openFile(contextMenu.file);

    setContextMenu({
      visible: false,
      x: 0,
      y: 0,
      file: null,
    });
  };

  // ── FIXED: use correspondence URL for correspondence files ──
  const handleDownloadFile = async () => {
    const file = contextMenu.file;

    setContextMenu({
      visible: false,
      x: 0,
      y: 0,
      file: null,
    });

    if (!file) return;

    try {
      let res;

      if (file.isCorrespondenceFile && file.filePath) {
        // Correspondence files: download via the correspondence files endpoint
        res = await api.get(
          `/api/correspondence/files/${file.filePath}`,
          {
            responseType: "blob",
            withCredentials: true,
          }
        );
      } else {
        // Regular DMS files
        res = await api.get(
          `/api/documents/download/${file.id}`,
          {
            responseType: "blob",
            withCredentials: true,
          }
        );
      }

      const blob = new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = file.fileName || file.name;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
    }
  };
  // ───────────────────────────────────────────────────────────

  const handleFileDetails = () => {
    setDetailsModal({
      visible: true,
      file: contextMenu.file,
    });

    setContextMenu({
      visible: false,
      x: 0,
      y: 0,
      file: null,
    });
  };

  /* ===========================================================
     RENDER
  =========================================================== */

  return (
    <div className={styles.container}>
      <div className={styles.filterBar}>
        <select
          value={project}
          onChange={(e) => {
            setProject(e.target.value);
            setContract("");
          }}
          className={styles.select}
        >
          <option value="">Select Project</option>

          {projects.map((proj, index) => (
            <option
              key={proj.id || index}
              value={proj.name}
            >
              {proj.name}
            </option>
          ))}
        </select>

        <select
          value={contract}
          onChange={(e) => setContract(e.target.value)}
          className={styles.select}
          disabled={!project || isFetchingContracts}
        >
          <option value="">
            {!project
              ? "Select project first"
              : isFetchingContracts
              ? "Loading..."
              : "Select Contract"}
          </option>

          {contracts.map((item, index) => (
            <option
              key={item.id || index}
              value={item.name}
            >
              {item.name}
            </option>
          ))}
        </select>

        {(view === "subfolders" || view === "files") && (
          <button
            className={styles.backButton}
            onClick={goBack}
          >
            ← Back
          </button>
        )}
      </div>

      <div className={styles.breadcrumb}>
        <span
          className={styles.breadcrumbLink}
          onClick={resetToFolders}
        >
          Folders
        </span>

        {breadcrumb.map((item, index) => (
          <span key={index}> › {item.name}</span>
        ))}
      </div>

      {loading ? (
        <div className={styles.loading}>Loading...</div>
      ) : !project && !contract ? (
        <div className={styles.messageBox}>
          Please select Project / Contract
        </div>
      ) : displayData.length === 0 ? (
        <div className={styles.empty}>
          No Data Found
        </div>
      ) : (
        <div className={styles.grid}>
          {displayData.map((item, index) => {
            const isFile =
              item.isFile ||
              (item.fileType &&
                !item.subFolders &&
                !item.isCorrespondence &&
                !item.isCorrespondenceType);

            const icon = isFile
              ? getFileIcon(item.fileType)
              : folderIcon;

            const name = item.name || item.fileName;

            return (
              <div
                key={`${name}-${index}`}
                className={styles.card}
                onClick={() => handleClick(item)}
                onContextMenu={(e) =>
                  handleContextMenu(e, item)
                }
              >
                <img src={icon} alt="" />
                <p title={name}>{name}</p>

                {item.revisionNo && (
                  <small className={styles.revision}>
                    Rev: {item.revisionNo}
                  </small>
                )}
              </div>
            );
          })}
        </div>
      )}

      {contextMenu.visible && (
        <div
          ref={contextMenuRef}
          className={styles.contextMenu}
          style={{
            top: contextMenu.y,
            left: contextMenu.x,
            position: "absolute",
            zIndex: 1000,
          }}
        >
          <div
            className={styles.contextMenuItem}
            onClick={handleViewFile}
          >
            👁️ View File
          </div>

          <div
            className={styles.contextMenuItem}
            onClick={handleDownloadFile}
          >
            ⬇️ Download File
          </div>

          <div
            className={styles.contextMenuItem}
            onClick={handleFileDetails}
          >
            ℹ️ File Details
          </div>
        </div>
      )}

      {detailsModal.visible && detailsModal.file && (
        <div
          className={styles.modalOverlay}
          onClick={() =>
            setDetailsModal({
              visible: false,
              file: null,
            })
          }
        >
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
            ref={modalRef}
          >
            <div className={styles.modalHeader}>
              <h2>📄 File Details</h2>

              <button
                className={styles.closeButton}
                onClick={() =>
                  setDetailsModal({
                    visible: false,
                    file: null,
                  })
                }
              >
                ×
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.detailRow}>
                <span className={styles.detailLabel}>
                  File Name:
                </span>

                <span className={styles.detailValue}>
                  {detailsModal.file.fileName}
                </span>
              </div>

              <div className={styles.detailRow}>
                <span className={styles.detailLabel}>
                  File Type:
                </span>

                <span className={styles.detailValue}>
                  {detailsModal.file.fileType}
                </span>
              </div>

              {detailsModal.file.revisionNo && (
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>
                    Revision:
                  </span>

                  <span className={styles.detailValue}>
                    {detailsModal.file.revisionNo}
                  </span>
                </div>
              )}
            </div>

            <div className={styles.modalFooter}>
              <button
                className={styles.modalButton}
                onClick={() =>
                  setDetailsModal({
                    visible: false,
                    file: null,
                  })
                }
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}