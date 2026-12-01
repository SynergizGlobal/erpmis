import React, { useEffect, useState } from "react";
import styles from "./MyProfile.module.css";

export default function MyProfile() {
  const [user, setUser] = useState({});
  const [time, setTime] = useState(new Date());
  const [location, setLocation] = useState(null);

  /* CLOCK */
  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  /* USER */
  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (stored) {
      setUser(JSON.parse(stored));
    }
  }, []);

  /* LOCATION */
  useEffect(() => {
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
        )
          .then((res) => res.json())
          .then((data) => {
            setLocation({
              lat,
              lng,
              name: data.display_name,
            });
          });
      },
      () => {
        setLocation({ name: "Location permission denied" });
      }
    );
  }, []);

  const openMap = () => {
    if (location?.lat) {
      window.open(
        `https://www.google.com/maps?q=${location.lat},${location.lng}`,
        "_blank"
      );
    }
  };

  return (
    <div className={styles.page}>

      {/* HEADER CARD */}
      <div className={styles.headerCard}>
	  <div className={styles.avatarFrame}>
	    <div className={styles.avatarRing}>
	      <img
	        src={user.profileImage || "https://ui-avatars.com/api/?name=" + (user.userName || "User")}
	        alt="Profile"
	        className={styles.avatarImg}
	      />
	    </div>

	    <div className={styles.statusDot}></div>
	  </div>

        <div className={styles.headerInfo}>
          <h2>{user.userName || "User"}</h2>
          <p>{user.designation || "Employee"}</p>

          <div className={styles.badge}>Active</div>
        </div>
      </div>

      {/* GRID */}
      <div className={styles.grid}>

        {/* TIME CARD */}
        <div className={styles.card}>
          <h3>System Time</h3>
          <p className={styles.bigText}>
            {time.toLocaleString()}
          </p>
        </div>

        {/* LOCATION CARD */}
        <div className={styles.card}>
          <h3>Live Location</h3>

          <p className={styles.locationText}>
            {location?.name || "Detecting location..."}
          </p>

          {location?.lat && (
            <button className={styles.mapBtn} onClick={openMap}>
              View on Map
            </button>
          )}
        </div>

        {/* USER DETAILS */}
        <div className={styles.cardFull}>
          <h3>Profile Details</h3>

          <div className={styles.infoRow}>
            <span>User ID</span>
            <b>{user.userId}</b>
          </div>

          <div className={styles.infoRow}>
            <span>Email</span>
            <b>{user.emailId || "N/A"}</b>
          </div>

          <div className={styles.infoRow}>
            <span>Role</span>
            <b>{user.userRoleNameFk || "User"}</b>
          </div>

          <div className={styles.infoRow}>
            <span>Department</span>
            <b>{user.departmentFk || "N/A"}</b>
          </div>
        </div>

      </div>
    </div>
  );
}