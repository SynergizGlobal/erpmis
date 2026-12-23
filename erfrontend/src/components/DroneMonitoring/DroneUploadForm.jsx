import { useEffect, useRef, useState } from "react";
import { Image as ImageIcon, Video } from "lucide-react";
import { createSurvey, errorMessage, getLocations, uploadFile } from "../../api/droneMonitoringApi";
import styles from "./DroneMonitoring.module.css";

const SURVEY_TYPES = ["Progress Survey", "Initial Survey", "Inspection Survey", "Final Survey"];
const VIDEO_EXTENSIONS = ["mp4", "mov", "avi"];
const PHOTO_EXTENSIONS = ["jpg", "jpeg", "png"];
const MAX_FILE_MB = 2048; // keep equal to spring.servlet.multipart.max-file-size

const EMPTY_FORM = {
  projectId: "",
  location: "",
  surveyDate: "",
  surveyType: SURVEY_TYPES[0],
  remarks: "",
};

const today = () => {
  const d = new Date();
  const two = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};

const sizeText = (bytes) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

export default function DroneUploadForm({ projects }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [videos, setVideos] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [locations, setLocations] = useState([]);
  const [surveyId, setSurveyId] = useState(null); // set when a retry is pending
  const [progress, setProgress] = useState(null);
  const [message, setMessage] = useState(null);

  const busy = progress !== null;
  const locked = busy || surveyId !== null;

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
      else if (file.size > MAX_FILE_MB * 1024 * 1024) bad.push(`${file.name}: larger than ${MAX_FILE_MB} MB`);
      else good.push(file);
    });
    setFiles((old) => [
      ...old,
      ...good.filter((f) => !old.some((o) => o.name === f.name && o.size === f.size)),
    ]);
    setMessage(bad.length ? { type: "error", text: bad.join("\n") } : null);
  };

  const reset = () => {
    setForm(EMPTY_FORM);
    setVideos([]);
    setPhotos([]);
    setSurveyId(null);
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
        const show = (percent) =>
          setProgress({ name: file.name, index: i + 1, total: files.length, percent });
        show(0);
        try {
          await uploadFile(id, file, show);
        } catch (err) {
          failed.push({ file, reason: errorMessage(err) });
        }
      }
      if (failed.length) {
        const stillFailed = (f) => failed.some((x) => x.file === f);
        setVideos((v) => v.filter(stillFailed));
        setPhotos((p) => p.filter(stillFailed));
        setMessage({
          type: "error",
          text: [
            `${files.length - failed.length} of ${files.length} files uploaded. Click "Upload Drone Data" to retry the rest.`,
            ...failed.map((x) => `${x.file.name}: ${x.reason}`),
          ].join("\n"),
        });
      } else {
        reset();
        setMessage({ type: "success", text: "Drone data uploaded successfully." });
      }
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err) });
    } finally {
      setProgress(null);
    }
  };

  return (
    <form className={`${styles.card} ${styles.form}`} onSubmit={submit}>
      <h2>Drone Monitoring – Upload Details</h2>

      <fieldset disabled={locked}>
        <h3>Project Information</h3>
        <label>
          <span>Project Name <em>*</em></span>
          <select name="projectId" value={form.projectId} onChange={change} required>
            <option value="">Select Project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Project Location <em>*</em></span>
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
          <label>
            <span>Survey Date <em>*</em></span>
            <input type="date" name="surveyDate" value={form.surveyDate} max={today()} onChange={change} required />
          </label>
          <label>
            <span>Survey Type</span>
            <select name="surveyType" value={form.surveyType} onChange={change}>
              {SURVEY_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
        </div>
      </fieldset>

      <h3>Drone Video Upload</h3>
      <FilePicker
        title="Upload Drone Videos"
        hint="MP4, MOV, AVI (Multiple files)"
        button="Choose Videos"
        extensions={VIDEO_EXTENSIONS}
        files={videos}
        setFiles={setVideos}
        addFiles={addFiles}
        disabled={busy}
        icon={<Video size={24} />}
      />

      <h3>Project Site Photo Upload</h3>
      <FilePicker
        title="Upload Site Photos"
        hint="JPG, PNG, JPEG (Multiple files)"
        button="Choose Photos"
        extensions={PHOTO_EXTENSIONS}
        files={photos}
        setFiles={setPhotos}
        addFiles={addFiles}
        disabled={busy}
        icon={<ImageIcon size={24} />}
      />

      <fieldset disabled={locked}>
        <h3 id="drone-remarks-title">Description / Remarks</h3>
        <textarea
          name="remarks"
          aria-labelledby="drone-remarks-title"
          value={form.remarks}
          onChange={change}
          rows={2}
          placeholder="Enter survey details and remarks..."
        />
      </fieldset>

      {busy && (
        <div className={styles.progress} role="status">
          <span>
            {progress.index
              ? `Uploading ${progress.index} of ${progress.total}: ${progress.name} (${progress.percent}%)`
              : "Saving details…"}
          </span>
          <progress max="100" value={progress.percent} />
        </div>
      )}
      {message && (
        <p className={`${styles.message} ${styles[message.type]}`} role={message.type === "error" ? "alert" : "status"}>
          {message.text}
        </p>
      )}

      <div className={styles.actions}>
        <button type="button" onClick={reset} disabled={busy}>Reset</button>
        <button type="submit" className={styles.primary} disabled={busy}>
          {busy ? "Uploading…" : "Upload Drone Data"}
        </button>
      </div>
    </form>
  );
}

function FilePicker({ title, hint, button, extensions, files, setFiles, addFiles, disabled, icon }) {
  const input = useRef(null);

  const drop = (e) => {
    e.preventDefault();
    if (!disabled) addFiles([...e.dataTransfer.files], extensions, setFiles);
  };

  return (
    <div className={styles.drop} onDragOver={(e) => e.preventDefault()} onDrop={drop}>
      {icon}
      <strong>{title}</strong>
      <small>{hint}</small>
      <button type="button" disabled={disabled} onClick={() => input.current.click()}>{button}</button>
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
      {files.length > 0 && (
        <ul>
          {files.map((file) => (
            <li key={`${file.name}-${file.size}`}>
              <span>{file.name} ({sizeText(file.size)})</span>
              <button
                type="button"
                disabled={disabled}
                aria-label={`Remove ${file.name}`}
                onClick={() => setFiles((old) => old.filter((f) => f !== file))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
