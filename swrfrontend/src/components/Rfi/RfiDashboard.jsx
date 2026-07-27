import React, { useEffect, useState } from "react";
import styles from "./RfiDashboard.module.css";
import { API_BASE_URL } from "../../config";

const RFI_CARD_CONFIG = [
    { key: "created",     label: "RFI Created",     icon: "ti ti-circle-check" },
    { key: "scheduled",   label: "RFI Scheduled",   icon: "ti ti-alert-triangle" },
    { key: "rescheduled", label: "RFI Rescheduled", icon: "ti ti-calendar-time" },
    { key: "submitted",   label: "RFI Submitted",   icon: "ti ti-send" },
    { key: "approved",    label: "RFI Approved",    icon: "ti ti-clipboard-check" },
    { key: "rejected",    label: "RFI Rejected",    icon: "ti ti-file-x" },
    { key: "closed",      label: "RFI Closed",      icon: "ti ti-lock-check" },
];

export default function RfiDashboard() {

    const [counts, setCounts] = useState({
        created: 0,
        scheduled: 0,
        rescheduled: 0,
        submitted: 0,
        approved: 0,
        rejected: 0,
        closed: 0,
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch(`${API_BASE_URL}/rfi/api/dashboardCounts`, {
            credentials: "include"
        })
            .then(res => res.json())
            .then(data => {
                console.log("RFI DASHBOARD DATA :", data);
                setCounts(prev => ({ ...prev, ...data }));
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    const totalRfi = RFI_CARD_CONFIG.reduce(
        (sum, c) => sum + (Number(counts[c.key]) || 0),
        0
    );

    return (
        <div className={styles.wrapper}>

            <div className={styles.headerRow}>
                <div>
                    <div className={styles.eyebrow}>SOUTH WESTERN RAILWAY — PMIS</div>
                    <h1 className={styles.title}>RFI Management Dashboard</h1>
                </div>
                <div className={styles.totalBadge}>
                    <span className={styles.totalValue}>
                        {loading ? "—" : totalRfi}
                    </span>
                    <span className={styles.totalLabel}>Total RFIs</span>
                </div>
            </div>

            <div className={styles.cardsRow}>
                {RFI_CARD_CONFIG.map(card => (
                    <div key={card.key} className={styles.card}>
                        <div className={styles.cardIconWrap}>
                            <i className={card.icon} aria-hidden="true" />
                        </div>
                        <div className={styles.cardBody}>
                            <span className={styles.cardValue}>
                                {loading ? "—" : counts[card.key] ?? 0}
                            </span>
                            <span className={styles.cardLabel}>{card.label}</span>
                        </div>
                    </div>
                ))}
            </div>

        </div>
    );
}