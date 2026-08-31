
import React, {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    Star,
    Paperclip,
    Filter,
    RefreshCw,
    ChevronLeft,
    Reply,
    ReplyAll,
    Forward,
    X,
    Send,
} from "lucide-react";

import styles from "./Important.module.css";
import { API_BASE_URL } from "../../../config.js";

export default function Starred() {

    // =========================================================
    // STATES
    // =========================================================

    const [mails, setMails] = useState([]);
    const [search, setSearch] = useState("");
    const [selectedMail, setSelectedMail] = useState(null);
    const [showPreview, setShowPreview] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [actionMode, setActionMode] = useState(null);

    const [actionTo, setActionTo] = useState("");
    const [actionCc, setActionCc] = useState("");
    const [actionBcc, setActionBcc] = useState("");
    const [actionSubject, setActionSubject] = useState("");
    const [actionBody, setActionBody] = useState("");

    const [quotedBody, setQuotedBody] = useState("");
    const [quotedSender, setQuotedSender] = useState("");
    const [quotedDate, setQuotedDate] = useState("");

    const [actionSending, setActionSending] = useState(false);


    // =========================================================
    // LOGGED-IN USER
    // =========================================================

    const getLoggedInUserId = () => {
        return (
            sessionStorage.getItem("userId") ||
            localStorage.getItem("userId") ||
            ""
        );
    };

    const getLoggedInUserEmail = () => {
        return (
            sessionStorage.getItem("emailId") ||
            localStorage.getItem("emailId") ||
            sessionStorage.getItem("email") ||
            localStorage.getItem("email") ||
            ""
        );
    };


    // =========================================================
    // GENERIC VALUE
    // =========================================================

    const getValue = (object, keys) => {

        if (!object) {
            return null;
        }

        for (const key of keys) {

            const value = object[key];

            if (
                value !== undefined &&
                value !== null &&
                String(value).trim() !== ""
            ) {
                return value;
            }
        }

        return null;
    };


    // =========================================================
    // BOOLEAN
    // =========================================================

    const getBooleanValue = (object, keys) => {

        const value = getValue(object, keys);

        return (
            value === true ||
            value === "true" ||
            value === 1 ||
            value === "1"
        );
    };


    // =========================================================
    // EMAIL VALIDATION
    // =========================================================

    const isEmail = (value) => {

        if (!value) {
            return false;
        }

        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
            String(value).trim()
        );
    };


    // =========================================================
    // EXTRACT EMAIL
    // =========================================================
    // This is the important part.
    //
    // Backend may return:
    //
    // "abc@test.com"
    //
    // OR
    //
    // {
    //     email: "abc@test.com",
    //     userId: "123"
    // }
    //
    // OR
    //
    // {
    //     emailId: "abc@test.com",
    //     userId: "123"
    // }
    //
    // We ALWAYS prefer email over userId.
    // =========================================================

    const extractEmail = (value) => {

        if (!value) {
            return "";
        }

        // String
        if (typeof value === "string") {

            const trimmed = value.trim();

            if (isEmail(trimmed)) {
                return trimmed;
            }

            return "";
        }

        // Array
        if (Array.isArray(value)) {

            const emails = value
                .map((item) => extractEmail(item))
                .filter(Boolean);

            return [...new Set(emails)].join(", ");
        }

        // Object
        if (typeof value === "object") {

            const email =
                value.email ||
                value.emailId ||
                value.mail ||
                value.mailId ||
                value.senderEmail ||
                value.recipientEmail ||
                value.toEmail ||
                value.fromEmail ||
                value.user?.email ||
                value.user?.emailId ||
                value.sender?.email ||
                value.sender?.emailId ||
                value.recipient?.email ||
                value.recipient?.emailId;

            if (email && isEmail(email)) {
                return String(email).trim();
            }
        }

        return "";
    };


    // =========================================================
    // EMAIL LIST
    // =========================================================

    const formatEmailList = (value) => {

        if (!value) {
            return "";
        }

        if (Array.isArray(value)) {

            return value
                .map((item) => extractEmail(item))
                .filter(Boolean)
                .join(", ");
        }

        return extractEmail(value);
    };


    // =========================================================
    // EMAIL ARRAY
    // =========================================================

    const convertEmailsToArray = (value) => {

        if (!value) {
            return [];
        }

        if (Array.isArray(value)) {

            return value
                .map((item) => extractEmail(item))
                .filter(Boolean);
        }

        return String(value)
            .split(/[;,]/)
            .map((email) => email.trim())
            .filter(Boolean)
            .filter((email) => isEmail(email));
    };


    // =========================================================
    // DATE
    // =========================================================

    const formatDate = (dateValue) => {

        if (!dateValue) {
            return {
                date: "",
                time: "",
            };
        }

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return {
                date: String(dateValue),
                time: "",
            };
        }

        return {
            date: date.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
            }),

            time: date.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
            }),
        };
    };


    // =========================================================
    // RESPONSE DATE
    // =========================================================

    const formatResponseDate = (dateValue) => {

        if (!dateValue) {
            return "";
        }

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return String(dateValue);
        }

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };


    // =========================================================
    // PREVIEW
    // =========================================================

    const getPreview = (body) => {

        if (!body) {
            return "";
        }

        const text = String(body)
            .replace(/<[^>]*>/g, " ")
            .replace(/\s+/g, " ")
            .trim();

        return text.length > 100
            ? `${text.substring(0, 100)}...`
            : text;
    };


    // =========================================================
    // SENDER EMAIL
    // =========================================================

    const getSenderEmail = (mail) => {

        if (!mail) {
            return "";
        }

        // Direct fields
        const directEmail =
            extractEmail(mail.senderEmail) ||
            extractEmail(mail.emailId) ||
            extractEmail(mail.fromEmail) ||
            extractEmail(mail.from);

        if (directEmail) {
            return directEmail;
        }

        // Nested sender
        const nestedSender =
            extractEmail(mail.sender) ||
            extractEmail(mail.fromUser);

        if (nestedSender) {
            return nestedSender;
        }

        // Original recipient / wrapper
        const originalRecipient =
            extractEmail(mail.originalRecipient);

        if (originalRecipient) {
            return originalRecipient;
        }

        return "";
    };


    // =========================================================
    // NORMALIZE MAIL
    // =========================================================

    const normalizeMail = (item) => {

        const mail =
            item?.mail ||
            item?.mailEntity ||
            item?.mailData ||
            item;

        // -----------------------------------------------------
        // ID
        // -----------------------------------------------------

        const mailId =
            getValue(mail, [
                "id",
                "mailId",
                "mailID",
                "mail_id",
            ]) ||
            getValue(item, [
                "mailId",
                "mailID",
                "mail_id",
                "mailIdFk",
                "mail_id_fk",
                "id",
            ]);


        // -----------------------------------------------------
        // SENDER EMAIL
        // -----------------------------------------------------

        const senderEmail =
            getSenderEmail(mail) ||
            getSenderEmail(item);


        // -----------------------------------------------------
        // SENDER ID
        // -----------------------------------------------------

        const senderId =
            getValue(mail, [
                "senderId",
                "senderID",
                "sender_id",
            ]) ||
            getValue(item, [
                "senderId",
                "senderID",
                "sender_id",
            ]);


        // -----------------------------------------------------
        // SUBJECT
        // -----------------------------------------------------

        const subject =
            getValue(mail, [
                "subject",
                "mailSubject",
                "title",
                "mail_subject",
            ]) ||
            getValue(item, [
                "subject",
                "mailSubject",
                "title",
                "mail_subject",
            ]) ||
            "(No Subject)";


        // -----------------------------------------------------
        // BODY
        // -----------------------------------------------------

        const body =
            getValue(mail, [
                "body",
                "content",
                "message",
                "mailBody",
                "mail_body",
            ]) ||
            getValue(item, [
                "body",
                "content",
                "message",
                "mailBody",
                "mail_body",
            ]) ||
            "";


        // -----------------------------------------------------
        // TO
        // -----------------------------------------------------

        let to =
            getValue(mail, [
                "to",
                "toEmails",
                "toEmail",
                "recipients",
                "recipientList",
                "mailRecipients",
            ]) ||
            getValue(item, [
                "to",
                "toEmails",
                "toEmail",
                "recipients",
                "recipientList",
                "mailRecipients",
            ]) ||
            [];

        // Convert recipient objects into email strings
        to = formatEmailList(to);


        // -----------------------------------------------------
        // CC
        // -----------------------------------------------------

        let cc =
            getValue(mail, [
                "cc",
                "ccEmails",
                "ccEmail",
                "ccRecipients",
            ]) ||
            getValue(item, [
                "cc",
                "ccEmails",
                "ccEmail",
                "ccRecipients",
            ]) ||
            [];

        cc = formatEmailList(cc);


        // -----------------------------------------------------
        // BCC
        // -----------------------------------------------------

        let bcc =
            getValue(mail, [
                "bcc",
                "bccEmails",
                "bccEmail",
                "bccRecipients",
            ]) ||
            getValue(item, [
                "bcc",
                "bccEmails",
                "bccEmail",
                "bccRecipients",
            ]) ||
            [];

        bcc = formatEmailList(bcc);


        // -----------------------------------------------------
        // TAGS
        // -----------------------------------------------------

        let tags =
            getValue(mail, ["tags"]) ||
            getValue(item, ["tags"]) ||
            [];

        if (!Array.isArray(tags)) {
            tags = [];
        }

        tags = tags.map((tag) => {

            if (
                typeof tag === "string" &&
                tag.startsWith("#")
            ) {
                return tag.substring(1);
            }

            if (
                typeof tag === "object"
            ) {
                return (
                    tag.name ||
                    tag.tagName ||
                    tag.value ||
                    String(tag)
                );
            }

            return String(tag);
        });


        // -----------------------------------------------------
        // ATTACHMENTS
        // -----------------------------------------------------

        let attachments =
            getValue(mail, [
                "attachments",
                "mailAttachments",
                "attachmentList",
            ]) ||
            getValue(item, [
                "attachments",
                "mailAttachments",
                "attachmentList",
            ]) ||
            [];

        if (!Array.isArray(attachments)) {
            attachments = [];
        }


        // -----------------------------------------------------
        // REPOSITORY DOCUMENTS
        // -----------------------------------------------------

        let repositoryDocumentIds =
            getValue(mail, [
                "repositoryDocumentIds",
                "repository_document_ids",
            ]) ||
            getValue(item, [
                "repositoryDocumentIds",
                "repository_document_ids",
            ]) ||
            [];

        if (!Array.isArray(repositoryDocumentIds)) {
            repositoryDocumentIds = [];
        }


        // -----------------------------------------------------
        // LINKED DOCUMENTS
        // -----------------------------------------------------

        let linkedDocumentIds =
            getValue(mail, [
                "linkedDocumentIds",
                "linked_document_ids",
            ]) ||
            getValue(item, [
                "linkedDocumentIds",
                "linked_document_ids",
            ]) ||
            [];

        if (!Array.isArray(linkedDocumentIds)) {
            linkedDocumentIds = [];
        }


        // -----------------------------------------------------
        // STARRED
        // -----------------------------------------------------

        const starred =
            getBooleanValue(item, [
                "starred",
                "isStarred",
                "important",
            ]) ||
            getBooleanValue(mail, [
                "starred",
                "isStarred",
                "important",
            ]);


        // -----------------------------------------------------
        // REQUIRED RESPONSE
        // -----------------------------------------------------

        const requiredResponse =
            getBooleanValue(mail, [
                "requiredResponse",
                "requiresResponse",
                "required_response",
                "requires_response",
            ]) ||
            getBooleanValue(item, [
                "requiredResponse",
                "requiresResponse",
                "required_response",
                "requires_response",
            ]);


        // -----------------------------------------------------
        // DATES
        // -----------------------------------------------------

        const createdAt =
            getValue(mail, [
                "createdAt",
                "createdDate",
                "created_at",
            ]) ||
            getValue(item, [
                "createdAt",
                "createdDate",
                "created_at",
            ]);

        const sentAt =
            getValue(mail, [
                "sentAt",
                "sentDate",
                "sent_at",
            ]) ||
            getValue(item, [
                "sentAt",
                "sentDate",
                "sent_at",
            ]);


        // -----------------------------------------------------
        // RESPONSE
        // -----------------------------------------------------

        const responseDate =
            getValue(mail, [
                "responseDate",
                "response_date",
                "targetResponseDate",
                "target_response_date",
            ]) ||
            getValue(item, [
                "responseDate",
                "response_date",
                "targetResponseDate",
                "target_response_date",
            ]) ||
            "";


        // -----------------------------------------------------
        // RETURN
        // -----------------------------------------------------

        return {

            id: mailId,

            // IMPORTANT:
            // Never display senderId.
            from:
                senderEmail ||
                "Unknown Sender",

            senderEmail:
                senderEmail || "",

            senderId:
                senderId || "",

            subject:
                String(subject),

            body:
                String(body),

            preview:
                getPreview(body),

            referenceId:
                getValue(mail, [
                    "referenceId",
                    "referenceID",
                    "reference_id",
                ]) || "",

            category:
                getValue(mail, [
                    "category",
                    "mailCategory",
                    "mail_category",
                ]) || "",

            priority:
                String(
                    getValue(mail, [
                        "priority",
                        "mailPriority",
                        "mail_priority",
                    ]) || "NORMAL"
                ).toUpperCase(),

            requiredResponse,

            responseDate,

            createdAt,

            sentAt,

            starred,

            important: starred,

            to,

            cc,

            bcc,

            tags,

            attachments,

            repositoryDocumentIds,

            linkedDocumentIds,

            originalMail: mail,

            originalRecipient: item,
        };
    };


    // =========================================================
    // FETCH STARRED
    // =========================================================

    const fetchStarred = async () => {

        try {

            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_BASE_URL}/api/mail/starred`,
                {
                    method: "GET",
                    credentials: "include",
                    headers: {
                        Accept: "application/json",
                    },
                }
            );

            const responseText =
                await response.text();

            console.log(
                "STARRED STATUS:",
                response.status
            );

            console.log(
                "STARRED RESPONSE:",
                responseText
            );

            if (!response.ok) {

                throw new Error(
                    responseText ||
                    `Failed to load starred mails (${response.status})`
                );
            }

            const data = responseText
                ? JSON.parse(responseText)
                : [];

            if (!Array.isArray(data)) {

                throw new Error(
                    "Starred response is not an array"
                );
            }

            setMails(data);

        } catch (err) {

            console.error(
                "Starred error:",
                err
            );

            setError(
                err.message ||
                "Failed to load starred mails"
            );

            setMails([]);

        } finally {

            setLoading(false);
        }
    };


    // =========================================================
    // LOAD
    // =========================================================

    useEffect(() => {

        fetchStarred();

    }, []);


    // =========================================================
    // FORMATTED MAILS
    // =========================================================

    const formattedMails = useMemo(() => {

        return mails.map(normalizeMail);

    }, [mails]);


    // =========================================================
    // SEARCH
    // =========================================================

    const filteredMails = useMemo(() => {

        const value =
            search.toLowerCase().trim();

        if (!value) {
            return formattedMails;
        }

        return formattedMails.filter(
            (mail) =>

                mail.from
                    ?.toLowerCase()
                    .includes(value) ||

                mail.subject
                    ?.toLowerCase()
                    .includes(value) ||

                mail.preview
                    ?.toLowerCase()
                    .includes(value) ||

                mail.referenceId
                    ?.toLowerCase()
                    .includes(value) ||

                mail.category
                    ?.toLowerCase()
                    .includes(value) ||

                mail.priority
                    ?.toLowerCase()
                    .includes(value) ||

                mail.tags?.some((tag) =>
                    tag
                        .toLowerCase()
                        .includes(value)
                )
        );

    }, [formattedMails, search]);


    // =========================================================
    // PREPARE QUOTED MAIL
    // =========================================================

    const prepareQuotedMail = (mail) => {

        if (!mail) {

            setQuotedBody("");
            setQuotedSender("");
            setQuotedDate("");

            return;
        }

        setQuotedBody(
            mail.body || ""
        );

        setQuotedSender(
            getSenderEmail(mail) ||
            "Unknown sender"
        );

        const dateValue =
            mail.sentAt ||
            mail.createdAt;

        if (dateValue) {

            const date =
                new Date(dateValue);

            setQuotedDate(
                Number.isNaN(date.getTime())
                    ? String(dateValue)
                    : date.toLocaleString("en-IN")
            );

        } else {

            setQuotedDate("");
        }
    };


    // =========================================================
    // OPEN MAIL
    // =========================================================

    const openMail = (mail) => {

        setSelectedMail(mail);
        setShowPreview(true);
    };


    // =========================================================
    // CLOSE PREVIEW
    // =========================================================

    const closePreview = () => {

        setSelectedMail(null);
        setShowPreview(false);

        closeActionComposer();
    };


    // =========================================================
    // CLOSE ACTION COMPOSER
    // =========================================================

    const closeActionComposer = () => {

        setActionMode(null);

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
    // REPLY
    // =========================================================
    // Gmail behavior:
    //
    // To = sender email
    //
    // NEVER senderId.
    // =========================================================

    const handleReply = () => {

        if (!selectedMail) {
            return;
        }

        const senderEmail =
            getSenderEmail(selectedMail);

        console.log(
            "REPLY TO EMAIL:",
            senderEmail
        );

        setActionMode("REPLY");

        setActionTo(
            senderEmail || ""
        );

        setActionCc("");
        setActionBcc("");

        setActionSubject(
            selectedMail.subject?.startsWith("Re:")
                ? selectedMail.subject
                : `Re: ${selectedMail.subject || ""}`
        );

        setActionBody("");

        prepareQuotedMail(
            selectedMail
        );
    };


    // =========================================================
    // REPLY ALL
    // =========================================================

    const handleReplyAll = () => {

        if (!selectedMail) {
            return;
        }

        const currentUserEmail =
            getLoggedInUserEmail()
                .trim()
                .toLowerCase();

        const senderEmail =
            getSenderEmail(selectedMail);

        const toList =
            convertEmailsToArray(
                selectedMail.to
            );

        const ccList =
            convertEmailsToArray(
                selectedMail.cc
            );

        // Sender + original To recipients
        const recipients = [
            senderEmail,
            ...toList,
        ].filter(Boolean);

        const uniqueTo = [
            ...new Set(
                recipients
                    .map((email) =>
                        email.trim()
                    )
                    .filter(
                        (email) =>
                            email.toLowerCase() !==
                            currentUserEmail
                    )
            ),
        ];

        const uniqueCc = [
            ...new Set(
                ccList
                    .map((email) =>
                        email.trim()
                    )
                    .filter(
                        (email) =>
                            email.toLowerCase() !==
                            currentUserEmail
                    )
            ),
        ];

        console.log(
            "REPLY ALL TO:",
            uniqueTo
        );

        console.log(
            "REPLY ALL CC:",
            uniqueCc
        );

        setActionMode("REPLY_ALL");

        setActionTo(
            uniqueTo.join(", ")
        );

        setActionCc(
            uniqueCc.join(", ")
        );

        setActionBcc("");

        setActionSubject(
            selectedMail.subject?.startsWith("Re:")
                ? selectedMail.subject
                : `Re: ${selectedMail.subject || ""}`
        );

        setActionBody("");

        prepareQuotedMail(
            selectedMail
        );
    };


    // =========================================================
    // FORWARD
    // =========================================================

    const handleForward = () => {

        if (!selectedMail) {
            return;
        }

        setActionMode("FORWARD");

        // Gmail style:
        // Forward starts with empty recipient.

        setActionTo("");
        setActionCc("");
        setActionBcc("");

        setActionSubject(
            selectedMail.subject?.startsWith("Fwd:")
                ? selectedMail.subject
                : `Fwd: ${selectedMail.subject || ""}`
        );

        setActionBody("");

        prepareQuotedMail(
            selectedMail
        );
    };


    // =========================================================
    // SEND ACTION
    // =========================================================

    const handleActionSend = async () => {

        if (!selectedMail?.id) {

            alert(
                "Mail ID is missing."
            );

            return;
        }

        if (!actionTo.trim()) {

            alert(
                "Recipient email is required."
            );

            return;
        }

        if (!actionBody.trim()) {

            alert(
                "Message is required."
            );

            return;
        }

        try {

            setActionSending(true);

            const requestBody = {

                to:
                    convertEmailsToArray(
                        actionTo
                    ),

                cc:
                    convertEmailsToArray(
                        actionCc
                    ),

                bcc:
                    convertEmailsToArray(
                        actionBcc
                    ),

                subject:
                    actionSubject.trim(),

                body:
                    actionBody.trim(),

                parentMailId:
                    selectedMail.id,
            };


            let endpoint = "";

            if (
                actionMode === "REPLY"
            ) {

                endpoint =
                    `${API_BASE_URL}/api/mail/${selectedMail.id}/reply`;

            } else if (
                actionMode === "REPLY_ALL"
            ) {

                endpoint =
                    `${API_BASE_URL}/api/mail/${selectedMail.id}/reply-all`;

            } else if (
                actionMode === "FORWARD"
            ) {

                endpoint =
                    `${API_BASE_URL}/api/mail/${selectedMail.id}/forward`;

            } else {

                throw new Error(
                    "Invalid mail action."
                );
            }


            console.log(
                "ACTION ENDPOINT:",
                endpoint
            );

            console.log(
                "ACTION REQUEST:",
                requestBody
            );


            const response =
                await fetch(
                    endpoint,
                    {
                        method: "POST",

                        credentials: "include",

                        headers: {
                            "Content-Type":
                                "application/json",

                            Accept:
                                "application/json",
                        },

                        body:
                            JSON.stringify(
                                requestBody
                            ),
                    }
                );


            const responseText =
                await response.text();


            if (!response.ok) {

                throw new Error(
                    responseText ||
                    `Request failed (${response.status})`
                );
            }


            alert(
                actionMode === "REPLY_ALL"
                    ? "Reply All sent successfully."
                    : actionMode === "FORWARD"
                        ? "Mail forwarded successfully."
                        : "Reply sent successfully."
            );


            closeActionComposer();

            await fetchStarred();


        } catch (err) {

            console.error(
                "Action send error:",
                err
            );

            alert(
                err.message ||
                "Failed to send mail."
            );

        } finally {

            setActionSending(false);
        }
    };


    // =========================================================
    // TOGGLE STAR / UNSTAR
    // =========================================================
    // On Starred page:
    //
    // Clicking star = remove from this page.
    // =========================================================

    
    // =========================================================
// TOGGLE STAR / UNSTAR
// =========================================================

const toggleStar = async (event, mail) => {
    event.stopPropagation();

    if (!mail?.id) {
        alert("Mail ID is missing.");
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/mail/${mail.id}/star`,
            {
                method: "PUT",
                credentials: "include",
                headers: {
                    Accept: "application/json",
                },
            }
        );

        const responseText = await response.text();

        console.log("STAR STATUS:", response.status);
        console.log("STAR RESPONSE:", responseText);

        if (!response.ok) {
            throw new Error(
                responseText ||
                `Failed to update star (${response.status})`
            );
        }

        // Backend should return true / false
        const starred =
            responseText === "true"
                ? true
                : responseText === "false"
                    ? false
                    : JSON.parse(responseText);

        console.log(
            "MAIL ID:",
            mail.id,
            "STARRED:",
            starred
        );

        // -------------------------------------------------
        // STARRED PAGE
        // If unstarred, remove immediately from the list.
        // -------------------------------------------------
        if (!starred) {
            setMails((prev) =>
                prev.filter((item) => {
                    const normalized = normalizeMail(item);

                    return (
                        String(normalized.id) !==
                        String(mail.id)
                    );
                })
            );

            // If this mail is currently open,
            // close the preview.
            if (
                selectedMail &&
                String(selectedMail.id) ===
                    String(mail.id)
            ) {
                closePreview();
            }
        } else {
            // Normally this won't happen on Starred page,
            // but keep the local state correct.
            setMails((prev) =>
                prev.map((item) => {
                    const normalized = normalizeMail(item);

                    if (
                        String(normalized.id) ===
                        String(mail.id)
                    ) {
                        return {
                            ...item,
                            starred: true,
                        };
                    }

                    return item;
                })
            );
        }

    } catch (error) {
        console.error(
            "Toggle star error:",
            error
        );

        alert(
            error.message ||
            "Failed to update star."
        );
    }
};
    
    const handleToggleStar = async (mail) => {
    if (!mail?.id) {
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/mail/${mail.id}/star`,
            {
                method: "PUT",
                credentials: "include",
                headers: {
                    Accept: "application/json",
                },
            }
        );

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(errorText || "Failed to update star");
        }

        const starred = await response.json();

        console.log(
            "STAR RESPONSE:",
            mail.id,
            starred
        );

        // Important page should contain only starred mails
        if (starred === false) {
            setMails((prev) =>
                prev.filter(
                    (item) => item.id !== mail.id
                )
            );
        } else {
            setMails((prev) =>
                prev.map((item) =>
                    item.id === mail.id
                        ? {
                              ...item,
                              starred: true,
                          }
                        : item
                )
            );
        }

    } catch (error) {
        console.error(
            "Toggle star failed:",
            error
        );
    }
};


    // =========================================================
    // LOADING
    // =========================================================

    if (loading) {

        return (
            <div className={styles.container}>
                <div className={styles.loading}>
                    Loading starred mails...
                </div>
            </div>
        );
    }


    // =========================================================
    // PREVIEW
    // =========================================================

    if (
        showPreview &&
        selectedMail
    ) {

        const sentDate =
            formatDate(
                selectedMail.sentAt ||
                selectedMail.createdAt
            );


        return (
            <div className={styles.container}>

                {/* =================================================
                    HEADER
                ================================================= */}

                <div className={styles.previewHeader}>

                    <button
                        className={
                            styles.backButton
                        }
                        onClick={
                            closePreview
                        }
                    >
                        <ChevronLeft
                            size={20}
                        />

                        Back to Starred
                    </button>


                    <div
                        className={
                            styles.previewActions
                        }
                    >

                        <button
                            onClick={
                                handleReply
                            }
                            title="Reply"
                        >
                            <Reply
                                size={18}
                            />
                        </button>


                        <button
                            onClick={
                                handleReplyAll
                            }
                            title="Reply All"
                        >
                            <ReplyAll
                                size={18}
                            />
                        </button>


                        <button
                            onClick={
                                handleForward
                            }
                            title="Forward"
                        >
                            <Forward
                                size={18}
                            />
                        </button>


                        <button
                            onClick={(event) =>
                                toggleStar(
                                    event,
                                    selectedMail
                                )
                            }
                            title="Remove Star"
                        >
                            <Star
                                size={18}
                                fill="#fbbf24"
                            />
                        </button>

                    </div>

                </div>


                {/* =================================================
                    MAIL DETAIL
                ================================================= */}

                <div
                    className={
                        styles.mailDetail
                    }
                >

                    {/* SUBJECT */}

                    <div
                        className={
                            styles.subjectRow
                        }
                    >

                        <div>

                            <h2>
                                {selectedMail.subject}
                            </h2>

                            {selectedMail.referenceId && (
                                <div
                                    className={
                                        styles.reference
                                    }
                                >
                                    Reference:{" "}
                                    {
                                        selectedMail.referenceId
                                    }
                                </div>
                            )}

                        </div>


                        <Star
                            size={22}
                            fill="#fbbf24"
                        />

                    </div>


                    {/* FROM */}

                    <div
                        className={
                            styles.mailMeta
                        }
                    >

                        <div
                            className={
                                styles.metaLabel
                            }
                        >
                            From
                        </div>

                        <div
                            className={
                                styles.metaValue
                            }
                        >
                            {
                                selectedMail.senderEmail ||
                                selectedMail.from
                            }
                        </div>

                    </div>


                    {/* TO */}

                    <div
                        className={
                            styles.mailMeta
                        }
                    >

                        <div
                            className={
                                styles.metaLabel
                            }
                        >
                            To
                        </div>

                        <div
                            className={
                                styles.metaValue
                            }
                        >
                            {
                                formatEmailList(
                                    selectedMail.to
                                )
                            }
                        </div>

                    </div>


                    {/* CC */}

                    {selectedMail.cc && (
                        <div
                            className={
                                styles.mailMeta
                            }
                        >

                            <div
                                className={
                                    styles.metaLabel
                                }
                            >
                                CC
                            </div>

                            <div
                                className={
                                    styles.metaValue
                                }
                            >
                                {
                                    formatEmailList(
                                        selectedMail.cc
                                    )
                                }
                            </div>

                        </div>
                    )}


                    {/* BCC */}

                    {selectedMail.bcc && (
                        <div
                            className={
                                styles.mailMeta
                            }
                        >

                            <div
                                className={
                                    styles.metaLabel
                                }
                            >
                                BCC
                            </div>

                            <div
                                className={
                                    styles.metaValue
                                }
                            >
                                {
                                    formatEmailList(
                                        selectedMail.bcc
                                    )
                                }
                            </div>

                        </div>
                    )}


                    {/* DATE */}

                    <div
                        className={
                            styles.mailDate
                        }
                    >
                        {sentDate.date}{" "}
                        {sentDate.time}
                    </div>


                    {/* INFORMATION */}

                    <div
                        className={
                            styles.infoGrid
                        }
                    >

                        {selectedMail.category && (

                            <div
                                className={
                                    styles.infoItem
                                }
                            >

                                <span>
                                    Category
                                </span>

                                <strong>
                                    {
                                        selectedMail.category
                                    }
                                </strong>

                            </div>
                        )}


                        <div
                            className={
                                styles.infoItem
                            }
                        >

                            <span>
                                Priority
                            </span>

                            <strong>
                                {
                                    selectedMail.priority
                                }
                            </strong>

                        </div>


                        <div
                            className={
                                styles.infoItem
                            }
                        >

                            <span>
                                Required Response
                            </span>

                            <strong>
                                {
                                    selectedMail.requiredResponse
                                        ? "Yes"
                                        : "No"
                                }
                            </strong>

                        </div>


                        {selectedMail.responseDate && (

                            <div
                                className={
                                    styles.infoItem
                                }
                            >

                                <span>
                                    Response Date
                                </span>

                                <strong>
                                    {
                                        formatResponseDate(
                                            selectedMail.responseDate
                                        )
                                    }
                                </strong>

                            </div>
                        )}

                    </div>


                    {/* TAGS */}

                    {selectedMail.tags?.length > 0 && (

                        <div
                            className={
                                styles.detailSection
                            }
                        >

                            <div
                                className={
                                    styles.sectionTitle
                                }
                            >
                                Tags
                            </div>

                            <div
                                className={
                                    styles.tags
                                }
                            >

                                {selectedMail.tags.map(
                                    (tag, index) => (

                                        <span
                                            key={index}
                                            className={
                                                styles.tag
                                            }
                                        >
                                            #{tag}
                                        </span>

                                    )
                                )}

                            </div>

                        </div>
                    )}


                    {/* BODY */}

                    <div
                        className={
                            styles.bodySection
                        }
                    >

                        <div
                            className={
                                styles.mailBody
                            }
                            dangerouslySetInnerHTML={{
                                __html:
                                    selectedMail.body ||
                                    "<p></p>",
                            }}
                        />

                    </div>


                    {/* ATTACHMENTS */}

                    {selectedMail.attachments?.length > 0 && (

                        <div
                            className={
                                styles.detailSection
                            }
                        >

                            <div
                                className={
                                    styles.sectionTitle
                                }
                            >
                                Attachments
                            </div>

                            <div
                                className={
                                    styles.attachments
                                }
                            >

                                {selectedMail.attachments.map(
                                    (
                                        attachment,
                                        index
                                    ) => (

                                        <div
                                            className={
                                                styles.attachmentItem
                                            }
                                            key={
                                                attachment.id ||
                                                index
                                            }
                                        >

                                            <Paperclip
                                                size={17}
                                            />

                                            <span>
                                                {
                                                    attachment.fileName ||
                                                    attachment.filename ||
                                                    attachment.name ||
                                                    `Attachment ${index + 1}`
                                                }
                                            </span>

                                        </div>

                                    )
                                )}

                            </div>

                        </div>
                    )}


                    {/* REPOSITORY DOCUMENTS */}

                    {selectedMail.repositoryDocumentIds?.length > 0 && (

                        <div
                            className={
                                styles.detailSection
                            }
                        >

                            <div
                                className={
                                    styles.sectionTitle
                                }
                            >
                                Repository Documents
                            </div>

                            <div
                                className={
                                    styles.documentList
                                }
                            >

                                {selectedMail.repositoryDocumentIds.map(
                                    (id, index) => (

                                        <div
                                            key={index}
                                            className={
                                                styles.documentItem
                                            }
                                        >
                                            Document ID:{" "}
                                            {id}
                                        </div>

                                    )
                                )}

                            </div>

                        </div>
                    )}


                    {/* LINKED DOCUMENTS */}

                    {selectedMail.linkedDocumentIds?.length > 0 && (

                        <div
                            className={
                                styles.detailSection
                            }
                        >

                            <div
                                className={
                                    styles.sectionTitle
                                }
                            >
                                Linked Documents
                            </div>

                            <div
                                className={
                                    styles.documentList
                                }
                            >

                                {selectedMail.linkedDocumentIds.map(
                                    (id, index) => (

                                        <div
                                            key={index}
                                            className={
                                                styles.documentItem
                                            }
                                        >
                                            Document ID:{" "}
                                            {id}
                                        </div>

                                    )
                                )}

                            </div>

                        </div>
                    )}


                    {/* =================================================
                        ACTION COMPOSER
                    ================================================= */}

                    {actionMode && (

                        <div
                            className={
                                styles.actionComposer
                            }
                        >

                            <div
                                className={
                                    styles.actionHeader
                                }
                            >

                                <strong>

                                    {actionMode ===
                                    "REPLY"
                                        ? "Reply"
                                        : actionMode ===
                                          "REPLY_ALL"
                                            ? "Reply All"
                                            : "Forward"}

                                </strong>


                                <button
                                    onClick={
                                        closeActionComposer
                                    }
                                >
                                    <X
                                        size={18}
                                    />
                                </button>

                            </div>


                            <div
                                className={
                                    styles.actionFields
                                }
                            >

                                {/* TO */}

                                <input
                                    value={actionTo}
                                    onChange={(e) =>
                                        setActionTo(
                                            e.target.value
                                        )
                                    }
                                    placeholder="To"
                                />


                                {/* CC */}

                                <input
                                    value={actionCc}
                                    onChange={(e) =>
                                        setActionCc(
                                            e.target.value
                                        )
                                    }
                                    placeholder="Cc"
                                />


                                {/* BCC */}

                                <input
                                    value={actionBcc}
                                    onChange={(e) =>
                                        setActionBcc(
                                            e.target.value
                                        )
                                    }
                                    placeholder="Bcc"
                                />


                                {/* SUBJECT */}

                                <input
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


                                {/* MESSAGE */}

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
                                    rows={8}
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
                                        {quotedDate},{" "}
                                        {quotedSender}{" "}
                                        wrote:
                                    </div>

                                    <div
                                        className={
                                            styles.quoteContent
                                        }
                                        dangerouslySetInnerHTML={{
                                            __html:
                                                quotedBody,
                                        }}
                                    />

                                </div>
                            )}


                            {/* SEND */}

                            <div
                                className={
                                    styles.actionFooter
                                }
                            >

                                <button
                                    className={
                                        styles.sendButton
                                    }
                                    onClick={
                                        handleActionSend
                                    }
                                    disabled={
                                        actionSending
                                    }
                                >

                                    <Send
                                        size={17}
                                    />

                                    {actionSending
                                        ? "Sending..."
                                        : "Send"}

                                </button>

                            </div>

                        </div>
                    )}


                    {/* BOTTOM ACTIONS */}

                    {!actionMode && (

                        <div
                            className={
                                styles.bottomActions
                            }
                        >

                            <button
                                onClick={
                                    handleReply
                                }
                            >
                                <Reply
                                    size={17}
                                />
                                Reply
                            </button>


                            <button
                                onClick={
                                    handleReplyAll
                                }
                            >
                                <ReplyAll
                                    size={17}
                                />
                                Reply All
                            </button>


                            <button
                                onClick={
                                    handleForward
                                }
                            >
                                <Forward
                                    size={17}
                                />
                                Forward
                            </button>

                        </div>
                    )}

                </div>

            </div>
        );
    }


    // =========================================================
    // LIST VIEW
    // =========================================================

    return (

        <div className={styles.container}>

            {/* HEADER */}

            <div className={styles.header}>

                <div>

                    <h1>
                        Starred
                    </h1>

                    <span>
                        {formattedMails.length} starred mails
                    </span>

                </div>


                <div
                    className={
                        styles.headerActions
                    }
                >

                    <button
                        onClick={
                            fetchStarred
                        }
                        title="Refresh"
                    >
                        <RefreshCw
                            size={17}
                        />
                    </button>


                    <button
                        title="Filter"
                    >
                        <Filter
                            size={17}
                        />
                    </button>

                </div>

            </div>


            {/* SEARCH */}

            <div
                className={
                    styles.searchBar
                }
            >

                <input
                    value={search}
                    onChange={(e) =>
                        setSearch(
                            e.target.value
                        )
                    }
                    placeholder="Search starred mails..."
                />

            </div>


            {/* ERROR */}

            {error && (

                <div
                    className={
                        styles.error
                    }
                >
                    {error}
                </div>
            )}


            {/* EMPTY */}

            {filteredMails.length === 0 ? (

                <div
                    className={
                        styles.empty
                    }
                >

                    <Star
                        size={42}
                    />

                    <h3>
                        No starred mails
                    </h3>

                    <p>
                        Mails that you star will appear here.
                    </p>

                </div>

            ) : (

                <div
                    className={
                        styles.mailList
                    }
                >

                    {filteredMails.map(
                        (mail) => {

                            const date =
                                formatDate(
                                    mail.sentAt ||
                                    mail.createdAt
                                );


                            return (

                                <div
                                    key={mail.id}
                                    className={
                                        styles.mailRow
                                    }
                                    onClick={() =>
                                        openMail(
                                            mail
                                        )
                                    }
                                >

                                    {/* STAR */}

                                    <div
                                        className={
                                            styles.rowStar
                                        }
                                    >

                                        <Star
                                            size={17}
                                            fill="#fbbf24"
                                            onClick={(event) =>
                                                toggleStar(
                                                    event,
                                                    mail
                                                )
                                            }
                                        />

                                    </div>


                                    {/* SENDER EMAIL */}

                                    <div
                                        className={
                                            styles.sender
                                        }
                                    >
                                        {
                                            mail.senderEmail ||
                                            mail.from
                                        }
                                    </div>


                                    {/* SUBJECT */}

                                    <div
                                        className={
                                            styles.subject
                                        }
                                    >

                                        <strong>
                                            {
                                                mail.subject
                                            }
                                        </strong>

                                        <span>
                                            {" "}
                                            -{" "}
                                            {
                                                mail.preview
                                            }
                                        </span>

                                    </div>


                                    {/* RIGHT */}

                                    <div
                                        className={
                                            styles.rowRight
                                        }
                                    >

                                        {mail.attachments?.length >
                                            0 && (

                                            <Paperclip
                                                size={15}
                                            />
                                        )}


                                        <Star
                                            size={16}
                                            fill="#fbbf24"
                                        />

                                        <span>
                                            {
                                                date.date
                                            }
                                        </span>

                                    </div>

                                </div>
                            );
                        }
                    )}

                </div>
            )}

        </div>
    );
}
