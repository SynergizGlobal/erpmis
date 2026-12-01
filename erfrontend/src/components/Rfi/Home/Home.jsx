import React, { useEffect, useState, useRef } from "react";

import { useNavigate } from "react-router-dom";

import styles from "./Home.module.css";



import { API_BASE_URL } from "../../../config";

import checkIcon from "../../../assets/images/rfi/check-icon.png";
import cautionIcon from "../../../assets/images/rfi/caution.png";
import calenderIcon from "../../../assets/images/rfi/calender.png";
import verifyIcon from "../../../assets/images/rfi/verify.png";
import acceptedIcon from "../../../assets/images/rfi/accepted.png";
import rejectedIcon from "../../../assets/images/rfi/rejected.png";
import closedIcon from "../../../assets/images/rfi/closed.png";




const RfiHome = () => {

    const navigate = useNavigate();



    const [rfiCount, setRfiCount] = useState(0);



    const userRole =

        localStorage.getItem("userRoleNameFk")?.toLowerCase();



    const userDepartment =

        localStorage.getItem("departmentFk")?.toLowerCase();



    const isContractor = userRole === "contractor";

    const isRegularUser = userRole === "regular user";

    const isITAdmin = userRole === "super user";

    const isSuperUser = userRole === "it admin";



    const isDataAdmin = userRole === "data admin";

    const isEngg = userDepartment === "engg";



    const hasFullAccess =

        isITAdmin || isDataAdmin || isSuperUser;




		// Fetch inspection count whenever the dashboard mounts.
		useEffect(() => {
		    const fetchInspectionCount = async () => {
		        try {
		            const res = await fetch(`${API_BASE_URL}/rfi/inspection-count`, {
		                method: "GET",
		                credentials: "include",
		            });

		            if (!res.ok) {
		                throw new Error(
		                    `Inspection count API failed: ${res.status}`
		                );
		            }

		            const data = await res.json();
		            const count = Number(data);

		            setRfiCount(
		                Number.isFinite(count) && count >= 0 ? count : 0
		            );
		        } catch (err) {
		            console.error("Failed to fetch inspection count:", err);
		            setRfiCount(0);
		        }
		    };

		    fetchInspectionCount();
		}, []);

	
	

	const [statusCounts, setStatusCounts] = useState({
	    INSPECTION_DONE: 0,
	    PENDING: 0,
	    RESCHEDULED: 0,
	    INSPECTED_BY_AE: 0,
	    APPROVED: 0,
	    REJECTED: 0,
	    CLOSED: 0,
	    SUBMITTED: 0,
	});
	
	
    // Fetch dashboard status counts whenever the dashboard mounts.
    useEffect(() => {
        const fetchStatusCounts = async () => {
            try {
                const res = await fetch(`${API_BASE_URL}/rfi/status-counts`, {
                    method: "GET",
                    credentials: "include",
                });

                if (!res.ok) {
                    throw new Error(
                        `RFI status count API failed: ${res.status}`
                    );
                }

                const data = await res.json();

                setStatusCounts((prev) => ({
                    ...prev,
                    ...(data || {}),
                }));
            } catch (err) {
                console.error(
                    "Failed to fetch RFI status counts:",
                    err
                );
            }
        };

        fetchStatusCounts();
    }, []);




    const containerRef = useRef(null);



    useEffect(() => {

        const container = containerRef.current;



        if (!container) {

            return;

        }



        const items = container.querySelectorAll(

            `.${styles.card}`

        );



        items.forEach((item) => {

            item.style.flex = "";

        });

    }, []);



    return (

        <div className={styles.dashboard}>

            <div className={styles.dashboardRight}>

                <div className={styles.dashboardMain}>

                    <div className={styles.homeBody}>

                        <h1>WELCOME TO RFI SYSTEM</h1>



                        <div className={styles.bodyContent}>

                            <div

                                className={styles.cardsSection}

                                ref={containerRef}

                            >

                                {/* RFI Created */}

                                <div

                                    className={styles.card}

                                    onClick={() => {
										navigate("/rfi/inspection");
                                    }}

                                >

                                    <div className={styles.cardInner}>

                                        <div className={styles.cardTop}>

                                            <div className={styles.cardCount}>

                                                <span

                                                    className={

                                                        styles.cardNumber

                                                    }

                                                >

                                                    {rfiCount}

                                                </span>

                                            </div>



                                            <div

                                                className={

                                                    styles.cardIcon

                                                }

                                            >

                                                <img

                                                    src={checkIcon}

                                                    alt="RFI created"

                                                    width="25"

                                                    height="25"

                                                />

                                            </div>

                                        </div>



                                        <div className={styles.cardBottom}>

                                            <div className={styles.cardTitle}>

                                                <span

                                                    className={

                                                        styles.cardText

                                                    }

                                                >

                                                    RFI Created

                                                </span>

                                            </div>

                                        </div>

                                    </div>

                                </div>



                                {/* RFI Scheduled + Rescheduled */}

                                {!(isEngg || isDataAdmin) && (

                                    <>

                                        {/* RFI Scheduled */}

                                        <div

                                            className={styles.card}

                                            onClick={() =>

                                                navigate(

                                                    "/rfi/inspection",

                                                    {

                                                        state: {

                                                            filterStatus: [

                                                                "CREATED",

                                                                "UPDATED",

                                                                "REASSIGNED",

                                                                "CON_INSP_ONGOING",

                                                                "UNDER_CON_RECTIFICATION",

                                                            ],

                                                        },

                                                    }

                                                )

                                            }

                                        >

                                            <div

                                                className={

                                                    styles.cardInner

                                                }

                                            >

                                                <div

                                                    className={

                                                        styles.cardTop

                                                    }

                                                >

                                                    <div

                                                        className={

                                                            styles.cardCount

                                                        }

                                                    >

                                                        <span

                                                            className={

                                                                styles.cardNumber

                                                            }

                                                        >

                                                            {

                                                                statusCounts.PENDING

                                                            }

                                                        </span>

                                                    </div>



                                                    <div

                                                        className={

                                                            styles.cardIcon

                                                        }

                                                    >

                                                        <img

                                                            src={cautionIcon}

                                                            alt="RFI scheduled"

                                                            width="25"

                                                            height="25"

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

                                                            RFI Scheduled

                                                        </span>

                                                    </div>

                                                </div>

                                            </div>

                                        </div>



                                        {/* RFI Rescheduled */}

                                        <div

                                            className={styles.card}

                                            onClick={() =>

                                                navigate(

                                                    "/rfi/inspection",

                                                    {

                                                        state: {

                                                            filterStatus: [

                                                                "RESCHEDULED",

                                                            ],

                                                        },

                                                    }

                                                )

                                            }

                                        >

                                            <div

                                                className={

                                                    styles.cardInner

                                                }

                                            >

                                                <div

                                                    className={

                                                        styles.cardTop

                                                    }

                                                >

                                                    <div

                                                        className={

                                                            styles.cardCount

                                                        }

                                                    >

                                                        <span

                                                            className={

                                                                styles.cardNumber

                                                            }

                                                        >

                                                            {

                                                                statusCounts.RESCHEDULED

                                                            }

                                                        </span>

                                                    </div>



                                                    <div

                                                        className={

                                                            styles.cardIcon

                                                        }

                                                    >

                                                        <img

                                                            src={calenderIcon}

                                                            alt="RFI rescheduled"

                                                            width="25"

                                                            height="25"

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

                                                            RFI Rescheduled

                                                        </span>

                                                    </div>

                                                </div>

                                            </div>

                                        </div>

                                    </>

                                )}



                                {/* RFI Submitted */}

                                <div

                                    className={styles.card}

                                    onClick={() =>

                                        navigate(

                                            "/rfi/inspection",

                                            {

                                                state: {

                                                    filterStatus: [

                                                        "INSPECTED_BY_CON",

                                                        "UNDER_ENGG_RECTIFICATION",

                                                    ],

                                                },

                                            }

                                        )

                                    }

                                >

                                    <div className={styles.cardInner}>

                                        <div className={styles.cardTop}>

                                            <div className={styles.cardCount}>

                                                <span

                                                    className={

                                                        styles.cardNumber

                                                    }

                                                >

                                                    {

                                                        statusCounts.SUBMITTED

                                                    }

                                                </span>

                                            </div>



                                            <div

                                                className={

                                                    styles.cardIcon

                                                }

                                            >

                                                <img

                                                    src={verifyIcon}

                                                    alt="RFI submitted"

                                                    width="25"

                                                    height="25"

                                                />

                                            </div>

                                        </div>



                                        <div className={styles.cardBottom}>

                                            <div className={styles.cardTitle}>

                                                <span

                                                    className={

                                                        styles.cardText

                                                    }

                                                >

                                                    RFI Submitted

                                                </span>

                                            </div>

                                        </div>

                                    </div>

                                </div>



                                {/* RFI Approved */}

                                <div

                                    className={styles.card}

                                    onClick={() =>

                                        navigate(

                                            "/rfi/log",

                                            {

                                                state: {

                                                    filterStatus: [

                                                        "APPROVED",

                                                    ],

                                                },

                                            }

                                        )

                                    }

                                >

                                    <div className={styles.cardInner}>

                                        <div className={styles.cardTop}>

                                            <div className={styles.cardCount}>

                                                <span

                                                    className={

                                                        styles.cardNumber

                                                    }

                                                >

                                                    {

                                                        statusCounts.APPROVED

                                                    }

                                                </span>

                                            </div>



                                            <div

                                                className={

                                                    styles.cardIcon

                                                }

                                            >

                                                <img

                                                    src={acceptedIcon}

                                                    alt="RFI approved"

                                                    width="28"

                                                    height="28"

                                                />

                                            </div>

                                        </div>



                                        <div className={styles.cardBottom}>

                                            <div className={styles.cardTitle}>

                                                <span

                                                    className={

                                                        styles.cardText

                                                    }

                                                >

                                                    RFI Approved

                                                </span>

                                            </div>

                                        </div>

                                    </div>

                                </div>



                                {/* RFI Rejected */}

                                <div

                                    className={styles.card}

                                    onClick={() =>

                                        navigate(

                                            "/rfi/log",

                                            {

                                                state: {

                                                    filterStatus: [

                                                        "REJECTED",

                                                    ],

                                                },

                                            }

                                        )

                                    }

                                >

                                    <div className={styles.cardInner}>

                                        <div className={styles.cardTop}>

                                            <div className={styles.cardCount}>

                                                <span

                                                    className={

                                                        styles.cardNumber

                                                    }

                                                >

                                                    {

                                                        statusCounts.REJECTED

                                                    }

                                                </span>

                                            </div>



                                            <div

                                                className={

                                                    styles.cardIcon

                                                }

                                            >

                                                <img

                                                    src={rejectedIcon}

                                                    alt="RFI rejected"

                                                    width="27"

                                                    height="27"

                                                />

                                            </div>

                                        </div>



                                        <div className={styles.cardBottom}>

                                            <div className={styles.cardTitle}>

                                                <span

                                                    className={

                                                        styles.cardText

                                                    }

                                                >

                                                    RFI Rejected

                                                </span>

                                            </div>

                                        </div>

                                    </div>

                                </div>



                                {/* RFI Closed */}

                                <div

                                    className={styles.card}

                                    onClick={() =>

                                        navigate(

                                            "/rfi/log",

                                            {

                                                state: {

                                                    filterStatus: [

                                                        "CLOSED",

                                                    ],

                                                },

                                            }

                                        )

                                    }

                                >

                                    <div className={styles.cardInner}>

                                        <div className={styles.cardTop}>

                                            <div className={styles.cardCount}>

                                                <span

                                                    className={

                                                        styles.cardNumber

                                                    }

                                                >

                                                    {

                                                        statusCounts.CLOSED

                                                    }

                                                </span>

                                            </div>



                                            <div

                                                className={

                                                    styles.cardIcon

                                                }

                                            >

                                                <img

                                                    src={closedIcon}

                                                    alt="RFI closed"

                                                    width="27"

                                                    height="27"

                                                />

                                            </div>

                                        </div>



                                        <div className={styles.cardBottom}>

                                            <div className={styles.cardTitle}>

                                                <span

                                                    className={

                                                        styles.cardText

                                                    }

                                                >

                                                    RFI Closed

                                                </span>

                                            </div>

                                        </div>

                                    </div>

                                </div>

                            </div>

                        </div>

                    </div>

                </div>

            </div>

        </div>

    );

};



export default RfiHome;
