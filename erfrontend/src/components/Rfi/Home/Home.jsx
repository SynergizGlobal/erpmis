import React, { useCallback, useEffect, useState } from "react";

import { useNavigate } from "react-router-dom";

import styles from "./Home.module.css";

import { API_BASE_URL } from "../../../config";

import inspection from "../../../assets/images/rfi/inspection.png";
import reopenIcon from "../../../assets/images/rfi/reopen.png";
import scheduled from "../../../assets/images/rfi/scheduled.png";
import rescheduled from "../../../assets/images/rfi/rescheduled.png";
import verifyIcon from "../../../assets/images/rfi/verify.png";
import acceptedIcon from "../../../assets/images/rfi/accepted.png";
import rejectedIcon from "../../../assets/images/rfi/rejected.png";
import closedIcon from "../../../assets/images/rfi/closed.png";
import validationIcon from "../../../assets/images/rfi/validation.png";

/* =========================================================
   CARD CONFIG
   ---------------------------------------------------------
   key      -> must match the key sent by /rfi/home-access
               (cardAccess map from the backend)
   source   -> "inspection" = /rfi/inspection-count
               "status"     = /rfi/status-counts[countKey]
   Order here is the order shown on the dashboard.
   Visibility is decided ONLY by the backend.
   ========================================================= */

const CARDS = [
    {
        key: "RFI_CREATED",
        title: "RFI Created",
        icon: inspection,
        iconSize: 25,
        alt: "RFI created",
        source: "inspection",
        path: "/rfi/inspection",
        filterStatus: null,
    },
    {
        key: "RFI_REOPENED",
        title: "RFI Reopened",
        icon: reopenIcon,
        iconSize: 27,
        alt: "RFI reopened",
        source: "status",
        countKey: "REOPENED",
        path: "/rfi/log",
        filterStatus: ["REOPENED"],
    },
    {
        key: "RFI_SCHEDULED",
        title: "RFI Scheduled",
        icon: scheduled,
        iconSize: 25,
        alt: "RFI scheduled",
        source: "status",
        countKey: "PENDING",
        path: "/rfi/inspection",
        filterStatus: [
            "CREATED",
            "UPDATED",
            "REASSIGNED",
            "CON_INSP_ONGOING",
            "UNDER_CON_RECTIFICATION",
        ],
    },
    {
        key: "RFI_RESCHEDULED",
        title: "RFI Rescheduled",
        icon: rescheduled,
        iconSize: 25,
        alt: "RFI rescheduled",
        source: "status",
        countKey: "RESCHEDULED",
        path: "/rfi/inspection",
        filterStatus: ["RESCHEDULED"],
    },
    {
        key: "RFI_SUBMITTED",
        title: "RFI Submitted",
        icon: verifyIcon,
        iconSize: 25,
        alt: "RFI submitted",
        source: "status",
        countKey: "SUBMITTED",
        path: "/rfi/inspection",
        filterStatus: ["INSPECTED_BY_CON"],
    },
	{
	    key: "VALIDATION_PENDING",
	    title: "Validation Pending",
	    icon: validationIcon,
	    iconSize: 27,
	    alt: "RFI validation pending",
	    source: "status",
	    countKey: "VALIDATION_PENDING",
	    path: "/rfi/log", // Default path
	    filterStatus: ["VALIDATION_PENDING"],
	},
    {
        key: "RFI_APPROVED",
        title: "RFI Approved",
        icon: acceptedIcon,
        iconSize: 28,
        alt: "RFI approved",
        source: "status",
        countKey: "APPROVED",
        path: "/rfi/log",
        filterStatus: ["APPROVED"],
    },
    {
        key: "RFI_REJECTED",
        title: "RFI Rejected",
        icon: rejectedIcon,
        iconSize: 27,
        alt: "RFI rejected",
        source: "status",
        countKey: "REJECTED",
        path: "/rfi/log",
        filterStatus: ["REJECTED"],
    },
    {
        key: "RFI_CLOSED",
        title: "RFI Closed",
        icon: closedIcon,
        iconSize: 27,
        alt: "RFI closed",
        source: "status",
        countKey: "CLOSED",
        path: "/rfi/log",
        filterStatus: ["CLOSED"],
    },
];

const DEFAULT_STATUS_COUNTS = {
    INSPECTION_DONE: 0,
    PENDING: 0,
    RESCHEDULED: 0,
    INSPECTED_BY_AE: 0,
    APPROVED: 0,
    REJECTED: 0,
    CLOSED: 0,
    SUBMITTED: 0,
    REOPENED: 0,
    VALIDATION_PENDING: 0,
};

/* =========================================================
   API HELPERS
   ========================================================= */

// In-flight request cache.
// If the same URL is requested again while the first request is still
// running (React StrictMode mounts effects twice in development, or a
// quick re-render), the existing request is reused instead of firing -
// and cancelling - a second one. Once a request settles it is removed,
// so Retry always makes a fresh call.
const inflightRequests = new Map();

const getJson = (url) => {
    if (inflightRequests.has(url)) {
        return inflightRequests.get(url);
    }

    const request = fetch(url, {
        method: "GET",
        credentials: "include",
    })
        .then((res) => {
            if (!res.ok) {
                const error = new Error(
                    `API failed: ${url} (${res.status})`
                );
                error.status = res.status;
                throw error;
            }

            return res.json();
        })
        .finally(() => {
            inflightRequests.delete(url);
        });

    inflightRequests.set(url, request);

    return request;
};

/* =========================================================
   COMPONENT
   ========================================================= */

const RfiHome = () => {
    const navigate = useNavigate();

    // One loading flag per API
    const [loadingAccess, setLoadingAccess] = useState(true);
    const [loadingInspection, setLoadingInspection] = useState(true);
    const [loadingStatus, setLoadingStatus] = useState(true);

    const [errorMessage, setErrorMessage] = useState("");

    const [cardAccess, setCardAccess] = useState({});
    const [hasValidationPageAccess, setHasValidationPageAccess] =
        useState(false);
    const [rfiCount, setRfiCount] = useState(0);
    const [statusCounts, setStatusCounts] = useState(DEFAULT_STATUS_COUNTS);

    // Incrementing this re-runs the loader (used by the Retry button)
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        // Used instead of AbortController: a cancelled request shows up
        // as a red/failed call in the Network tab. Here the request is
        // allowed to finish and a stale run simply ignores the result.
        let ignore = false;

        setLoadingAccess(true);
        setLoadingInspection(true);
        setLoadingStatus(true);
        setErrorMessage("");

        // 1) Access - mandatory. Without it we do not know which cards
        //    the user may see.
        const loadAccess = async () => {
            try {
                const access = await getJson(
                    `${API_BASE_URL}/rfi/home-access`
                );

                if (ignore) return;

                setCardAccess(access?.cardAccess || {});
                setHasValidationPageAccess(
                    access?.hasValidationPageAccess === true
                );
            } catch (err) {
                if (ignore) return;

                console.error("Failed to load RFI dashboard access:", err);

                setCardAccess({});
                setHasValidationPageAccess(false);
                setErrorMessage(
                    err.status === 401
                        ? "Your session has expired. Please log in again."
                        : "Unable to load the dashboard. Please try again."
                );
            } finally {
                if (!ignore) setLoadingAccess(false);
            }
        };

        // 2) Inspection count - falls back to 0 on failure
        const loadInspectionCount = async () => {
            try {
                const data = await getJson(
                    `${API_BASE_URL}/rfi/inspection-count`
                );

                if (ignore) return;

                const count = Number(data);
                setRfiCount(
                    Number.isFinite(count) && count >= 0 ? count : 0
                );
            } catch (err) {
                if (ignore) return;

                console.error("Failed to fetch inspection count:", err);
                setRfiCount(0);
            } finally {
                if (!ignore) setLoadingInspection(false);
            }
        };

        // 3) Status counts - falls back to 0 on failure
        const loadStatusCounts = async () => {
            try {
                const data = await getJson(
                    `${API_BASE_URL}/rfi/status-counts`
                );

                if (ignore) return;

                setStatusCounts({
                    ...DEFAULT_STATUS_COUNTS,
                    ...(data || {}),
                });
            } catch (err) {
                if (ignore) return;

                console.error("Failed to fetch RFI status counts:", err);
                setStatusCounts(DEFAULT_STATUS_COUNTS);
            } finally {
                if (!ignore) setLoadingStatus(false);
            }
        };

        // All three run in parallel, each with its own loader
        loadAccess();
        loadInspectionCount();
        loadStatusCounts();

        return () => {
            ignore = true;
        };
    }, [reloadKey]);

    const handleRetry = useCallback(() => {
        setReloadKey((prev) => prev + 1);
    }, []);

	const handleCardClick = (card) => {
	    const path =
	        card.key === "VALIDATION_PENDING"
	            ? hasValidationPageAccess
	                ? "/rfi/validation"
	                : "/rfi/log"
	            : card.path;

	    if (card.filterStatus) {
	        navigate(path, {
	            state: { filterStatus: card.filterStatus },
	        });
	    } else {
	        navigate(path);
	    }
	};

    const getCount = (card) =>
        card.source === "inspection"
            ? rfiCount
            : statusCounts[card.countKey] ?? 0;

    const isCountLoading = (card) =>
        card.source === "inspection" ? loadingInspection : loadingStatus;

    // Only cards explicitly allowed by the backend are shown.
    const visibleCards = CARDS.filter(
        (card) => cardAccess[card.key] === true
    );

    return (
        <div className={styles.dashboard}>
            <div className={styles.dashboardRight}>
                <div className={styles.dashboardMain}>
                    <div className={styles.homeBody}>
                        <h1>Welcome to RFI System</h1>

                        <div className={styles.bodyContent}>
                            {/* ---------- LOADER ---------- */}
                            {loadingAccess && (
                                <div
                                    className={styles.loadingContainer}
                                    role="status"
                                    aria-live="polite"
                                >
                                    <div className={styles.spinner} />
                                    <span className={styles.loadingText}>
                                        Loading dashboard...
                                    </span>
                                </div>
                            )}

                            {/* ---------- ERROR ---------- */}
                            {!loadingAccess && errorMessage && (
                                <div
                                    className={styles.errorContainer}
                                    role="alert"
                                >
                                    <p className={styles.errorText}>
                                        {errorMessage}
                                    </p>
                                    <button
                                        type="button"
                                        className={styles.retryButton}
                                        onClick={handleRetry}
                                    >
                                        Retry
                                    </button>
                                </div>
                            )}

                            {/* ---------- CARDS ---------- */}
                            {!loadingAccess && !errorMessage && (
                                <div className={styles.cardsSection}>
                                    {visibleCards.map((card) => (
                                        <div
                                            key={card.key}
                                            className={styles.card}
                                            role="button"
                                            tabIndex={0}
                                            onClick={() =>
                                                handleCardClick(card)
                                            }
                                            onKeyDown={(e) => {
                                                if (
                                                    e.key === "Enter" ||
                                                    e.key === " "
                                                ) {
                                                    e.preventDefault();
                                                    handleCardClick(card);
                                                }
                                            }}
                                        >
                                            <div className={styles.cardInner}>
                                                <div className={styles.cardTop}>
                                                    <div
                                                        className={
                                                            styles.cardCount
                                                        }
                                                    >
                                                        {isCountLoading(card) ? (
                                                            <span
                                                                className={
                                                                    styles.countSpinner
                                                                }
                                                                role="status"
                                                                aria-label="Loading count"
                                                            />
                                                        ) : (
                                                            <span
                                                                className={
                                                                    styles.cardNumber
                                                                }
                                                            >
                                                                {getCount(card)}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div
                                                        className={
                                                            styles.cardIcon
                                                        }
                                                    >
                                                        <img
                                                            src={card.icon}
                                                            alt={card.alt}
                                                            width={
                                                                card.iconSize
                                                            }
                                                            height={
                                                                card.iconSize
                                                            }
                                                        />
                                                    </div>
                                                </div>

                                                <div
                                                    className={
                                                        styles.cardBottom
                                                    }
                                                >
                                                    <div
                                                        className={
                                                            styles.cardTitle
                                                        }
                                                    >
                                                        <span
                                                            className={
                                                                styles.cardText
                                                            }
                                                        >
                                                            {card.title}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RfiHome;
