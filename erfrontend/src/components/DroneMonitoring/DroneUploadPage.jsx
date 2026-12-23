import { useEffect, useRef, useState } from "react";
import {
  AlertCircle, Camera, CheckCircle2, CloudUpload, Film, Info, Video, X,
} from "lucide-react";
import { createSurvey, errorMessage, getLocations, getProjects, uploadFile } from "../../api/droneMonitoringApi";
import styles from "./DroneMonitoring.module.css";
import { sizeText, todayIso } from "./droneUtils";

const SURVEY_TYPES = ["Progress Survey", "Initial Survey", "Inspection Survey", "Final Survey"];
const VIDEO_EXTENSIONS = ["mp4", "mov", "avi"];
const PHOTO_EXTENSIONS = ["jpg", "jpeg", "png"];
const MAX_FILE_GB = 50; 

const EMPTY_FORM = { projectId: "", location: "", surveyDate: "", surveyType: SURVEY_TYPES[0], remarks: "" };
const fileKey = (f) => `${f.name}-${f.size}`;

/* Update Forms > Survey Media Upload. Viewing is in the project dashboard. */
export default function DroneUploadPage() {
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    getProjects()
      .then(setProjects)
      .catch((e) => setError(`Projects could not be loaded. ${errorMessage(e)}`));
  }, []);

  return (
    <div className={styles.page}>
      <div className={styles.heading}>
        <h2>Drone Videos Upload</h2>
      </div>
      <div className="innerPage">
        {error && <Notice type="error" text={error} />}
        <UploadForm projects={projects} />
      </div>
    </div>
  );
}

function Notice({ type, text }) {
  const Icon = { error: AlertCircle, success: CheckCircle2, info: Info }[type];
  return (
    <p className={`${styles.message} ${styles[type]}`} role={type === "error" ? "alert" : "status"}>
      <Icon size={18} /> <span>{text}</span>
    </p>
  );
}

function UploadForm({ projects }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [videos, setVideos] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [locations, setLocations] = useState([]);
  const [surveyId, setSurveyId] = useState(null); // set when a retry is pending
  const [progress, setProgress] = useState(null);
  const [fileState, setFileState] = useState({});
  const [message, setMessage] = useState(null);

  const busy = progress !== null;
  const locked = busy || surveyId !== null;
  const all = [...videos, ...photos];
  const totalBytes = all.reduce((n, f) => n + f.size, 0);
  const overall = progress ? Math.round(((progress.index - 1 + progress.percent / 100) / progress.total) * 100) : 0;

  // Suggest locations already used, so both survey dates get the same spelling.
  useEffect(() => {
    setLocations([]);
    if (!form.projectId) return undefined;
    let cancelled = false;
    getLocations(form.projectId)
      .then((list) => !cancelled && setLocations(list))
      .catch(() => {}); // only suggestions; typing still works
    return () => {
      cancelled = true;
    };
  }, [form.projectId]);

  const change = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const addFiles = (picked, extensions, setFiles) => {
    const good = [];
    const bad = [];
    picked.forEach((file) => {
      const extension = file.name.split(".").pop().toLowerCase();
      if (!extensions.includes(extension)) bad.push(`${file.name}: file type not allowed`);
      else if (file.size === 0) bad.push(`${file.name}: file is empty`);
      else if (file.size > MAX_FILE_GB * 1024 ** 3) bad.push(`${file.name}: larger than ${MAX_FILE_GB} GB`);
      else good.push(file);
    });
    setFiles((old) => [...old, ...good.filter((f) => !old.some((o) => fileKey(o) === fileKey(f)))]);
    setMessage(bad.length ? { type: "error", text: bad.join("\n") } : null);
  };

  const reset = () => {
    setForm(EMPTY_FORM);
    setVideos([]);
    setPhotos([]);
    setSurveyId(null);
    setFileState({});
    setMessage(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    const files = [...videos, ...photos];
    if (!form.location.trim()) {
      setMessage({ type: "error", text: "Enter the project location." });
      return;
    }
    if (!files.length) {
      setMessage({ type: "error", text: "Choose at least one video or photo." });
      return;
    }

    setMessage(null);
    setProgress({ name: "", index: 0, total: files.length, percent: 0 });
    const patch = (file, value) => setFileState((s) => ({ ...s, [fileKey(file)]: value }));
    let id = surveyId;
    const failed = [];
    try {
      if (id === null) {
        id = await createSurvey(form);
        setSurveyId(id);
      }
      // One file per request: if one fails, the others are still saved.
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        const show = (percent) => {
          setProgress({ name: file.name, index: i + 1, total: files.length, percent });
          patch(file, { state: "uploading", percent });
        };
        show(0);
        try {
          await uploadFile(id, file, show);
          patch(file, { state: "done", percent: 100 });
        } catch (err) {
          const reason = errorMessage(err);
          failed.push({ file, reason });
          patch(file, { state: "failed", reason });
        }
      }
      if (failed.length) {
        const stillFailed = (f) => failed.some((x) => x.file === f);
        setVideos((v) => v.filter(stillFailed));
        setPhotos((p) => p.filter(stillFailed));
        setMessage({
          type: "error",
          text: `${files.length - failed.length} of ${files.length} files uploaded. Select "Upload to project" to retry the rest.`,
        });
      } else {
        reset();
        setMessage({ type: "success", text: "Upload complete. Videos are being optimized and will appear in the project's Drone Survey." });
      }
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err) });
    } finally {
      setProgress(null);
    }
  };

  return (
    <form onSubmit={submit} className={styles.uploadForm}>
      <Notice type="info" text="Large drone videos are converted to 1080p after upload to save space. Keep this page open until the upload finishes." />

      <div className={styles.uploadGrid}>
        {/* Details */}
        <fieldset className={`${styles.card} ${styles.detailsCard}`} disabled={locked}>
          <legend className={styles.srOnly}>Survey details</legend>
          <header className={styles.cardHead}>
            <h3>Survey details</h3>
            <p>{surveyId !== null ? "Details are saved. Retry the remaining files." : "Tell us where and when the survey was flown."}</p>
          </header>
          <div className={styles.cardBody}>
            <label className={styles.field}>
              <span>Project name <em>*</em></span>
              <select name="projectId" value={form.projectId} onChange={change} required>
                <option value="">Select project</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            <label className={styles.field}>
              <span>Project location <em>*</em></span>
              <input
                name="location"
                value={form.location}
                onChange={change}
                placeholder="Enter location / chainage"
                list="drone-locations"
                maxLength={255}
                autoComplete="off"
                required
              />
              <datalist id="drone-locations">
                {locations.map((l) => <option key={l} value={l} />)}
              </datalist>
            </label>
            <div className={styles.two}>
              <label className={styles.field}>
                <span>Survey date <em>*</em></span>
                <input type="date" name="surveyDate" value={form.surveyDate} max={todayIso()} onChange={change} required />
              </label>
              <label className={styles.field}>
                <span>Survey type</span>
                <select name="surveyType" value={form.surveyType} onChange={change}>
                  {SURVEY_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
            </div>
            <label className={styles.field}>
              <span>Description / remarks</span>
              <textarea name="remarks" value={form.remarks} onChange={change} rows={5} placeholder="Enter survey details and remarks..." />
            </label>
          </div>
        </fieldset>

        {/* Media */}
        <div className={styles.mediaCol}>
          <MediaZone
            title="Drone videos"
            hint="MP4, MOV or AVI. You can add several files."
            button="Choose videos"
            icon={<Video size={26} />}
            extensions={VIDEO_EXTENSIONS}
            files={videos}
            setFiles={setVideos}
            addFiles={addFiles}
            fileState={fileState}
            disabled={busy}
          />
          <MediaZone
            title="Site photos"
            hint="JPG, JPEG or PNG. You can add several files."
            button="Choose photos"
            icon={<Camera size={26} />}
            photo
            extensions={PHOTO_EXTENSIONS}
            files={photos}
            setFiles={setPhotos}
            addFiles={addFiles}
            fileState={fileState}
            disabled={busy}
          />
        </div>
      </div>

      {message && <Notice type={message.type} text={message.text} />}

      <footer className={`${styles.card} ${styles.actionBar}`}>
        <div className={styles.summary} role="status">
          {busy ? (
            <>
              <strong>
                {progress.index ? `Uploading ${progress.index} of ${progress.total}` : "Saving details…"}
              </strong>
              {progress.index > 0 && <small>{progress.name} ({progress.percent}%)</small>}
              <div className={styles.bar}><div style={{ width: `${overall}%` }} /></div>
            </>
          ) : all.length ? (
            <>
              <strong>Ready to upload</strong>
              <small>
                {videos.length} {videos.length === 1 ? "video" : "videos"}, {photos.length} {photos.length === 1 ? "photo" : "photos"}, {sizeText(totalBytes)}
              </small>
            </>
          ) : (
            <small>Add videos or photos to continue.</small>
          )}
        </div>
        <button type="button" className={styles.secondary} onClick={reset} disabled={busy}>Reset</button>
        <button type="submit" className={styles.primary} disabled={busy}>
          <CloudUpload size={17} /> {busy ? "Uploading…" : "Upload to project"}
        </button>
      </footer>
    </form>
  );
}

function MediaZone({ title, hint, button, icon, photo, extensions, files, setFiles, addFiles, fileState, disabled }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);

  const drop = (e) => {
    e.preventDefault();
    setOver(false);
    if (!disabled) addFiles([...e.dataTransfer.files], extensions, setFiles);
  };

  return (
    <section className={`${styles.card} ${styles.zoneCard}`}>
      <header className={styles.cardHead}>
        <h3>{title}</h3>
        {files.length > 0 && <span className={styles.count}>{files.length}</span>}
      </header>
      <div className={styles.cardBody}>
        <div
          className={`${styles.drop} ${over ? styles.dropOver : ""}`}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={drop}
        >
          <span className={styles.dropIcon}>{icon}</span>
          <div className={styles.dropText}>
            <strong>Drag files here or choose them</strong>
            <small>{hint}</small>
          </div>
          <button type="button" className={styles.secondary} disabled={disabled} onClick={() => input.current.click()}>
            {button}
          </button>
          <input
            ref={input}
            type="file"
            hidden
            multiple
            accept={extensions.map((x) => `.${x}`).join(",")}
            onChange={(e) => {
              addFiles([...e.target.files], extensions, setFiles);
              e.target.value = ""; // lets the same file be picked again
            }}
          />
        </div>

        {files.length > 0 && (
          <ul className={styles.files}>
            {files.map((file) => {
              const st = fileState[fileKey(file)];
              return (
                <li key={fileKey(file)} className={st?.state === "failed" ? styles.fileFailed : ""}>
                  <Thumb file={file} photo={photo} />
                  <div className={styles.fileInfo}>
                    <span className={styles.fileName}>{file.name}</span>
                    <small>{sizeText(file.size)}</small>
                    {st?.state === "uploading" && <div className={styles.bar}><div style={{ width: `${st.percent}%` }} /></div>}
                    {st?.state === "failed" && <small className={styles.fileError}>{st.reason}</small>}
                  </div>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Remove ${file.name}`}
                    onClick={() => setFiles((old) => old.filter((f) => f !== file))}
                  >
                    <X size={16} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

function Thumb({ file, photo }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!photo) return undefined;
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file, photo]);
  return (
    <span className={styles.thumb}>
      {photo && url ? <img src={url} alt="" /> : <Film size={20} />}
    </span>
  );
}
