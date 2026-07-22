import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import styles from "./GisMap.module.css";
import { API_BASE_URL } from "../../config";

// Fix default marker icons (Leaflet + bundlers issue)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Custom colored icon by project status
function statusIcon(status) {
    const color =
        status === "Completed" ? "#22c55e" :
        status === "Delayed" ? "#ef4444" :
        "#3b82f6"; // default / ongoing

    return L.divIcon({
        className: styles.customMarker,
        html: `<div style="
            width: 18px; height: 18px;
            background: ${color};
            border: 3px solid #fff;
            border-radius: 50%;
            box-shadow: 0 2px 6px rgba(0,0,0,0.4);
        "></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
        popupAnchor: [0, -12],
    });
}

export default function GisMap() {

    const mapContainerRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const markersLayerRef = useRef(null);

    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedProject, setSelectedProject] = useState(null);

    useEffect(() => {
        fetch(`${API_BASE_URL}/projects/api/getProjectList`, {
            credentials: "include"
        })
            .then(res => res.json())
            .then(data => {
                console.log("GIS PROJECT DATA :", data);
                setProjects(Array.isArray(data) ? data : []);
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    // Initialize map once
    useEffect(() => {
        if (mapInstanceRef.current) return;

        const map = L.map(mapContainerRef.current, {
            center: [17.385, 78.4867], // Hyderabad — SCR HQ region, adjust as needed
            zoom: 6,
            zoomControl: true,
        });

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: '&copy; OpenStreetMap contributors',
            maxZoom: 19,
        }).addTo(map);

        markersLayerRef.current = L.layerGroup().addTo(map);
        mapInstanceRef.current = map;

        return () => {
            map.remove();
            mapInstanceRef.current = null;
        };
    }, []);

    // Plot markers whenever project data changes
    useEffect(() => {
        if (!mapInstanceRef.current || !markersLayerRef.current) return;

        markersLayerRef.current.clearLayers();

        const bounds = [];

        projects.forEach(p => {
            const lat = parseFloat(p.latitude);
            const lng = parseFloat(p.longitude);
            if (isNaN(lat) || isNaN(lng)) return;

            const marker = L.marker([lat, lng], {
                icon: statusIcon(p.status),
            });

            marker.bindPopup(`
                <div style="min-width:180px;">
                    <div style="font-weight:700; color:#0f2a3d; margin-bottom:4px;">
                        ${p.project_name || "Unnamed Project"}
                    </div>
                    <div style="font-size:12px; color:#64748b;">
                        Status: <b>${p.status || "N/A"}</b>
                    </div>
                    <div style="font-size:12px; color:#64748b;">
                        Length: ${p.length || "0"} km
                    </div>
                </div>
            `);

            marker.on("click", () => setSelectedProject(p));

            marker.addTo(markersLayerRef.current);
            bounds.push([lat, lng]);
        });

        if (bounds.length > 0) {
            mapInstanceRef.current.fitBounds(bounds, { padding: [40, 40] });
        }
    }, [projects]);

    return (
        <div className={styles.wrapper}>

            <div className={styles.headerRow}>
                <div>
                    <div className={styles.eyebrow}>SOUTH CENTRAL RAILWAY — PMIS</div>
                    <h1 className={styles.title}>GIS Project Map</h1>
                </div>
                <div className={styles.legend}>
                    <span className={styles.legendItem}>
                        <span className={styles.dot} style={{ background: "#3b82f6" }} /> Ongoing
                    </span>
                    <span className={styles.legendItem}>
                        <span className={styles.dot} style={{ background: "#22c55e" }} /> Completed
                    </span>
                    <span className={styles.legendItem}>
                        <span className={styles.dot} style={{ background: "#ef4444" }} /> Delayed
                    </span>
                </div>
            </div>

            <div className={styles.mapCard}>
                {loading && (
                    <div className={styles.loadingOverlay}>Loading project locations...</div>
                )}
                <div ref={mapContainerRef} className={styles.mapContainer} />
            </div>

            {selectedProject && (
                <div className={styles.detailPanel}>
                    <button
                        className={styles.closeBtn}
                        onClick={() => setSelectedProject(null)}
                    >
                        ✕
                    </button>
                    <h3>{selectedProject.project_name}</h3>
                    <div className={styles.detailRow}>
                        <span>Status</span>
                        <b>{selectedProject.status || "N/A"}</b>
                    </div>
                    <div className={styles.detailRow}>
                        <span>Length</span>
                        <b>{selectedProject.length || "0"} km</b>
                    </div>
                    <div className={styles.detailRow}>
                        <span>Start Year</span>
                        <b>{selectedProject.start_year || "N/A"}</b>
                    </div>
                </div>
            )}

        </div>
    );
}