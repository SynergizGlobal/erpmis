import React, { useState, useEffect } from "react";
import styles from "./Settings.module.css";

export default function Settings() {
  const [darkMode, setDarkMode] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [fontSize, setFontSize] = useState("medium");
  const [user, setUser] = useState({});

  const [showPasswordBox, setShowPasswordBox] = useState(false);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [themeColor, setThemeColor] = useState("#2563eb");

  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (stored) setUser(JSON.parse(stored));
  }, []);

  useEffect(() => {
    // DARK MODE
    if (darkMode) {
      document.body.classList.add("dark");
    } else {
      document.body.classList.remove("dark");
    }

    // FONT SIZE
    document.documentElement.style.fontSize =
      fontSize === "small"
        ? "14px"
        : fontSize === "large"
        ? "18px"
        : "16px";

    // SAVE SETTINGS
    localStorage.setItem(
      "uiSettings",
      JSON.stringify({ darkMode, fontSize })
    );
  }, [darkMode, fontSize]);
  
  useEffect(() => {
    document.documentElement.style.setProperty(
      "--primary-color",
      themeColor
    );

    // SAVE THEME COLOR
    const saved = JSON.parse(localStorage.getItem("uiSettings")) || {};
    localStorage.setItem(
      "uiSettings",
      JSON.stringify({
        ...saved,
        themeColor,
      })
    );
  }, [themeColor]);
  
  useEffect(() => {
    const saved = localStorage.getItem("uiSettings");

    if (saved) {
      const settings = JSON.parse(saved);

      setDarkMode(settings.darkMode || false);
      setFontSize(settings.fontSize || "medium");
      setThemeColor(settings.themeColor || "#2563eb"); // ✅ ADD THIS
    }
  }, []);
  const handlePasswordChange = () => {
    if (!oldPassword || !newPassword || !confirmPassword) {
      alert("Please fill all fields");
      return;
    }

    if (newPassword !== confirmPassword) {
      alert("New password and confirm password do not match");
      return;
    }

    alert("Password changed successfully (demo)");
    setShowPasswordBox(false);
    setOldPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  return (
    <div className={styles.page}>
      <h2 className={styles.title}>Settings</h2>

      {/* ACCOUNT */}
      <div className={styles.card}>
        <h3>Account</h3>

        <div className={styles.row}>
          <span>User ID</span>
          <b>{user.userId}</b>
        </div>

        <div className={styles.row}>
          <span>Role</span>
          <b>{user.role || "User"}</b>
        </div>

        {/* BUTTON */}
        <button
          className={styles.dangerBtn}
          onClick={() => setShowPasswordBox(!showPasswordBox)}
        >
          Change Password
        </button>

        {/* PASSWORD BOX */}
        {showPasswordBox && (
          <div className={styles.passwordBox}>
            <input
              type="password"
              placeholder="Old Password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
            />

            <input
              type="password"
              placeholder="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />

            <input
              type="password"
              placeholder="Confirm Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            <div className={styles.btnRow}>
              <button
                className={styles.saveBtn}
                onClick={handlePasswordChange}
              >
                Save
              </button>

              <button
                className={styles.cancelBtn}
                onClick={() => setShowPasswordBox(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* UI SETTINGS */}
      <div className={styles.card}>
        <h3>UI Preferences</h3>

        <div className={styles.row}>
          <span>Dark Mode</span>
          <input
            type="checkbox"
            checked={darkMode}
            onChange={() => setDarkMode(!darkMode)}
          />
        </div>
		
		<div className={styles.row}>
		  <span>Theme Color</span>

		  <input
		    type="color"
		    value={themeColor}
		    onChange={(e) => setThemeColor(e.target.value)}
		  />
		</div>

        <div className={styles.row}>
          <span>Font Size</span>
          <select
            value={fontSize}
            onChange={(e) => setFontSize(e.target.value)}
          >
            <option value="small">Small</option>
            <option value="medium">Medium</option>
            <option value="large">Large</option>
          </select>
        </div>
      </div>

      {/* NOTIFICATIONS */}
      <div className={styles.card}>
        <h3>Notifications</h3>

        <div className={styles.row}>
          <span>Enable Notifications</span>
          <input
            type="checkbox"
            checked={notifications}
            onChange={() => setNotifications(!notifications)}
          />
        </div>
      </div>
    </div>
  );
}