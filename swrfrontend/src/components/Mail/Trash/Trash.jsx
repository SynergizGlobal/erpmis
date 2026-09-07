import React, {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    Search,
    Filter,
    Trash2,
    RotateCcw,
    ChevronLeft,
    ChevronRight,
    Reply,
    ReplyAll,
    Forward,
    X,
    Send
} from "lucide-react";

import { API_BASE_URL } from "../../../config.js";

import styles from "./Trash.module.css";

export default function Trash() {

    // =========================================================
    // TRASH STATE
    // =========================================================

    const [trashMails, setTrashMails] = useState([]);

    const [search, setSearch] = useState("");

    const [showFilter, setShowFilter] =
        useState(false);

    const [page, setPage] =
        useState(1);

    const [entriesPerPage, setEntriesPerPage] =
        useState(10);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [actionLoading, setActionLoading] =
        useState(null);


    // =========================================================
    // PREVIEW STATE
    // =========================================================

    const [selectedMail, setSelectedMail] =
        useState(null);

    const [showPreview, setShowPreview] =
        useState(false);


    // =========================================================
    // REPLY / FORWARD STATE
    // =========================================================

    const [actionMode, setActionMode] =
        useState(null);

    const [actionMailId, setActionMailId] =
        useState(null);

    const [actionTo, setActionTo] =
        useState("");

    const [actionCc, setActionCc] =
        useState("");

    const [actionBcc, setActionBcc] =
        useState("");

    const [actionSubject, setActionSubject] =
        useState("");

    const [actionBody, setActionBody] =
        useState("");

    const [quotedBody, setQuotedBody] =
        useState("");

    const [quotedSender, setQuotedSender] =
        useState("");

    const [quotedDate, setQuotedDate] =
        useState("");

    const [actionSending, setActionSending] =
        useState(false);


    // =========================================================
    // GET LOGGED-IN USER
    // =========================================================

    const getLoggedInUser = () => {

        return (
            sessionStorage.getItem("emailId") ||
            localStorage.getItem("emailId") ||
            sessionStorage.getItem("email") ||
            localStorage.getItem("email") ||
            ""
        );
    };


    // =========================================================
    // GENERIC VALUE HELPER
    // =========================================================

    const getValue = (
        object,
        keys
    ) => {

        if (!object) {
            return "";
        }

        for (const key of keys) {

            if (
                object[key] !== undefined &&
                object[key] !== null
            ) {
                return object[key];
            }
        }

        return "";
    };


    // =========================================================
    // CONVERT EMAILS TO ARRAY
    // =========================================================

    const convertEmailsToArray = (
        value
    ) => {

        if (!value) {
            return [];
        }

        if (Array.isArray(value)) {

            return value
                .flatMap((item) =>
                    String(item)
                        .split(",")
                        .map((x) =>
                            x.trim()
                        )
                )
                .filter(Boolean);
        }

        return String(value)
            .split(",")
            .map((x) =>
                x.trim()
            )
            .filter(Boolean);
    };


    // =========================================================
    // GET SENDER EMAIL
    // =========================================================

    const getSenderEmail = (
        mail
    ) => {

        if (!mail) {
            return "";
        }

        const sender =
            getValue(
                mail,
                [
                    "senderEmail",
                    "from",
                    "sender",
                    "emailId",
                    "email"
                ]
            );

        if (
            typeof sender === "object" &&
            sender !== null
        ) {

            return (
                sender.emailId ||
                sender.email ||
                sender.emailAddress ||
                sender.userEmail ||
                ""
            );
        }

        return String(sender || "");
    };


    // =========================================================
    // NORMALIZE MAIL
    // =========================================================

    const normalizeMail = (
        mail
    ) => {

        if (!mail) {
            return null;
        }

        /*
         * IMPORTANT:
         *
         * mail.id must be the actual Mail table ID.
         *
         * Do NOT use MailRecipient.id here.
         */

        const mailId =
            getValue(
                mail,
                [
                    "mailId",
                    "mailID",
                    "mail_id"
                ]
            ) ||
            getValue(
                mail,
                [
                    "id"
                ]
            );

        const threadId =
            getValue(
                mail,
                [
                    "threadId",
                    "threadID",
                    "thread_id"
                ]
            );

        const parentMailId =
            getValue(
                mail,
                [
                    "parentMailId",
                    "parentMailID",
                    "parent_mail_id"
                ]
            );

        const mailAction =
            getValue(
                mail,
                [
                    "mailAction",
                    "action"
                ]
            );

        return {

            ...mail,

            // Actual Mail ID
            id: mailId,

            mailId: mailId,

            // Thread information
            threadId: threadId,

            parentMailId: parentMailId,

            mailAction: mailAction,

            // Basic information
            subject:
                mail.subject ||
                "",

            body:
                mail.body ||
                "",

            senderEmail:
                getSenderEmail(mail),

            from:
                getSenderEmail(mail),

            // Recipients
            to:
                mail.to ||
                [],

            cc:
                mail.cc ||
                [],

            bcc:
                mail.bcc ||
                [],

            // Attachments
            attachments:
                mail.attachments ||
                [],

            // Date
            deletedAt:
                mail.deletedAt ||
                mail.deletedOn ||
                mail.createdAt ||
                ""
        };
    };


    // =========================================================
    // GET TRASH MAILS
    // =========================================================

    const fetchTrashMails = async () => {

        try {

            setLoading(true);

            setError("");

            const response =
                await fetch(
                    `${API_BASE_URL}/api/mail/trash`,
                    {
                        method: "GET",

                        credentials:
                            "include",

                        headers: {
                            Accept:
                                "application/json"
                        }
                    }
                );

            const responseText =
                await response.text();

            console.log(
                "================================="
            );

            console.log(
                "GET TRASH STATUS:",
                response.status
            );

            console.log(
                "GET TRASH RESPONSE:",
                responseText
            );

            console.log(
                "================================="
            );

            if (!response.ok) {

                throw new Error(
                    responseText ||
                    `Failed to load trash (${response.status})`
                );
            }

            const data =
                responseText
                    ? JSON.parse(
                        responseText
                    )
                    : [];

            const mails =
                Array.isArray(data)
                    ? data
                    : [];

            console.log(
                "TRASH MAIL COUNT:",
                mails.length
            );

            mails.forEach(
                (mail) => {

                    console.log(
                        "TRASH MAIL:",
                        {
                            id:
                                mail.id,

                            threadId:
                                mail.threadId,

                            parentMailId:
                                mail.parentMailId,

                            mailAction:
                                mail.mailAction,

                            subject:
                                mail.subject
                        }
                    );
                }
            );

            setTrashMails(
                mails
            );

        } catch (error) {

            console.error(
                "Get trash error:",
                error
            );

            setError(
                error.message ||
                "Failed to load trash mails."
            );

        } finally {

            setLoading(false);
        }
    };


    // =========================================================
    // LOAD TRASH
    // =========================================================

    useEffect(() => {

        fetchTrashMails();

    }, []);


    // =========================================================
    // FORMAT DATE
    // =========================================================

    const formatDate = (
        value
    ) => {

        if (!value) {

            return {
                date: "",
                time: ""
            };
        }

        const date =
            new Date(value);

        if (
            isNaN(
                date.getTime()
            )
        ) {

            return {
                date:
                    String(value),

                time:
                    ""
            };
        }

        return {

            date:
                date.toLocaleDateString(
                    "en-IN",
                    {
                        day: "2-digit",
                        month: "short",
                        year: "numeric"
                    }
                ),

            time:
                date.toLocaleTimeString(
                    "en-IN",
                    {
                        hour: "2-digit",
                        minute: "2-digit"
                    }
                )
        };
    };


    // =========================================================
    // FORMAT PREVIEW BODY
    // =========================================================

    const getPreview = (
        body
    ) => {

        if (!body) {
            return "";
        }

        return String(body)
            .replace(
                /<[^>]*>/g,
                " "
            )
            .replace(
                /\s+/g,
                " "
            )
            .trim()
            .substring(
                0,
                120
            );
    };


    // =========================================================
    // NORMALIZED MAILS
    // =========================================================

    const formattedMails =
        useMemo(
            () => {

                return trashMails
                    .map(
                        normalizeMail
                    )
                    .filter(Boolean);

            },
            [trashMails]
        );


    // =========================================================
    // GROUP BY THREAD
    // =========================================================

    const threadedMails =
        useMemo(
            () => {

                const groups = {};

                formattedMails.forEach(
                    (mail) => {

                        /*
                         * If threadId exists,
                         * use it.
                         *
                         * Otherwise this mail
                         * becomes its own thread.
                         */

                        const threadKey =
                            mail.threadId ||
                            mail.id;

                        if (!threadKey) {
                            return;
                        }

                        if (
                            !groups[
                                String(
                                    threadKey
                                )
                            ]
                        ) {

                            groups[
                                String(
                                    threadKey
                                )
                            ] = [];
                        }

                        groups[
                            String(
                                threadKey
                            )
                        ].push(mail);
                    }
                );


                const threads =
                    Object.values(
                        groups
                    ).map(
                        (messages) => {

                            const sorted =
                                [
                                    ...messages
                                ].sort(
                                    (
                                        a,
                                        b
                                    ) => {

                                        const dateA =
                                            new Date(
                                                a.sentAt ||
                                                a.createdAt ||
                                                a.deletedAt ||
                                                0
                                            ).getTime();

                                        const dateB =
                                            new Date(
                                                b.sentAt ||
                                                b.createdAt ||
                                                b.deletedAt ||
                                                0
                                            ).getTime();

                                        return (
                                            dateA -
                                            dateB
                                        );
                                    }
                                );


                            const latest =
                                sorted[
                                    sorted.length -
                                    1
                                ];


                            return {

                                /*
                                 * Latest message
                                 * becomes the
                                 * conversation row.
                                 */

                                ...latest,

                                messages:
                                    sorted,

                                messageCount:
                                    sorted.length,

                                threadId:
                                    latest.threadId ||
                                    latest.id
                            };
                        }
                    );


                /*
                 * Latest thread first.
                 */

                threads.sort(
                    (
                        a,
                        b
                    ) => {

                        const dateA =
                            new Date(
                                a.deletedAt ||
                                a.sentAt ||
                                a.createdAt ||
                                0
                            ).getTime();

                        const dateB =
                            new Date(
                                b.deletedAt ||
                                b.sentAt ||
                                b.createdAt ||
                                0
                            ).getTime();

                        return (
                            dateB -
                            dateA
                        );
                    }
                );


                return threads;

            },
            [formattedMails]
        );


    // =========================================================
    // FILTER
    // =========================================================

    const filteredMails =
        useMemo(
            () => {

                return threadedMails.filter(
                    (mail) => {

                        const subject =
                            mail.subject ||
                            "";

                        const referenceId =
                            mail.referenceId ||
                            "";

                        const date =
                            mail.deletedAt ||
                            mail.deletedOn ||
                            mail.createdAt ||
                            "";

                        const threadId =
                            mail.threadId ||
                            "";

                        const preview =
                            getPreview(
                                mail.body
                            );

                        return `${subject} ${referenceId} ${date} ${threadId} ${preview}`
                            .toLowerCase()
                            .includes(
                                search
                                    .toLowerCase()
                            );
                    }
                );

            },
            [
                threadedMails,
                search
            ]
        );


    // =========================================================
    // PAGINATION
    // =========================================================

    const totalPages =
        Math.max(
            1,
            Math.ceil(
                filteredMails.length /
                entriesPerPage
            )
        );


    const currentPage =
        Math.min(
            page,
            totalPages
        );


    const startIndex =
        (
            currentPage -
            1
        ) *
        entriesPerPage;


    const displayedMails =
        filteredMails.slice(
            startIndex,
            startIndex +
            entriesPerPage
        );


    // =========================================================
    // OPEN THREAD
    // =========================================================

    const openMail = (
        mail
    ) => {

        if (!mail) {
            return;
        }

        console.log(
            "OPEN TRASH THREAD:",
            mail
        );

        setSelectedMail(
            mail
        );

        setShowPreview(
            true
        );
    };


    // =========================================================
    // CLOSE PREVIEW
    // =========================================================

    const closePreview = () => {

        setShowPreview(
            false
        );

        setSelectedMail(
            null
        );
    };


    // =========================================================
    // GET LATEST MESSAGE
    // =========================================================

    const getLatestMessage = (
        mail
    ) => {

        if (!mail) {
            return null;
        }

        if (
            Array.isArray(
                mail.messages
            ) &&
            mail.messages.length > 0
        ) {

            const sorted =
                [
                    ...mail.messages
                ].sort(
                    (
                        a,
                        b
                    ) => {

                        const dateA =
                            new Date(
                                a.sentAt ||
                                a.createdAt ||
                                a.deletedAt ||
                                0
                            ).getTime();

                        const dateB =
                            new Date(
                                b.sentAt ||
                                b.createdAt ||
                                b.deletedAt ||
                                0
                            ).getTime();

                        return (
                            dateA -
                            dateB
                        );
                    }
                );

            return sorted[
                sorted.length - 1
            ];
        }

        return mail;
    };


    // =========================================================
    // PREPARE QUOTED MAIL
    // =========================================================

    const prepareQuotedMail = (
        mail
    ) => {

        if (!mail) {

            setQuotedBody("");

            setQuotedSender("");

            setQuotedDate("");

            return;
        }

        const sender =
            getSenderEmail(
                mail
            );

        setQuotedSender(
            sender
        );

        setQuotedDate(
            mail.sentAt ||
            mail.createdAt ||
            mail.deletedAt ||
            ""
        );

        setQuotedBody(
            mail.body ||
            ""
        );
    };


    // =========================================================
    // REPLY
    // =========================================================

    const handleReply = () => {

        const mail =
            getLatestMessage(
                selectedMail
            );

        if (!mail) {
            return;
        }

        const actualMailId =
            mail.mailId ||
            mail.mailID ||
            mail.mail_id ||
            mail.id;

        if (!actualMailId) {

            setError(
                "Mail ID is missing"
            );

            return;
        }

        const sender =
            getSenderEmail(
                mail
            );

        if (!sender) {

            setError(
                "Original sender email is not available."
            );

            return;
        }

        setActionMode(
            "REPLY"
        );

        setActionMailId(
            actualMailId
        );

        setActionTo(
            sender
        );

        setActionCc("");

        setActionBcc("");

        const subject =
            mail.subject ||
            "";

        setActionSubject(
            subject.startsWith(
                "Re:"
            )
                ? subject
                : `Re: ${subject}`
        );

        setActionBody("");

        prepareQuotedMail(
            mail
        );
    };


    // =========================================================
    // REPLY ALL
    // =========================================================

    const handleReplyAll = () => {

        const mail =
            getLatestMessage(
                selectedMail
            );

        if (!mail) {
            return;
        }

        const actualMailId =
            mail.mailId ||
            mail.mailID ||
            mail.mail_id ||
            mail.id;

        if (!actualMailId) {

            setError(
                "Mail ID is missing"
            );

            return;
        }


        const sender =
            getSenderEmail(
                mail
            );


        const originalTo =
            convertEmailsToArray(
                mail.to
            );


        const originalCc =
            convertEmailsToArray(
                mail.cc
            );


        const allRecipients = [

            sender,

            ...originalTo,

            ...originalCc

        ].filter(Boolean);


        /*
         * Remove duplicate addresses.
         */

        const uniqueRecipients =
            [
                ...new Set(
                    allRecipients.map(
                        (email) =>
                            String(
                                email
                            )
                                .trim()
                                .toLowerCase()
                    )
                )
            ];


        /*
         * Do not send Reply All
         * back to ourselves.
         */

        const currentUser =
            String(
                getLoggedInUser()
            )
                .trim()
                .toLowerCase();


        const filteredRecipients =
            uniqueRecipients.filter(
                (email) =>
                    email !==
                    currentUser
            );


        const to =
            filteredRecipients.length >
            0
                ? filteredRecipients[0]
                : "";


        const remainingCc =
            filteredRecipients
                .slice(1)
                .join(
                    ", "
                );


        if (!to && !remainingCc) {

            setError(
                "No recipient available for Reply All."
            );

            return;
        }


        setActionMode(
            "REPLY_ALL"
        );

        setActionMailId(
            actualMailId
        );

        setActionTo(
            to
        );

        setActionCc(
            remainingCc
        );

        setActionBcc("");

        const subject =
            mail.subject ||
            "";

        setActionSubject(
            subject.startsWith(
                "Re:"
            )
                ? subject
                : `Re: ${subject}`
        );

        setActionBody("");

        prepareQuotedMail(
            mail
        );
    };


    // =========================================================
    // FORWARD
    // =========================================================

    const handleForward = () => {

        const mail =
            getLatestMessage(
                selectedMail
            );

        if (!mail) {
            return;
        }

        const actualMailId =
            mail.mailId ||
            mail.mailID ||
            mail.mail_id ||
            mail.id;

        if (!actualMailId) {

            setError(
                "Mail ID is missing"
            );

            return;
        }


        setActionMode(
            "FORWARD"
        );

        setActionMailId(
            actualMailId
        );

        setActionTo("");

        setActionCc("");

        setActionBcc("");

        const subject =
            mail.subject ||
            "";

        setActionSubject(
            subject.startsWith(
                "Fwd:"
            )
                ? subject
                : `Fwd: ${subject}`
        );

        setActionBody(
            mail.body ||
            ""
        );

        prepareQuotedMail(
            mail
        );
    };


    // =========================================================
    // CLOSE ACTION COMPOSER
    // =========================================================

    const closeActionComposer = () => {

        setActionMode(
            null
        );

        setActionMailId(
            null
        );

        setActionTo("");

        setActionCc("");

        setActionBcc("");

        setActionSubject("");

        setActionBody("");

        setQuotedBody("");

        setQuotedSender("");

        setQuotedDate("");
    };


    // =========================================================
    // SEND REPLY / REPLY ALL / FORWARD
    // =========================================================

    const handleActionSend = async () => {

        if (!actionMailId) {

            setError(
                "Mail ID is missing."
            );

            return;
        }


        if (!actionBody.trim()) {

            alert(
                "Message body is required."
            );

            return;
        }


        const to =
            convertEmailsToArray(
                actionTo
            );


        const cc =
            convertEmailsToArray(
                actionCc
            );


        const bcc =
            convertEmailsToArray(
                actionBcc
            );


        if (
            to.length === 0 &&
            cc.length === 0
        ) {

            alert(
                "Recipient is required."
            );

            return;
        }


        try {

            setActionSending(
                true
            );

            setError("");


            const requestBody = {

                to,

                cc,

                bcc,

                subject:
                    actionSubject.trim(),

                body:
                    actionBody.trim()
            };


            let endpoint = "";


            if (
                actionMode ===
                "REPLY"
            ) {

                endpoint =
                    `${API_BASE_URL}/api/mail/${actionMailId}/reply`;

            } else if (
                actionMode ===
                "REPLY_ALL"
            ) {

                endpoint =
                    `${API_BASE_URL}/api/mail/${actionMailId}/reply-all`;

            } else if (
                actionMode ===
                "FORWARD"
            ) {

                endpoint =
                    `${API_BASE_URL}/api/mail/${actionMailId}/forward`;

            } else {

                throw new Error(
                    "Invalid mail action."
                );
            }


            console.log(
                "================================="
            );

            console.log(
                "TRASH MAIL ACTION"
            );

            console.log(
                "ACTION:",
                actionMode
            );

            console.log(
                "MAIL ID:",
                actionMailId
            );

            console.log(
                "REQUEST:",
                requestBody
            );

            console.log(
                "ENDPOINT:",
                endpoint
            );

            console.log(
                "================================="
            );


            const response =
                await fetch(
                    endpoint,
                    {
                        method:
                            "POST",

                        credentials:
                            "include",

                        headers: {

                            "Content-Type":
                                "application/json",

                            Accept:
                                "application/json"
                        },

                        body:
                            JSON.stringify(
                                requestBody
                            )
                    }
                );


            const responseText =
                await response.text();


            console.log(
                "ACTION STATUS:",
                response.status
            );

            console.log(
                "ACTION RESPONSE:",
                responseText
            );


            if (!response.ok) {

                throw new Error(
                    responseText ||
                    `Failed to perform ${actionMode}`
                );
            }


            alert(
                actionMode ===
                    "REPLY"
                    ? "Reply sent successfully."
                    : actionMode ===
                        "REPLY_ALL"
                        ? "Reply All sent successfully."
                        : "Mail forwarded successfully."
            );


            closeActionComposer();

            closePreview();

            await fetchTrashMails();


        } catch (error) {

            console.error(
                "Trash mail action error:",
                error
            );

            setError(
                error.message ||
                "Failed to send mail."
            );

        } finally {

            setActionSending(
                false
            );
        }
    };


    // =========================================================
    // RESTORE MAIL
    // =========================================================

    const handleRestore = async (
        mail
    ) => {

        const confirmed =
            window.confirm(
                "Restore this mail?"
            );

        if (!confirmed) {
            return;
        }


        /*
         * IMPORTANT:
         *
         * mail.id = actual Mail table ID.
         */

        const mailId =
            mail.mailId ||
            mail.id;


        if (!mailId) {

            alert(
                "Mail ID is missing."
            );

            return;
        }


        try {

            setActionLoading(
                `restore-${mailId}`
            );


            const response =
                await fetch(
                    `${API_BASE_URL}/api/mail/${mailId}/restore`,
                    {
                        method:
                            "PUT",

                        credentials:
                            "include",

                        headers: {
                            Accept:
                                "application/json"
                        }
                    }
                );


            const responseText =
                await response.text();


            console.log(
                "RESTORE STATUS:",
                response.status
            );

            console.log(
                "RESTORE RESPONSE:",
                responseText
            );


            if (!response.ok) {

                throw new Error(
                    responseText ||
                    `Failed to restore mail (${response.status})`
                );
            }


            /*
             * Remove the deleted mail
             * from the current Trash UI.
             */

            setTrashMails(
                (previous) =>
                    previous.filter(
                        (item) => {

                            const itemId =
                                item.mailId ||
                                item.id;

                            return (
                                String(
                                    itemId
                                ) !==
                                String(
                                    mailId
                                )
                            );
                        }
                    )
            );


            alert(
                "Mail restored successfully."
            );


        } catch (error) {

            console.error(
                "Restore mail error:",
                error
            );

            alert(
                error.message ||
                "Failed to restore mail."
            );

        } finally {

            setActionLoading(
                null
            );
        }
    };


    // =========================================================
    // PERMANENT DELETE
    // =========================================================

    const handlePermanentDelete =
        async (
            mail
        ) => {

            const confirmed =
                window.confirm(
                    "Permanently delete this mail?\n\nThis action cannot be undone."
                );

            if (!confirmed) {
                return;
            }


            const mailId =
                mail.mailId ||
                mail.id;


            if (!mailId) {

                alert(
                    "Mail ID is missing."
                );

                return;
            }


            try {

                setActionLoading(
                    `delete-${mailId}`
                );


                console.log(
                    "PERMANENT DELETE MAIL ID:",
                    mailId
                );


                const response =
                    await fetch(
                        `${API_BASE_URL}/api/mail/${mailId}/permanent`,
                        {
                            method:
                                "DELETE",

                            credentials:
                                "include",

                            headers: {
                                Accept:
                                    "application/json"
                            }
                        }
                    );


                const responseText =
                    await response.text();


                console.log(
                    "PERMANENT DELETE STATUS:",
                    response.status
                );

                console.log(
                    "PERMANENT DELETE RESPONSE:",
                    responseText
                );


                if (!response.ok) {

                    throw new Error(
                        responseText ||
                        `Failed to permanently delete mail (${response.status})`
                    );
                }


                setTrashMails(
                    (previous) =>
                        previous.filter(
                            (item) => {

                                const itemId =
                                    item.mailId ||
                                    item.id;

                                return (
                                    String(
                                        itemId
                                    ) !==
                                    String(
                                        mailId
                                    )
                                );
                            }
                        )
                );


                alert(
                    "Mail permanently deleted successfully."
                );


            } catch (error) {

                console.error(
                    "Permanent delete error:",
                    error
                );

                alert(
                    error.message ||
                    "Failed to permanently delete mail."
                );

            } finally {

                setActionLoading(
                    null
                );
            }
        };


    // =========================================================
    // RESTORE ALL
    // =========================================================

    const handleRestoreAll =
        async () => {

            if (
                trashMails.length === 0
            ) {
                return;
            }


            const confirmed =
                window.confirm(
                    "Restore all deleted mails?"
                );


            if (!confirmed) {
                return;
            }


            try {

                setActionLoading(
                    "restore-all"
                );


                /*
                 * Use the existing
                 * individual restore
                 * endpoint.
                 */

                for (
                    const mail
                    of trashMails
                ) {

                    const mailId =
                        mail.mailId ||
                        mail.id;


                    if (!mailId) {
                        continue;
                    }


                    const response =
                        await fetch(
                            `${API_BASE_URL}/api/mail/${mailId}/restore`,
                            {
                                method:
                                    "PUT",

                                credentials:
                                    "include",

                                headers: {
                                    Accept:
                                        "application/json"
                                }
                            }
                        );


                    if (!response.ok) {

                        const text =
                            await response.text();

                        throw new Error(
                            text ||
                            `Failed to restore mail ${mailId}`
                        );
                    }
                }


                setTrashMails(
                    []
                );


                alert(
                    "All mails restored successfully."
                );


            } catch (error) {

                console.error(
                    "Restore all error:",
                    error
                );


                alert(
                    error.message ||
                    "Failed to restore all mails."
                );


                fetchTrashMails();


            } finally {

                setActionLoading(
                    null
                );
            }
        };


    // =========================================================
    // RENDER
    // =========================================================

    return (

        <div
            className={
                styles.pageContainer
            }
        >

            {/* =================================================
                HEADER
            ================================================= */}

            <div
                className={
                    styles.pageHeader
                }
            >

                <div>

                    <h1>
                        Trash
                    </h1>

                    <span>
                        {trashMails.length}
                        {" "}
                        deleted items
                    </span>

                </div>


                <div
                    className={
                        styles.headerActions
                    }
                >

                    <div
                        className={
                            styles.searchBox
                        }
                    >

                        <Search
                            size={16}
                        />

                        <input
                            type="text"
                            placeholder="Search trash..."
                            value={search}
                            onChange={(e) => {

                                setSearch(
                                    e.target.value
                                );

                                setPage(
                                    1
                                );
                            }}
                        />

                    </div>


                    <button
                        className={
                            styles.filterButton
                        }
                        onClick={() =>
                            setShowFilter(
                                !showFilter
                            )
                        }
                    >

                        <Filter
                            size={15}
                        />

                        Filter

                    </button>

                </div>

            </div>


            {/* =================================================
                FILTER
            ================================================= */}

            {showFilter && (

                <div
                    className={
                        styles.filterPanel
                    }
                >

                    <button
                        className={
                            styles.filterOption
                        }
                        onClick={() => {

                            setSearch("");

                            setPage(
                                1
                            );

                            setShowFilter(
                                false
                            );
                        }}
                    >
                        All Deleted Items
                    </button>

                </div>

            )}


            {/* =================================================
                ERROR
            ================================================= */}

            {error && (

                <div
                    className={
                        styles.error
                    }
                >
                    {error}
                </div>

            )}


            {/* =================================================
                TABLE
            ================================================= */}

            <div
                className={
                    styles.tableCard
                }
            >

                <table
                    className={
                        styles.mailTable
                    }
                >

                    <thead>

                        <tr>

                            <th>
                                Subject
                            </th>

                            <th>
                                Deleted On
                            </th>

                            <th
                                className={
                                    styles.actionHeader
                                }
                            >
                                Action
                            </th>

                        </tr>

                    </thead>


                    <tbody>

                        {loading ? (

                            <tr>

                                <td
                                    colSpan="3"
                                    className={
                                        styles.noRecords
                                    }
                                >
                                    Loading trash...
                                </td>

                            </tr>

                        ) : displayedMails.length >
                          0 ? (

                            displayedMails.map(
                                (mail) => {

                                    const dateValue =
                                        mail.deletedAt ||
                                        mail.deletedOn ||
                                        mail.createdAt;

                                    const {
                                        date,
                                        time
                                    } =
                                        formatDate(
                                            dateValue
                                        );


                                    const restoreId =
                                        mail.mailId ||
                                        mail.id;


                                    return (

                                        <tr
                                            key={
                                                mail.threadId ||
                                                mail.id
                                            }
                                        >

                                            {/* SUBJECT */}

                                            <td
                                                className={
                                                    styles.draftSubject
                                                }
                                                onClick={() =>
                                                    openMail(
                                                        mail
                                                    )
                                                }
                                                style={{
                                                    cursor:
                                                        "pointer"
                                                }}
                                            >

                                                <div>

                                                    <strong>
                                                        {
                                                            mail.subject ||
                                                            "(No Subject)"
                                                        }
                                                    </strong>


                                                    {mail.messageCount >
                                                        1 && (

                                                        <span
                                                            style={{
                                                                marginLeft:
                                                                    "8px"
                                                            }}
                                                        >
                                                            (
                                                            {
                                                                mail.messageCount
                                                            }
                                                            )
                                                        </span>

                                                    )}

                                                </div>


                                                <small>

                                                    {getPreview(
                                                        mail.body
                                                    )}

                                                </small>

                                            </td>


                                            {/* DATE */}

                                            <td>

                                                <div
                                                    className={
                                                        styles.dateCell
                                                    }
                                                >

                                                    <span>
                                                        {
                                                            date
                                                        }
                                                    </span>

                                                    <small>
                                                        {
                                                            time
                                                        }
                                                    </small>

                                                </div>

                                            </td>


                                            {/* ACTIONS */}

                                            <td>

                                                <div
                                                    className={
                                                        styles.rowActions
                                                    }
                                                >

                                                    {/* RESTORE */}

                                                    <button
                                                        className={
                                                            styles.iconButton
                                                        }
                                                        title="Restore"
                                                        disabled={
                                                            actionLoading ===
                                                                `restore-${restoreId}` ||
                                                            actionLoading ===
                                                                "restore-all"
                                                        }
                                                        onClick={() =>
                                                            handleRestore(
                                                                mail
                                                            )
                                                        }
                                                    >

                                                        <RotateCcw
                                                            size={15}
                                                        />

                                                    </button>


                                                    {/* PERMANENT DELETE */}

                                                    <button
                                                        className={`${styles.iconButton} ${styles.deleteIcon}`}
                                                        title="Delete Permanently"
                                                        disabled={
                                                            actionLoading ===
                                                            `delete-${restoreId}`
                                                        }
                                                        onClick={() =>
                                                            handlePermanentDelete(
                                                                mail
                                                            )
                                                        }
                                                    >

                                                        <Trash2
                                                            size={15}
                                                        />

                                                    </button>

                                                </div>

                                            </td>

                                        </tr>

                                    );
                                }
                            )

                        ) : (

                            <tr>

                                <td
                                    colSpan="3"
                                    className={
                                        styles.noRecords
                                    }
                                >
                                    Trash is empty
                                </td>

                            </tr>

                        )}

                    </tbody>

                </table>

            </div>


            {/* =================================================
                FOOTER
            ================================================= */}

            <div
                className={
                    styles.tableFooter
                }
            >

                <div
                    className={
                        styles.entriesInfo
                    }
                >

                    Showing{" "}

                    {filteredMails.length ===
                    0
                        ? 0
                        : startIndex + 1}

                    {" - "}

                    {Math.min(
                        startIndex +
                        entriesPerPage,
                        filteredMails.length
                    )}

                    {" "}
                    of{" "}

                    {filteredMails.length}

                    {" "}
                    entries

                </div>


                <div
                    className={
                        styles.pagination
                    }
                >

                    <button
                        disabled={
                            currentPage ===
                            1
                        }
                        onClick={() =>
                            setPage(
                                (p) =>
                                    p - 1
                            )
                        }
                    >

                        <ChevronLeft
                            size={15}
                        />

                    </button>


                    {Array.from(
                        {
                            length:
                                totalPages
                        },
                        (_, i) =>
                            i + 1
                    ).map(
                        (number) => (

                            <button
                                key={
                                    number
                                }
                                className={
                                    currentPage ===
                                    number
                                        ? styles.activePage
                                        : ""
                                }
                                onClick={() =>
                                    setPage(
                                        number
                                    )
                                }
                            >

                                {
                                    number
                                }

                            </button>

                        )
                    )}


                    <button
                        disabled={
                            currentPage ===
                            totalPages
                        }
                        onClick={() =>
                            setPage(
                                (p) =>
                                    p + 1
                            )
                        }
                    >

                        <ChevronRight
                            size={15}
                        />

                    </button>

                </div>


                {/* RESTORE ALL */}

                <button
                    className={
                        styles.restoreAllButton
                    }
                    onClick={
                        handleRestoreAll
                    }
                    disabled={
                        trashMails.length ===
                            0 ||
                        actionLoading ===
                            "restore-all"
                    }
                >

                    <RotateCcw
                        size={14}
                    />

                    Restore All

                </button>

            </div>


            {/* =================================================
                THREAD PREVIEW
            ================================================= */}

            {showPreview &&
                selectedMail && (

                    <div
                        className={
                            styles.previewOverlay
                        }
                    >

                        <div
                            className={
                                styles.previewPanel
                            }
                        >

                            {/* PREVIEW HEADER */}

                            <div
                                className={
                                    styles.previewHeader
                                }
                            >

                                <div>

                                    <h2>
                                        {
                                            selectedMail.subject ||
                                            "(No Subject)"
                                        }
                                    </h2>

                                    {selectedMail.threadId && (

                                        <small>
                                            Thread ID:{" "}
                                            {
                                                selectedMail.threadId
                                            }
                                        </small>

                                    )}

                                </div>


                                <button
                                    className={
                                        styles.iconButton
                                    }
                                    onClick={
                                        closePreview
                                    }
                                >

                                    <X
                                        size={18}
                                    />

                                </button>

                            </div>


                            {/* THREAD */}

                            <div
                                className={
                                    styles.threadMessages
                                }
                            >

                                {selectedMail.messages &&
                                selectedMail.messages.length >
                                    0 ? (

                                    selectedMail.messages.map(
                                        (
                                            message,
                                            index
                                        ) => {

                                            const sender =
                                                getSenderEmail(
                                                    message
                                                );

                                            const messageDate =
                                                message.sentAt ||
                                                message.createdAt ||
                                                message.deletedAt ||
                                                "";


                                            return (

                                                <div
                                                    key={
                                                        message.id ||
                                                        index
                                                    }
                                                    className={
                                                        styles.threadMessage
                                                    }
                                                >

                                                    <div
                                                        className={
                                                            styles.messageHeader
                                                        }
                                                    >

                                                        <div>

                                                            <strong>
                                                                {
                                                                    sender ||
                                                                    "Unknown sender"
                                                                }
                                                            </strong>


                                                            {message.mailAction && (

                                                                <span
                                                                    style={{
                                                                        marginLeft:
                                                                            "8px"
                                                                    }}
                                                                >
                                                                    [
                                                                    {
                                                                        message.mailAction
                                                                    }
                                                                    ]
                                                                </span>

                                                            )}

                                                        </div>


                                                        <small>
                                                            {
                                                                formatDate(
                                                                    messageDate
                                                                ).date
                                                            }

                                                            {" "}

                                                            {
                                                                formatDate(
                                                                    messageDate
                                                                ).time
                                                            }
                                                        </small>

                                                    </div>


                                                    <div
                                                        className={
                                                            styles.messageRecipients
                                                        }
                                                    >

                                                        <strong>
                                                            To:
                                                        </strong>

                                                        {" "}

                                                        {convertEmailsToArray(
                                                            message.to
                                                        ).join(
                                                            ", "
                                                        )}

                                                    </div>


                                                    {convertEmailsToArray(
                                                        message.cc
                                                    ).length >
                                                        0 && (

                                                        <div
                                                            className={
                                                                styles.messageRecipients
                                                            }
                                                        >

                                                            <strong>
                                                                Cc:
                                                            </strong>

                                                            {" "}

                                                            {convertEmailsToArray(
                                                                message.cc
                                                            ).join(
                                                                ", "
                                                            )}

                                                        </div>

                                                    )}


                                                    <div
                                                        className={
                                                            styles.messageBody
                                                        }
                                                        dangerouslySetInnerHTML={{
                                                            __html:
                                                                message.body ||
                                                                ""
                                                        }}
                                                    />

                                                </div>

                                            );
                                        }
                                    )

                                ) : (

                                    <div
                                        className={
                                            styles.messageBody
                                        }
                                        dangerouslySetInnerHTML={{
                                            __html:
                                                selectedMail.body ||
                                                ""
                                        }}
                                    />

                                )}

                            </div>


                            {/* PREVIEW ACTIONS */}

                            <div
                                className={
                                    styles.previewActions
                                }
                            >

                                <button
                                    onClick={
                                        handleReply
                                    }
                                >

                                    <Reply
                                        size={15}
                                    />

                                    Reply

                                </button>


                                <button
                                    onClick={
                                        handleReplyAll
                                    }
                                >

                                    <ReplyAll
                                        size={15}
                                    />

                                    Reply All

                                </button>


                                <button
                                    onClick={
                                        handleForward
                                    }
                                >

                                    <Forward
                                        size={15}
                                    />

                                    Forward

                                </button>

                            </div>

                        </div>

                    </div>

                )}


            {/* =================================================
                REPLY / FORWARD COMPOSER
            ================================================= */}

            {actionMode && (

                <div
                    className={
                        styles.previewOverlay
                    }
                >

                    <div
                        className={
                            styles.actionComposer
                        }
                    >

                        {/* HEADER */}

                        <div
                            className={
                                styles.previewHeader
                            }
                        >

                            <h2>

                                {actionMode ===
                                "REPLY"
                                    ? "Reply"
                                    : actionMode ===
                                      "REPLY_ALL"
                                    ? "Reply All"
                                    : "Forward"}

                            </h2>


                            <button
                                className={
                                    styles.iconButton
                                }
                                onClick={
                                    closeActionComposer
                                }
                            >

                                <X
                                    size={18}
                                />

                            </button>

                        </div>


                        {/* FIELDS */}

                        <div
                            className={
                                styles.actionFields
                            }
                        >

                            <input
                                type="text"
                                value={
                                    actionTo
                                }
                                onChange={(e) =>
                                    setActionTo(
                                        e.target.value
                                    )
                                }
                                placeholder="To"
                            />


                            <input
                                type="text"
                                value={
                                    actionCc
                                }
                                onChange={(e) =>
                                    setActionCc(
                                        e.target.value
                                    )
                                }
                                placeholder="Cc"
                            />


                            <input
                                type="text"
                                value={
                                    actionBcc
                                }
                                onChange={(e) =>
                                    setActionBcc(
                                        e.target.value
                                    )
                                }
                                placeholder="Bcc"
                            />


                            <input
                                type="text"
                                value={
                                    actionSubject
                                }
                                onChange={(e) =>
                                    setActionSubject(
                                        e.target.value
                                    )
                                }
                                placeholder="Subject"
                            />


                            <textarea
                                value={
                                    actionBody
                                }
                                onChange={(e) =>
                                    setActionBody(
                                        e.target.value
                                    )
                                }
                                placeholder="Write your message..."
                                rows={12}
                            />

                        </div>


                        {/* QUOTED MAIL */}

                        {quotedBody && (

                            <div
                                className={
                                    styles.quotedMail
                                }
                            >

                                <div>

                                    On{" "}

                                    {
                                        quotedDate
                                    }

                                    {" "}

                                    {
                                        quotedSender
                                    }

                                    {" "}
                                    wrote:

                                </div>


                                <div
                                    dangerouslySetInnerHTML={{
                                        __html:
                                            quotedBody
                                    }}
                                />

                            </div>

                        )}


                        {/* FOOTER */}

                        <div
                            className={
                                styles.composerFooter
                            }
                        >

                            <button
                                onClick={
                                    handleActionSend
                                }
                                disabled={
                                    actionSending
                                }
                            >

                                <Send
                                    size={15}
                                />

                                {actionSending
                                    ? "Sending..."
                                    : "Send"}

                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>
    );
}