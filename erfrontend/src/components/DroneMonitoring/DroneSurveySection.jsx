import { useEffect, useRef, useState } from "react";
import {
  Camera, ChevronLeft, ChevronRight, Link2, Link2Off, MapPin,
  Pause, Play, RotateCcw, Video, VideoOff, X,
} from "lucide-react";
import { errorMessage, getLocations, getMedia, getSurveyDates, mediaUrl } from "../../api/droneMonitoringApi";
import styles from "./DroneMonitoring.module.css";
import { formatDate } from "./droneUtils";

const SPEEDS = [1, 2, 4];

/**
 * Project dashboard, right after Site Photos:
 *   <DroneSurveySection projectId={selectedProjectId} />
 * Without projectId a Project dropdown is shown (pass `projects` then).
 */
export default function DroneSurveySection({ projects = [], projectId: fixedProjectId = "" }) {
  const [pickedProject, setPickedProject] = useState("");
  const projectId = fixedProjectId ? String(fixedProjectId) : pickedProject;
  const [dates, setDates] = useState([]);
  const [locations, setLocations] = useState([]);
  const [date1, setDate1] = useState("");
  const [date2, setDate2] = useState("");
  const [location, setLocation] = useState("");
  const [error, setError] = useState("");
  const [speed, setSpeed] = useState(2);
  const [sync, setSync] = useState(true);

  const videoEls = useRef({ 1: null, 2: null });
  const syncRef = useRef(true);
  syncRef.current = sync;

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

  // Keeps the two videos playing together when "sync" is on.
  const mirror = (slot, type) => {
    if (!syncRef.current) return;
    const a = videoEls.current[slot];
    const b = videoEls.current[slot === 1 ? 2 : 1];
    if (!a || !b) return;
    if (type === "play" && b.paused) b.play().catch(() => {});
    if (type === "pause" && !a.ended && !b.paused) b.pause();
    if (type === "seek" && Math.abs(b.currentTime - a.currentTime) > 0.3) {
      b.currentTime = Math.min(a.currentTime, b.duration || a.currentTime);
    }
  };

  const each = (fn) => Object.values(videoEls.current).forEach((v) => v && fn(v));
  const dateOptions = dates.map((d) => <option key={d} value={d}>{formatDate(d)}</option>);
  const showBar = projectId && (date1 || date2);

  return (
    <div className={styles.page}>
      <div className={styles.sectionHead}>
        <span className={styles.sectionIcon}><Video size={20} /></span>
        <div>
          <h3>Drone Survey</h3>
          <p>Compare two survey dates side by side, with videos playing in step.</p>
        </div>
      </div>

      <section className={`${styles.card} ${styles.filters} ${fixedProjectId ? styles.filtersNoProject : ""}`}>
        {!fixedProjectId && (
          <label className={styles.field}>
            <span>Project</span>
            <select value={projectId} onChange={(e) => setPickedProject(e.target.value)}>
              <option value="">Select Project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        )}
        <label className={styles.field}>
          <span>Survey Date 1</span>
          <select value={date1} disabled={!dates.length} onChange={(e) => setDate1(e.target.value)}>
            <option value="">Select date</option>
            {dateOptions}
          </select>
        </label>
        <label className={styles.field}>
          <span>Survey Date 2</span>
          <select value={date2} disabled={!dates.length} onChange={(e) => setDate2(e.target.value)}>
            <option value="">Select date</option>
            {dateOptions}
          </select>
        </label>
        <label className={styles.field}>
          <span>Location</span>
          <select value={location} disabled={!locations.length} onChange={(e) => setLocation(e.target.value)}>
            <option value="">All locations</option>
            {locations.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </label>
      </section>

      {error && <p className={`${styles.message} ${styles.error}`} role="alert">{error}</p>}

      {showBar && (
        <div className={styles.syncBar} role="toolbar" aria-label="Video controls">
          <button type="button" className={styles.secondary} onClick={() => each((v) => v.play().catch(() => {}))}>
            <Play size={16} /> Play both
          </button>
          <button type="button" className={styles.secondary} onClick={() => each((v) => v.pause())}>
            <Pause size={16} /> Pause
          </button>
          <button type="button" className={styles.secondary} onClick={() => each((v) => { v.currentTime = 0; })}>
            <RotateCcw size={16} /> Restart
          </button>
          <div className={styles.speed} role="group" aria-label="Playback speed">
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={speed === s}
                className={speed === s ? styles.speedOn : ""}
                onClick={() => setSpeed(s)}
              >
                {s}x
              </button>
            ))}
          </div>
          <button
            type="button"
            className={`${styles.syncToggle} ${sync ? styles.syncOn : ""}`}
            aria-pressed={sync}
            onClick={() => setSync((v) => !v)}
          >
            {sync ? <Link2 size={16} /> : <Link2Off size={16} />} Keep videos in sync
          </button>
        </div>
      )}

      <div className={styles.compare}>
        {[[1, date1], [2, date2]].map(([slot, date]) => (
          <SurveyPanel
            key={slot}
            label={`Survey Date ${slot}`}
            projectId={projectId}
            date={date}
            location={location}
            speed={speed}
            register={(el) => { videoEls.current[slot] = el; }}
            onSync={(type) => mirror(slot, type)}
          />
        ))}
      </div>
    </div>
  );
}

function SurveyPanel({ label, projectId, date, location, speed, register, onSync }) {
  const [media, setMedia] = useState(null); // null = nothing loaded
  const [videoId, setVideoId] = useState(null);
  const [lightbox, setLightbox] = useState(null);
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
  const loading = projectId && date && !media && !error;

  let empty = null;
  if (!projectId) empty = ["Select a project", "Choose a project to see its survey dates."];
  else if (!date) empty = ["Select a survey date", "The video and site photos for that day appear here."];
  else if (media && !media.length) empty = ["No drone data", "Nothing was uploaded for this date and location."];
  else if (media && !videos.length) empty = ["No video for this survey", "Only site photos were uploaded."];

  return (
    <section className={`${styles.card} ${styles.panel}`}>
      <header className={styles.panelHead}>
        <div>
          <small>{label}</small>
          <strong>{date ? formatDate(date) : "Not selected"}</strong>
        </div>
        {video && <span className={styles.chip}>{video.surveyType}</span>}
      </header>

      <div className={styles.panelBody}>
        {error && <p className={`${styles.message} ${styles.error}`} role="alert">{error}</p>}
        {loading && <div className={`${styles.stage} ${styles.skeleton}`} aria-label="Loading" />}
        {empty && (
          <div className={`${styles.stage} ${styles.stageEmpty}`}>
            <Video size={34} />
            <strong>{empty[0]}</strong>
            <span>{empty[1]}</span>
          </div>
        )}
        {video && (
          <SurveyVideo key={video.mediaId} video={video} speed={speed} register={register} onSync={onSync} />
        )}

        {video && (
          <div className={styles.meta}>
            <span className={styles.metaPlace}><MapPin size={16} /> {video.location}</span>
            {video.compressStatus === "PROCESSING" && (
              <span className={styles.note}>Optimizing video. Playback may be slower for now.</span>
            )}
          </div>
        )}

        {videos.length > 1 && (
          <label className={styles.field}>
            <span>Videos ({videos.length})</span>
            <select value={videoId ?? ""} onChange={(e) => setVideoId(Number(e.target.value))}>
              {videos.map((v) => (
                <option key={v.mediaId} value={v.mediaId}>{v.location} – {v.originalName}</option>
              ))}
            </select>
          </label>
        )}

        {photos.length > 0 && (
          <div>
            <h4 className={styles.subTitle}><Camera size={16} /> Site Photos ({photos.length})</h4>
            <div className={styles.photos}>
              {photos.map((p, i) => (
                <button
                  key={p.mediaId}
                  type="button"
                  className={styles.photo}
                  title={`${p.location} – ${p.originalName}`}
                  onClick={() => setLightbox(i)}
                >
                  <img src={mediaUrl(p.mediaId)} alt={`${p.location} – ${p.originalName}`} loading="lazy" />
                </button>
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

      {lightbox !== null && photos[lightbox] && (
        <Lightbox photos={photos} index={lightbox} onChange={setLightbox} />
      )}
    </section>
  );
}

function SurveyVideo({ video, speed, register, onSync }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef(null);
  const url = mediaUrl(video.mediaId);

  useEffect(() => {
    if (ref.current) ref.current.playbackRate = speed;
  }, [speed]);

  if (failed) {
    return (
      <div className={`${styles.stage} ${styles.stageEmpty}`}>
        <VideoOff size={34} />
        <strong>This browser cannot play {video.originalName}</strong>
        <a href={url} target="_blank" rel="noreferrer">Open or download the file</a>
      </div>
    );
  }
  // muted: browsers block autoplay with sound.
  return (
    <video
      className={styles.stage}
      ref={(el) => { ref.current = el; register(el); }}
      src={url}
      controls
      autoPlay
      muted
      playsInline
      onPlay={() => onSync("play")}
      onPause={() => onSync("pause")}
      onSeeked={() => onSync("seek")}
      onLoadedMetadata={(e) => {
        // A file whose video codec is unsupported loads with no picture.
        if (!e.currentTarget.videoWidth) setFailed(true);
        e.currentTarget.playbackRate = speed;
      }}
      onError={() => setFailed(true)}
    />
  );
}

function Lightbox({ photos, index, onChange }) {
  const count = photos.length;
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onChange(null);
      if (e.key === "ArrowRight") onChange((index + 1) % count);
      if (e.key === "ArrowLeft") onChange((index - 1 + count) % count);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, count, onChange]);

  const photo = photos[index];
  const go = (step) => (e) => {
    e.stopPropagation();
    onChange((index + step + count) % count);
  };

  return (
    <div className={styles.lightbox} role="dialog" aria-modal="true" aria-label="Site photo" onClick={() => onChange(null)}>
      <button type="button" className={styles.lightClose} aria-label="Close" onClick={() => onChange(null)}>
        <X size={22} />
      </button>
      {count > 1 && (
        <button type="button" className={`${styles.lightNav} ${styles.lightPrev}`} aria-label="Previous photo" onClick={go(-1)}>
          <ChevronLeft size={26} />
        </button>
      )}
      <figure onClick={(e) => e.stopPropagation()}>
        <img src={mediaUrl(photo.mediaId)} alt={`${photo.location} – ${photo.originalName}`} />
        <figcaption>{photo.location} – {photo.originalName} ({index + 1} of {count})</figcaption>
      </figure>
      {count > 1 && (
        <button type="button" className={`${styles.lightNav} ${styles.lightNext}`} aria-label="Next photo" onClick={go(1)}>
          <ChevronRight size={26} />
        </button>
      )}
    </div>
  );
}
