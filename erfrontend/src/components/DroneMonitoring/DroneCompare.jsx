import { useEffect, useState } from "react";
import { errorMessage, getLocations, getMedia, getSurveyDates, mediaUrl } from "../../api/droneMonitoringApi";
import styles from "./DroneMonitoring.module.css";

const formatDate = (iso) => iso.split("-").reverse().join("-"); // DD-MM-YYYY

/** Same screen as MRVC: two survey dates side by side for one location. */
export default function DroneCompare({ projects }) {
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

  const project = projects.find((p) => String(p.id) === projectId);
  const dateOptions = dates.map((d) => (
    <option key={d} value={d}>{formatDate(d)}</option>
  ));

  return (
    <section className={styles.card}>
      <h2>{project ? `${project.name} – Drone Survey` : "Drone Survey"}</h2>

      <div className="filterRow">
        <div className="filterOptions">
          <label htmlFor="drone-project">Project</label>
          <select id="drone-project" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">Select Project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div className="filterOptions">
          <label htmlFor="drone-date-1">Survey Date 1</label>
          <select id="drone-date-1" value={date1} disabled={!dates.length} onChange={(e) => setDate1(e.target.value)}>
            <option value="">Select</option>
            {dateOptions}
          </select>
        </div>
        <div className="filterOptions">
          <label htmlFor="drone-date-2">Survey Date 2</label>
          <select id="drone-date-2" value={date2} disabled={!dates.length} onChange={(e) => setDate2(e.target.value)}>
            <option value="">Select</option>
            {dateOptions}
          </select>
        </div>
        <div className="filterOptions">
          <label htmlFor="drone-location">Location</label>
          <select id="drone-location" value={location} disabled={!locations.length} onChange={(e) => setLocation(e.target.value)}>
            <option value="">All Locations</option>
            {locations.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <p className={`${styles.message} ${styles.error}`} role="alert">{error}</p>}

      <div className={styles.compare}>
        <SurveyPanel label="Survey Date 1" projectId={projectId} date={date1} location={location} />
        <SurveyPanel label="Survey Date 2" projectId={projectId} date={date2} location={location} />
      </div>
    </section>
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

  return (
    <div className={styles.panel}>
      <h3>{date ? formatDate(date) : label}</h3>
      {error && <p className={`${styles.message} ${styles.error}`} role="alert">{error}</p>}
      {!date && <p className={styles.empty}>Select a date to see its video.</p>}
      {date && !media && !error && <p className={styles.empty}>Loading…</p>}
      {media && !media.length && (
        <p className={styles.empty}>No drone data for this date and location.</p>
      )}

      {videos.length > 1 && (
        <select
          aria-label={`${label} video`}
          value={videoId}
          onChange={(e) => setVideoId(Number(e.target.value))}
        >
          {videos.map((v) => (
            <option key={v.mediaId} value={v.mediaId}>{v.location} – {v.originalName}</option>
          ))}
        </select>
      )}
      {video && <SurveyVideo key={video.mediaId} video={video} />}

      {photos.length > 0 && (
        <div className={styles.photos}>
          {photos.map((p) => (
            <a key={p.mediaId} href={mediaUrl(p.mediaId)} target="_blank" rel="noreferrer">
              <img
                src={mediaUrl(p.mediaId)}
                alt={`${p.location} – ${p.originalName}`}
                title={`${p.location} – ${p.originalName}`}
                loading="lazy"
              />
            </a>
          ))}
        </div>
      )}
      {remarks.map((r) => <p key={r} className={styles.remarks}>{r}</p>)}
    </div>
  );
}

function SurveyVideo({ video }) {
  const [failed, setFailed] = useState(false);
  const url = mediaUrl(video.mediaId);

  if (failed) {
    return (
      <p className={styles.empty}>
        This browser cannot play {video.originalName}.{" "}
        <a href={url} target="_blank" rel="noreferrer">Open or download the file</a>
      </p>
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
