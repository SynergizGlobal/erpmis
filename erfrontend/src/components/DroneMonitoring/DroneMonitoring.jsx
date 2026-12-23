import { useEffect, useRef, useState } from "react";
import { Camera, CloudUpload, Image as ImageIcon, MapPin, Video, VideoOff, X } from "lucide-react";
import {
  createSurvey,
  errorMessage,
  getLocations,
  getMedia,
  getProjects,
  getSurveyDates,
  mediaUrl,
  uploadFile,
} from "../../api/droneMonitoringApi";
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

const formatDate = (iso) => iso.split("-").reverse().join("-"); // DD-MM-YYYY

/* ------------------------------- Page ------------------------------- */

export default function DroneMonitoring() {
  const [tab, setTab] = useState("view");
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    getProjects()
      .then(setProjects)
      .catch((e) => setError(`Projects could not be loaded. ${errorMessage(e)}`));
  }, []);

  const tabButton = (name, icon, label) => (
    <button
      type="button"
      className={`${styles.tab} ${tab === name ? styles.activeTab : ""}`}
      aria-pressed={tab === name}
      onClick={() => setTab(name)}
    >
      {icon} {label}
    </button>
  );

  return (
	<div className={styles.page}>
	  <div className={styles.heading}>
	    <h2>Drone Monitoring</h2>
	  </div>

	  <div className="innerPage">
        <div className={styles.tabs}>
          {tabButton("view", <Video size={17} />, "Drone Survey")}
          {tabButton("upload", <CloudUpload size={17} />, "Upload Details")}
        </div>

        <Message type="error" text={error} />

        {/* The form stays mounted so switching tabs does not lose an upload. */}
        {tab === "view" && <SurveyView projects={projects} />}
        <div hidden={tab !== "upload"}>
          <UploadForm projects={projects} />
        </div>
      </div>
    </div>
  );
}

function Message({ type, text }) {
  if (!text) return null;
  return (
    <p className={`${styles.message} ${styles[type]}`} role={type === "error" ? "alert" : "status"}>
      {text}
    </p>
  );
}

/* ---------------------- Drone Survey (compare) ---------------------- */

function SurveyView({ projects }) {
  const [projectId, setProjectId] = useState("");
  const [dates, setDates] = useState([]);
  const [locations, setLocations] = useState([]);
  const [date1, setDate1] = useState("");
  const [date2, setDate2] = useState("");
  const [location, setLocation] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setDates([]);
    setLocations([]);
    setDate1("");
    setDate2("");
    setLocation("");
    setError("");
    if (!projectId) return undefined;

    let cancelled = false;
    Promise.all([getSurveyDates(projectId), getLocations(projectId)])
      .then(([newDates, newLocations]) => {
        if (cancelled) return;
        setDates(newDates);
        setLocations(newLocations);
      })
      .catch((e) => !cancelled && setError(errorMessage(e)));
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const dateOptions = dates.map((d) => (
    <option key={d} value={d}>{formatDate(d)}</option>
  ));

  return (
    <>
      <section className={`${styles.card} ${styles.filters}`}>
        <label className={styles.field}>
          <span>Project</span>
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">Select Project</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label className={styles.field}>
          <span>Survey Date 1</span>
          <select value={date1} disabled={!dates.length} onChange={(e) => setDate1(e.target.value)}>
            <option value="">Select</option>
            {dateOptions}
          </select>
        </label>
        <label className={styles.field}>
          <span>Survey Date 2</span>
          <select value={date2} disabled={!dates.length} onChange={(e) => setDate2(e.target.value)}>
            <option value="">Select</option>
            {dateOptions}
          </select>
        </label>
        <label className={styles.field}>
          <span>Location</span>
          <select value={location} disabled={!locations.length} onChange={(e) => setLocation(e.target.value)}>
            <option value="">All Locations</option>
            {locations.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </label>
      </section>

      <Message type="error" text={error} />

      <div className={styles.compare}>
        <SurveyPanel label="Survey Date 1" projectId={projectId} date={date1} location={location} />
        <SurveyPanel label="Survey Date 2" projectId={projectId} date={date2} location={location} />
      </div>
    </>
  );
}

function SurveyPanel({ label, projectId, date, location }) {
  const [media, setMedia] = useState(null); // null = nothing loaded
  const [videoId, setVideoId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setMedia(null);
    setError("");
    if (!projectId || !date) return undefined;

    let cancelled = false;
    getMedia(projectId, date, location)
      .then((items) => {
        if (cancelled) return;
        setMedia(items);
        setVideoId(items.find((m) => m.mediaType === "VIDEO")?.mediaId ?? null);
      })
      .catch((e) => !cancelled && setError(errorMessage(e)));
    return () => {
      cancelled = true;
    };
  }, [projectId, date, location]);

  const videos = (media || []).filter((m) => m.mediaType === "VIDEO");
  const photos = (media || []).filter((m) => m.mediaType === "PHOTO");
  const video = videos.find((v) => v.mediaId === videoId);
  const remarks = [...new Set((media || []).map((m) => m.remarks).filter(Boolean))];

  let emptyText = "";
  if (!projectId) emptyText = "Select a project and survey date";
  else if (!date) emptyText = "Select a survey date";
  else if (!media && !error) emptyText = "Loading…";
  else if (media && !media.length) emptyText = "No drone data for this date and location";
  else if (media && !videos.length) emptyText = "No video for this survey";

  return (
    <section className={`${styles.card} ${styles.panel}`}>
      <header className={styles.panelHead}>
        <span>{label}</span>
        {date && <strong>{formatDate(date)}</strong>}
      </header>

      <div className={styles.panelBody}>
        <Message type="error" text={error} />
        {emptyText && (
          <div className={styles.empty}>
            <Video size={30} />
            <span>{emptyText}</span>
          </div>
        )}
        {video && <SurveyVideo key={video.mediaId} video={video} />}
        {video && (
          <p className={styles.caption}>
            <MapPin size={15} /> {video.location} <span className={styles.badge}>{video.surveyType}</span>
          </p>
        )}

        {videos.length > 1 && (
          <label className={styles.field}>
            <span>Videos ({videos.length})</span>
            <select value={videoId} onChange={(e) => setVideoId(Number(e.target.value))}>
              {videos.map((v) => (
                <option key={v.mediaId} value={v.mediaId}>{v.location} – {v.originalName}</option>
              ))}
            </select>
          </label>
        )}

        {photos.length > 0 && (
          <div>
            <h4 className={styles.subTitle}>Site Photos ({photos.length})</h4>
            <div className={styles.photos}>
              {photos.map((p) => (
                <a key={p.mediaId} href={mediaUrl(p.mediaId)} target="_blank" rel="noreferrer" title={`${p.location} – ${p.originalName}`}>
                  <img src={mediaUrl(p.mediaId)} alt={`${p.location} – ${p.originalName}`} loading="lazy" />
                </a>
              ))}
            </div>
          </div>
        )}

        {remarks.length > 0 && (
          <div>
            <h4 className={styles.subTitle}>Remarks</h4>
            {remarks.map((r) => <p key={r} className={styles.remarks}>{r}</p>)}
          </div>
        )}
      </div>
    </section>
  );
}

function SurveyVideo({ video }) {
  const [failed, setFailed] = useState(false);
  const url = mediaUrl(video.mediaId);

  if (failed) {
    return (
      <div className={styles.empty}>
        <VideoOff size={30} />
        <span>This browser cannot play {video.originalName}.</span>
        <a href={url} target="_blank" rel="noreferrer">Open or download the file</a>
      </div>
    );
  }
  // muted: browsers block autoplay with sound. 2x speed is the same as MRVC.
  return (
    <video
      src={url}
      controls
      autoPlay
      muted
      playsInline
      onLoadedMetadata={(e) => {
        // A file whose video codec is unsupported loads with no picture.
        if (!e.currentTarget.videoWidth) setFailed(true);
        e.currentTarget.playbackRate = 2;
      }}
      onError={() => setFailed(true)}
    />
  );
}

/* -------------------------- Upload Details -------------------------- */

function UploadForm({ projects }) {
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
    <form className={styles.card} onSubmit={submit}>
      <header className={styles.formHead}>Drone Monitoring – Upload Details</header>

      <div className={styles.formGrid}>
        <fieldset className={styles.column} disabled={locked}>
          <h3 className={styles.title}>Project Information</h3>
          <label className={styles.field}>
            <span>Project Name <em>*</em></span>
            <select name="projectId" value={form.projectId} onChange={change} required>
              <option value="">Select Project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label className={styles.field}>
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
            <label className={styles.field}>
              <span>Survey Date <em>*</em></span>
              <input type="date" name="surveyDate" value={form.surveyDate} max={today()} onChange={change} required />
            </label>
            <label className={styles.field}>
              <span>Survey Type</span>
              <select name="surveyType" value={form.surveyType} onChange={change}>
                {SURVEY_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
          </div>
          <label className={styles.field}>
            <span>Description / Remarks</span>
            <textarea name="remarks" value={form.remarks} onChange={change} rows={5} placeholder="Enter survey details and remarks..." />
          </label>
        </fieldset>

        <div className={styles.column}>
          <h3 className={styles.title}>Drone Video Upload</h3>
          <FilePicker
            title="Upload Drone Videos"
            hint="MP4, MOV, AVI (Multiple files)"
            button="Choose Videos"
            icon={<Video size={28} />}
            fileIcon={<Video size={16} />}
            extensions={VIDEO_EXTENSIONS}
            files={videos}
            setFiles={setVideos}
            addFiles={addFiles}
            disabled={busy}
          />
          <h3 className={styles.title}>Project Site Photo Upload</h3>
          <FilePicker
            title="Upload Site Photos"
            hint="JPG, PNG, JPEG (Multiple files)"
            button="Choose Photos"
            icon={<Camera size={28} />}
            fileIcon={<ImageIcon size={16} />}
            extensions={PHOTO_EXTENSIONS}
            files={photos}
            setFiles={setPhotos}
            addFiles={addFiles}
            disabled={busy}
          />
        </div>
      </div>

      <footer className={styles.formFoot}>
        <div className={styles.status}>
          {busy && (
            <div role="status">
              <span>
                {progress.index
                  ? `Uploading ${progress.index} of ${progress.total}: ${progress.name} (${progress.percent}%)`
                  : "Saving details…"}
              </span>
              <div className={styles.bar}><div style={{ width: `${progress.percent}%` }} /></div>
            </div>
          )}
          {message && <Message type={message.type} text={message.text} />}
        </div>
        <button type="button" className={styles.secondary} onClick={reset} disabled={busy}>Reset</button>
        <button type="submit" className={styles.primary} disabled={busy}>
          <CloudUpload size={17} /> {busy ? "Uploading…" : "Upload Drone Data"}
        </button>
      </footer>
    </form>
  );
}

function FilePicker({ title, hint, button, icon, fileIcon, extensions, files, setFiles, addFiles, disabled }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);

  const drop = (e) => {
    e.preventDefault();
    setOver(false);
    if (!disabled) addFiles([...e.dataTransfer.files], extensions, setFiles);
  };

  return (
    <div>
      <div
        className={`${styles.drop} ${over ? styles.dropOver : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        {icon}
        <div className={styles.dropText}>
          <strong>{title}</strong>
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
          {files.map((file) => (
            <li key={`${file.name}-${file.size}`}>
              {fileIcon}
              <span>{file.name}</span>
              <small>{sizeText(file.size)}</small>
              <button
                type="button"
                disabled={disabled}
                aria-label={`Remove ${file.name}`}
                onClick={() => setFiles((old) => old.filter((f) => f !== file))}
              >
                <X size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
