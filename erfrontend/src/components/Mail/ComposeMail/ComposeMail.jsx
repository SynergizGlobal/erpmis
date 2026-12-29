import React, {
	useEffect,
	useRef,
	useState,
	useCallback
} from "react";
import { Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import styles from "./ComposeMail.module.css";
import axios from "axios";
import {
	Calendar,
	Paperclip,
	FolderOpen,
	Link2,
	ChevronDown,
	Send,
	Eye,
	Save,
	Plus,
	X,
	Search,
	FileText,
	HardDrive,
	File as FileIcon,
} from "lucide-react";

import { API_BASE_URL } from "../../../config.js";

import MailRepositoryPicker from "../MailRepositoryPicker/MailRepositoryPicker";

export default function ComposeMail() {

	// =====================================================
	// STATES
	// =====================================================

	const [requiredResponse, setRequiredResponse] = useState(true);

	const [sending, setSending] = useState(false);

	const [savingDraft, setSavingDraft] = useState(false);

	const [message, setMessage] = useState("");

	const [originalMailId, setOriginalMailId] = useState(null);
	const [originalAttachments, setOriginalAttachments] = useState([]);

	const [mailData, setMailData] = useState({
		to: "",
		cc: "",
		bcc: "",
		subject: "",
		body: "",
		referenceId: "",
		category: "Inspection",
		correspondenceLetterNo: "",
		responseDate: "",
		priority: "NORMAL",
		projectId: "",
		contractId: "",
		contractName: "",
		contractShortName: "",
	});


	const [recipientUserIds, setRecipientUserIds] = useState({
		to: [],
		cc: [],
		bcc: []
	});
	// Local computer files
	const [attachments, setAttachments] = useState([]);

	const [autoSavingDraft, setAutoSavingDraft] = useState(false);
	const [draftId, setDraftId] = useState(null);
	const draftIdRef = useRef(null);

	const [lastDraftSaved, setLastDraftSaved] = useState(false);
	// Repository attachment IDs
	const [repositoryDocumentIds, setRepositoryDocumentIds] = useState([]);
	const api = axios;

	// Repository documents selected as links
	const [linkedDocumentIds, setLinkedDocumentIds] = useState([]);
	const [selectedTags, setSelectedTags] = useState([]);
	const [newTag, setNewTag] = useState("");
	const [isEditingDraft, setIsEditingDraft] = useState(false);
	const [existingAttachments, setExistingAttachments] = useState([]);
	const [activeRecipientField, setActiveRecipientField] = useState(null);
	const [recipientQuery, setRecipientQuery] = useState("");
	const [recipientSuggestions, setRecipientSuggestions] = useState([]);
	const [recipientLoading, setRecipientLoading] = useState(false);
	const [quotedOriginalMessage, setQuotedOriginalMessage] = useState("");

	const fileInputRef = useRef(null);
	const localFileInputRef = useRef(null);

	const suggestedTags = [
		"#Urgent",
		"#Inspection",
		"#Finance",
		"#HR",
		"#Project",
		"#Contract",
		"#Approval",
		"#FollowUp",
		"#Important",
		"#Pending",
		"#Completed",
		"#ActionRequired"
	];

	const [categories, setCategories] = useState([
		"Inspection",
		"Finance",
		"HR",
		"Projects",
		"Contracts"
	]);
	// =====================================================
	// REPOSITORY MODAL
	// =====================================================

	const [showRepositoryModal, setShowRepositoryModal] =
		useState(false);

	const [repositoryMode, setRepositoryMode] =
		useState("ATTACH");

	const [repositoryDocuments, setRepositoryDocuments] =
		useState([]);

	const [repositoryLoading, setRepositoryLoading] =
		useState(false);

	const [repositorySearch, setRepositorySearch] =
		useState("");

	const [selectedRepositoryIds, setSelectedRepositoryIds] =
		useState([]);

	const [showRepository, setShowRepository] = useState(false);

	const [correspondenceLetterNumbers, setCorrespondenceLetterNumbers] = useState([]);

	const [showCorrespondenceDropdown, setShowCorrespondenceDropdown] = useState(false);

	const navigate = useNavigate();
	const autoCreatedDraftRef = useRef(false);

	const { mailId } = useParams();

	const location = useLocation();

	const replyData = location.state || {};

	const [composeMode, setComposeMode] = useState(
		String(replyData.composeMode || "").toUpperCase()
	);

	const lockProjectContract =
		replyData.lockProjectContract === true ||
		["REPLY", "REPLY_ALL"].includes(composeMode);

	console.log("COMPOSE MODE:", composeMode);
	console.log("LOCK PROJECT/CONTRACT:", lockProjectContract);
	console.log("COMPOSE NAVIGATION STATE:", location.state);

	useEffect(() => {
		if (mailId) {
			const id = Number(mailId);

			setDraftId(id);
			draftIdRef.current = id;
		} else {
			setDraftId(null);
			draftIdRef.current = null;
		}
	}, [mailId]);

	useEffect(() => {
		if (mailId) {
			const id = Number(mailId);

			if (!Number.isNaN(id)) {
				console.log("EDIT DRAFT -> FETCHING:", id);
				fetchDraft(id);
			}
		}
	}, [mailId]);

	const handleRepositorySelect = (selectedFiles) => {

		if (!Array.isArray(selectedFiles)) {
			console.log("Selected files is not an array");
			return;
		}

		const selectedIds = selectedFiles
			.map(file => getDocumentId(file))
			.filter(id => id !== null && id !== undefined);

		console.log("Repository document IDs:", selectedIds);

		// Store repository document IDs
		setRepositoryDocumentIds(prev => {
			const merged = [
				...prev,
				...selectedIds
			];

			const uniqueIds = [
				...new Set(
					merged.map(id => Number(id))
				)
			];

			console.log(
				"UPDATED repositoryDocumentIds:",
				uniqueIds
			);

			return uniqueIds;
		});

		// Keep the selected repository documents
		// available for displaying in the attachment area
		setAttachments(prev => {
			const existingIds = new Set(
				prev
					.map(file => getDocumentId(file))
					.filter(id => id !== null && id !== undefined)
					.map(id => Number(id))
			);

			const newFiles = selectedFiles.filter(file => {
				const id = getDocumentId(file);

				return (
					id !== null &&
					id !== undefined &&
					!existingIds.has(Number(id))
				);
			});

			console.log(
				"NEW REPOSITORY FILES:",
				newFiles
			);

			return [
				...prev,
				...newFiles
			];
		});

	};



	const [projects, setProjects] = useState([]);
	const [contracts, setContracts] = useState([]);
	const [loadingProjects, setLoadingProjects] = useState(false);
	const [loadingContracts, setLoadingContracts] = useState(false);

	// Fetch projects already available in the Contract module
	const fetchProjects = useCallback(async () => {
		setLoadingProjects(true);

		try {
			const res = await api.get(
				`${API_BASE_URL}/contract/ajax/getProjectsFilterListInContract`,
				{
					withCredentials: true,
				}
			);

			// Adjust this if your API returns a nested response.
			const data = res.data;
			const projectList = Array.isArray(data)
				? data
				: data?.data || data?.projects || [];

			setProjects(
				Array.isArray(projectList) ? projectList : []
			);
		} catch (err) {
			console.error("Error fetching projects:", err);
			setProjects([]);
		} finally {
			setLoadingProjects(false);
		}
	}, []);

	// Fetch contracts belonging to the selected project
	const fetchContracts = useCallback(async (projectId) => {
		if (!projectId) {
			setContracts([]);
			return;
		}

		setLoadingContracts(true);

		try {
			const params = new URLSearchParams();
			params.append("project_id_fk", String(projectId));

			const res = await api.post(
				`${API_BASE_URL}/contract/ajax/getContracts`,
				params,
				{ withCredentials: true }
			);

			if (Array.isArray(res.data)) {
				const seen = new Set();

				setContracts(
					res.data.filter((contract) => {
						if (!contract.contract_id) return false;
						if (seen.has(contract.contract_id)) return false;

						seen.add(contract.contract_id);
						return true;
					})
				);
			} else {
				setContracts([]);
			}
		} catch (err) {
			console.error("Error fetching contracts:", err);
			setContracts([]);
		} finally {
			setLoadingContracts(false);
		}
	}, []);

	useEffect(() => {
		if (mailData.projectId) {
			fetchContracts(mailData.projectId);
		}
	}, [mailData.projectId]);

	const [contractRecipients, setContractRecipients] = useState([]);

	const fetchContractRecipients = async (contractShortName) => {
		if (!contractShortName?.trim()) {
			setContractRecipients([]);
			setRecipientSuggestions([]);
			return [];
		}

		setRecipientLoading(true);

		try {
			const response = await axios.get(
				`${API_BASE_URL}/api/mail/recipients/by-contract`,
				{
					params: {
						contractShortName: contractShortName.trim()
					},
					withCredentials: true
				}
			);

			const rows = Array.isArray(response.data)
				? response.data
				: [];

			const recipients = rows
				.map((user, index) => ({
					id: `${user.user_id || user.userId || "user"}-${index}`,
					userId: String(
						user.user_id ??
						user.userId ??
						""
					).trim(),
					username: String(
						user.user_name ??
						user.username ??
						user.userName ??
						""
					).trim()
				}))
				.filter(user => user.userId);

			setContractRecipients(recipients);
			setRecipientSuggestions([]);

			return recipients;

		} catch (error) {
			console.error(
				"Failed to fetch contract recipients:",
				error.response?.data || error.message
			);

			setContractRecipients([]);
			setRecipientSuggestions([]);

			return [];

		} finally {
			setRecipientLoading(false);
		}
	};

	useEffect(() => {
		fetchProjects();
	}, [fetchProjects]);


	const formatLocalDate = (dateValue) => {
		if (!dateValue) return "";

		// Spring LocalDate -> [2026, 8, 26]
		if (Array.isArray(dateValue)) {
			const [year, month, day] = dateValue;

			return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
		}

		// Already "2026-08-26"
		if (typeof dateValue === "string") {
			return dateValue.substring(0, 10);
		}

		return "";
	};

	const fetchDraft = async (id) => {

		try {

			const response = await fetch(
				`${API_BASE_URL}/api/mail/${id}`,
				{
					method: "GET",
					credentials: "include",
					headers: {
						Accept: "application/json"
					}
				}
			);

			if (!response.ok) {

				const errorText =
					await response.text();

				throw new Error(
					errorText ||
					"Failed to load draft"
				);
			}

			const draft =
				await response.json();

			// =================================================
			// STORE DRAFT ID
			// =================================================

			setDraftId(draft.id);

			// IMPORTANT
			draftIdRef.current = draft.id;

			// =================================================
			// SET MAIL DATA
			// =================================================

			const toIds = Array.isArray(draft.toUserIds)
				? draft.toUserIds.map(String)
				: [];

			const ccIds = Array.isArray(draft.ccUserIds)
				? draft.ccUserIds.map(String)
				: [];

			const bccIds = Array.isArray(draft.bccUserIds)
				? draft.bccUserIds.map(String)
				: [];

			const toNames = Array.isArray(draft.toUserNames)
				? draft.toUserNames
				: toIds;

			const ccNames = Array.isArray(draft.ccUserNames)
				? draft.ccUserNames
				: ccIds;

			const bccNames = Array.isArray(draft.bccUserNames)
				? draft.bccUserNames
				: bccIds;

			// Restore internal recipient IDs
			setRecipientUserIds({
				to: toIds,
				cc: ccIds,
				bcc: bccIds
			});

			// Restore recipient names in the visible fields
			setMailData(prev => ({
				...prev,

				to: toNames.join(", "),
				cc: ccNames.join(", "),
				bcc: bccNames.join(", "),

				subject: draft.subject || "",
				body: draft.body || "",
				referenceId: draft.referenceId || "",
				category: draft.category || "Inspection",
				correspondenceLetterNo: draft.correspondenceLetterNo || "",

				projectId: String(draft.projectId ?? ""),
				contractId: String(draft.contractId ?? ""),
				contractShortName: draft.contractShortName || "",

				responseDate: formatLocalDate(draft.targetResponseDate),
				priority: draft.priority || "NORMAL"
			}));

			// =================================================
			// REQUIRED RESPONSE
			// =================================================

			setRequiredResponse(
				draft.requiredResponse ?? false
			);

			// =================================================
			// TAGS
			// =================================================

			const loadedTags = Array.isArray(draft.tags)
				? draft.tags.filter(
					tag =>
						typeof tag === "string" &&
						tag.trim() !== ""
				)
				: [];
			setSelectedTags(loadedTags);

			// =================================================
			// ATTACHMENTS
			// =================================================
			const loadedAttachments = Array.isArray(draft.attachments)
				? draft.attachments.map(att => ({
					id: att.id,
					name: att.fileName || ""
				}))
				: [];

			setAttachments(loadedAttachments);


			// =================================================
			// REPOSITORY DOCUMENTS
			// =================================================

			const loadedRepositoryDocumentIds =
				Array.isArray(draft.repositoryDocumentIds)
					? draft.repositoryDocumentIds
					: Array.isArray(draft.repositoryDocuments)
						? draft.repositoryDocuments
							.map(document =>
								document.documentId ??
								document.id
							)
							.filter(
								id =>
									id !== null &&
									id !== undefined
							)
						: [];


			setRepositoryDocumentIds(
				loadedRepositoryDocumentIds.map(id =>
					Number(id)
				)
			);

			const savedRepositoryDocuments = Array.isArray(draft.repositoryDocuments)
				? draft.repositoryDocuments
				: [];

			const savedRepositoryIds = savedRepositoryDocuments
				.map(document => Number(document.documentId ?? document.id))
				.filter(Number.isFinite);

			setRepositoryDocumentIds(savedRepositoryIds);

			setSelectedRepositoryIds(savedRepositoryIds);

			// Make the saved document details available to findRepositoryDocument()
			setRepositoryDocuments(prev => {
				const documentMap = new Map(
					prev.map(document => [
						Number(getDocumentId(document)),
						document
					])
				);

				savedRepositoryDocuments.forEach(document => {
					const documentId = Number(document.documentId ?? document.id);

					documentMap.set(documentId, {
						...document,
						id: documentId,
						documentId
					});
				});

				return [...documentMap.values()];
			});
			// =================================================
			// LINKED DOCUMENTS
			// =================================================

			setLinkedDocumentIds(
				Array.isArray(
					draft.linkedDocumentIds
				)
					? draft.linkedDocumentIds
					: []
			);

			console.log(
				"DRAFT ID SET:",
				draft.id
			);

		} catch (error) {


			setMessage(
				error.message ||
				"Failed to load draft"
			);
		}
	};
	// =====================================================
	// GENERATE REFERENCE ID
	// =====================================================

	useEffect(() => {

		if (!mailId) {
			generateReferenceId();
		}

	}, [mailId]);



	const generateReferenceId = async (shortNameOverride, contractIdOverride, recipientUserIdOverride) => {
		try {
			const contractShortName = String(
				shortNameOverride ?? mailData.contractShortName ?? ""
			).trim();

			const contractId = String(
				contractIdOverride ?? mailData.contractId ?? ""
			).trim();

			const recipientUserId = String(
				recipientUserIdOverride ??
				mailData.toUserIds?.[0] ??
				""
			).trim();

			if (!contractShortName) {
				console.log("Reference generation skipped: no contract selected.");
				return null;
			}

			if (!contractId) {
				console.log("Reference generation skipped: no contract selected.");
				return null;
			}

			if (!recipientUserId) {
				console.log("Reference generation skipped: no recipient selected.");
				return null;
			}

			const params = new URLSearchParams({
				contractId,
				recipientUserId,
			});

			const response = await fetch(
				`${API_BASE_URL}/api/mail/generate-reference?${params.toString()}`,
				{
					method: "GET",
					credentials: "include",
				}
			);

			if (!response.ok) {
				const message = await response.text();
				throw new Error(message || "Failed to generate reference ID.");
			}

			const referenceId = (await response.text()).trim();

			setMailData((prev) => ({
				...prev,
				referenceId,
			}));

			return referenceId;
		} catch (error) {
			console.error("REFERENCE ID ERROR:", error);
			alert(error.message || "Failed to generate reference ID.");
			return null;
		}
	};


	const formatFileSize = (bytes) => {
		const size = Number(bytes);

		if (!Number.isFinite(size) || size <= 0) {
			return "0 KB";
		}

		if (size < 1024) {
			return `${size} B`;
		}

		if (size < 1024 * 1024) {
			return `${(size / 1024).toFixed(2)} KB`;
		}

		if (size < 1024 * 1024 * 1024) {
			return `${(size / (1024 * 1024)).toFixed(2)} MB`;
		}

		return `${(size / (1024 * 1024 * 1024)).toFixed(2)} GB`;
	};

	// =====================================================
	// HANDLE INPUT
	// =====================================================

	const handleChange = (e) => {
		const { name, value } = e.target;
		setMailData(prev => ({ ...prev, [name]: value }));
	};

	const handleCorrespondenceChange = (e) => {
		const value = e.target.value;
		setMailData(prev => ({ ...prev, correspondenceLetterNo: value }));
		setShowCorrespondenceDropdown(true);
	};

	const selectCorrespondenceNumber = (value) => {
		setMailData(prev => ({ ...prev, correspondenceLetterNo: value }));
		setShowCorrespondenceDropdown(false);
	};

	const addCorrespondenceNumber = () => {
		const newNumber = mailData.correspondenceLetterNo.trim();
		if (!newNumber) return;
		const existing = correspondenceLetterNumbers.some(
			number => number.toLowerCase() === newNumber.toLowerCase()
		);
		if (existing) {
			selectCorrespondenceNumber(
				correspondenceLetterNumbers.find(
					number => number.toLowerCase() === newNumber.toLowerCase()
				)
			);
			return;
		}

		setCorrespondenceLetterNumbers(prev => [...prev, newNumber]);

		selectCorrespondenceNumber(newNumber);
	};

	const handleAddCategory = () => {
		const categoryName = prompt("Enter new category:");

		if (!categoryName) {
			return;
		}

		const newCategory = categoryName.trim();

		if (!newCategory) {
			alert("Please enter a category name.");
			return;
		}

		const alreadyExists = categories.some(
			category =>
				category.toLowerCase() ===
				newCategory.toLowerCase()
		);

		if (alreadyExists) {
			alert("Category already exists.");
			return;
		}

		setCategories(prev => [
			...prev,
			newCategory
		]);

		// Automatically select newly added category
		setMailData(prev => ({
			...prev,
			category: newCategory
		}));
	};

	const getRecipientIds = (field) => {
		return recipientUserIds[field] || [];
	};

	// =====================================================
	// EMAIL VALIDATION
	// =====================================================

	const isValidEmail = (email) => {

		const emailRegex =
			/^[^\s@]+@[^\s@]+\.[^\s@]+$/;

		return emailRegex.test(email);
	};

	// =====================================================
	// VALIDATE RECIPIENTS
	// =====================================================

	const validateRecipients = () => {
		if (getRecipientIds("to").length === 0) {
			alert("Please select at least one user in To.");
			return false;
		}

		const selectedIds = [
			...getRecipientIds("to"),
			...getRecipientIds("cc"),
			...getRecipientIds("bcc")
		];

		if (selectedIds.some(id => !id || !String(id).trim())) {
			alert("Please select recipients from the suggestions.");
			return false;
		}

		return true;
	};
	// =====================================================
	// LOCAL FILE SELECT
	// =====================================================

	const handleFileSelect = (e) => {

		const selectedFiles =
			Array.from(
				e.target.files || []
			);

		if (selectedFiles.length === 0) {
			return;
		}

		setAttachments(prev => [
			...prev,
			...selectedFiles
		]);

		e.target.value = "";
	};

	const removeAttachment = (index) => {
		setAttachments(prev =>
			prev.filter(
				(_, i) => i !== index
			)
		);
	};

	// =====================================================
	// LOAD REPOSITORY DOCUMENTS
	// =====================================================

	const loadRepositoryDocuments = async () => {

		try {

			setRepositoryLoading(true);

			const response = await fetch(
				`${API_BASE_URL}/api/documents/repository`,
				{
					method: "GET",
					credentials: "include"
				}
			);

			const responseText =
				await response.text();

			if (!response.ok) {

				throw new Error(
					responseText ||
					"Failed to load repository documents."
				);
			}
			let savedDraft;

			try {
				savedDraft = JSON.parse(responseText);
			} catch (e) {
				console.error("DRAFT RESPONSE IS NOT JSON:", e);
				throw new Error("Invalid response from server.");
			}

			const data =
				responseText
					? JSON.parse(responseText)
					: [];

			setRepositoryDocuments(
				Array.isArray(data)
					? data
					: data.content || data.documents || []
			);

		} catch (error) {

			console.error(
				"REPOSITORY LOAD ERROR:",
				error
			);

			alert(
				error.message ||
				"Unable to load repository documents."
			);

		} finally {

			setRepositoryLoading(false);
		}
	};

	// =====================================================
	// OPEN REPOSITORY
	// =====================================================

	const openRepository = async (mode) => {

		setRepositoryMode(mode);

		setSelectedRepositoryIds([]);

		setRepositorySearch("");

		setShowRepositoryModal(true);

		await loadRepositoryDocuments();
	};

	// =====================================================
	// CLOSE REPOSITORY
	// =====================================================

	const closeRepository = () => {

		setShowRepositoryModal(false);

		setSelectedRepositoryIds([]);
	};

	// =====================================================
	// GET DOCUMENT ID
	// =====================================================

	const getDocumentId = (document) => {

		return (
			document.id ??
			document.documentId ??
			document.document_id
		);
	};

	// =====================================================
	// GET DOCUMENT NAME
	// =====================================================

	const getDocumentName = (document) => {

		return (
			document.documentName ??
			document.fileName ??
			document.name ??
			`Document ${getDocumentId(document)}`
		);
	};

	// =====================================================
	// SELECT REPOSITORY DOCUMENT
	// =====================================================

	const toggleRepositoryDocument = (documentId) => {

		setSelectedRepositoryIds(prev => {

			if (prev.includes(documentId)) {

				return prev.filter(
					id => id !== documentId
				);
			}

			return [
				...prev,
				documentId
			];
		});
	};

	// =====================================================
	// CONFIRM REPOSITORY SELECTION
	// =====================================================

	const confirmRepositorySelection = () => {

		if (
			selectedRepositoryIds.length === 0
		) {

			alert(
				"Please select at least one document."
			);

			return;
		}

		if (repositoryMode === "ATTACH") {

			setRepositoryDocumentIds(prev => {

				const merged = [
					...prev,
					...selectedRepositoryIds
				];

				return [
					...new Set(merged)
				];
			});

		} else {

			setLinkedDocumentIds(prev => {

				const merged = [
					...prev,
					...selectedRepositoryIds
				];

				return [
					...new Set(merged)
				];
			});
		}

		closeRepository();
	};

	// =====================================================
	// REMOVE REPOSITORY ATTACHMENT
	// =====================================================

	const removeRepositoryDocument = (documentId) => {

		setRepositoryDocumentIds(prev =>
			prev.filter(
				id => id !== documentId
			)
		);
	};

	// =====================================================
	// REMOVE LINKED DOCUMENT
	// =====================================================

	const removeLinkedDocument = (documentId) => {

		setLinkedDocumentIds(prev =>
			prev.filter(
				id => id !== documentId
			)
		);
	};

	// =====================================================
	// FIND DOCUMENT BY ID
	// =====================================================

	const findRepositoryDocument = (id) => {

		return repositoryDocuments.find(
			document =>
				Number(getDocumentId(document)) ===
				Number(id)
		);
	};

	// =====================================================
	// FILTER REPOSITORY DOCUMENTS
	// =====================================================

	const filteredRepositoryDocuments =
		repositoryDocuments.filter(document => {

			const name =
				getDocumentName(document)
					.toLowerCase();

			return name.includes(
				repositorySearch.toLowerCase()
			);
		});

	const handleAddTag = () => {
		const value = newTag.trim();
		if (!value) {
			alert("Please enter a tag.");
			return;
		}

		const formattedTag = value.startsWith("#")
			? value
			: `#${value}`;

		if (
			selectedTags.some(
				tag =>
					tag.toLowerCase() ===
					formattedTag.toLowerCase()
			)
		) {
			alert("Tag already exists.");
			return;
		}

		setSelectedTags(prev => {
			const updatedTags = [...prev, formattedTag];

			console.log(
				"After selectedTags:",
				updatedTags
			);

			return updatedTags;
		});

		setNewTag("");
	};

	const handleSuggestedTag = (tag) => {
		console.log("Suggested tag clicked:", tag);

		if (
			selectedTags.some(
				existing =>
					existing.toLowerCase() ===
					tag.toLowerCase()
			)
		) {
			return;
		}

		setSelectedTags(prev => [
			...prev,
			tag
		]);
	};

	const handleRemoveTag = (tagToRemove) => {
		setSelectedTags(prev =>
			prev.filter(
				tag => tag !== tagToRemove
			)
		);
	};

	const handleTagKeyDown = (e) => {
		if (e.key === "Enter") {
			e.preventDefault();
			handleAddTag();
		}
	};

	// =====================================================
	// CREATE MAIL FORM DATA
	// =====================================================


	const createMailFormData = () => {
		const mailRequest = {
			toUserIds: getRecipientIds("to"),
			ccUserIds: getRecipientIds("cc"),
			bccUserIds: getRecipientIds("bcc"),

			subject: mailData.subject,
			body: mailData.body,

			contractId: mailData.contractId || null,
			contractShortName: mailData.contractShortName || null,
			projectId: mailData.projectId
				? String(mailData.projectId).trim()
				: null,

			referenceId: mailData.referenceId,
			category: mailData.category,
			requiredResponse: requiredResponse,
			targetResponseDate: mailData.responseDate || null,
			correspondenceLetterNo: mailData.correspondenceLetterNo,
			priority: mailData.priority
				? mailData.priority.toUpperCase()
				: "NORMAL",

			tags: selectedTags,

			repositoryDocumentIds: repositoryDocumentIds
				.map(Number)
				.filter(Number.isFinite),

			linkedDocumentIds: linkedDocumentIds
				.map(Number)
				.filter(Number.isFinite),

			parentMailId: originalMailId ?? null,
			threadId: location.state?.threadId ?? originalMailId ?? null,
		};

		console.log("MAIL REQUEST:", mailRequest);

		const formData = new FormData();

		formData.append("mailData", JSON.stringify(mailRequest));

		if (attachments?.length > 0) {
			attachments.forEach((file) => {
				if (file instanceof File) {
					formData.append("files", file);
				}
			});
		}

		return formData;
	};

	const autoSaveDraft = async () => {

		// =====================================================
		// DON'T SAVE EMPTY COMPOSE
		// =====================================================

		if (
			!mailData.to.trim() &&
			!mailData.cc.trim() &&
			!mailData.bcc.trim() &&
			!mailData.subject.trim() &&
			!mailData.body.trim() &&
			attachments.length === 0 &&
			repositoryDocumentIds.length === 0 &&
			linkedDocumentIds.length === 0 &&
			selectedTags.length === 0
		) {

			console.log(
				"AUTO SAVE: Nothing to save."
			);

			return;
		}

		// =====================================================
		// PREVENT MULTIPLE AUTO-SAVE REQUESTS
		// =====================================================

		if (autoSavingDraft) {

			console.log(
				"AUTO SAVE ALREADY RUNNING."
			);

			return;
		}

		try {

			setAutoSavingDraft(true);

			// =================================================
			// CREATE FORM DATA
			// =================================================

			const formData =
				createMailFormData();

			// =================================================
			// GET CURRENT DRAFT ID
			// =================================================

			const currentDraftId = draftIdRef.current;

			let url;
			let method;

			// =====================================================
			// EXISTING DRAFT OPENED FROM DRAFTS -> EDIT
			// =====================================================

			if (currentDraftId && !autoCreatedDraftRef.current) {

				url = `${API_BASE_URL}/api/mail/draft/${currentDraftId}`;
				method = "PUT";
			}

			// =====================================================
			// NEW COMPOSE OR AUTO-CREATED DRAFT
			// =====================================================

			else {

				url = `${API_BASE_URL}/api/mail/draft`;
				method = "POST";

			}

			// =================================================
			// API CALL
			// =================================================

			const response =
				await fetch(
					url,
					{
						method: method,
						credentials: "include",
						body: formData
					}
				);

			const responseText =
				await response.text();

			console.log(
				"AUTO SAVE RESPONSE:",
				responseText
			);

			if (!response.ok) {

				throw new Error(
					responseText ||
					"Failed to save draft."
				);
			}

			// =================================================
			// PARSE RESPONSE
			// =================================================

			let savedDraft = null;

			if (responseText) {

				try {

					savedDraft =
						JSON.parse(
							responseText
						);

				} catch (error) {

					console.warn(
						"Draft response is not JSON."
					);
				}
			}



			// =================================================
			// FIRST SAVE
			// =================================================

			if (
				!currentDraftId &&
				savedDraft?.id
			) {
				const newDraftId = Number(savedDraft.id);

				console.log("AUTO SAVE CREATED NEW DRAFT:", newDraftId);

				setDraftId(newDraftId);
				draftIdRef.current = newDraftId;


			}
			// =================================================
			// EXISTING DRAFT
			// =================================================

			if (currentDraftId) {

				console.log(
					"DRAFT UPDATED:",
					currentDraftId
				);
			}

			setLastDraftSaved(true);

		} catch (error) {

			console.error(
				"AUTO SAVE DRAFT ERROR:",
				error
			);

		} finally {

			setAutoSavingDraft(false);
		}
	};




	// =====================================================
	// SEND MAIL
	// =====================================================

	const handleSend = async () => {

		if (sending) {
			return;
		}

		if (!validateRecipients()) {
			return;
		}

		if (!mailData.subject.trim()) {
			alert("Please enter subject.");
			return;
		}

		if (!mailData.body.trim()) {
			alert("Please enter message.");
			return;
		}

		if (requiredResponse && !mailData.responseDate) {
			alert("Please select Target Response Date.");
			return;
		}

		try {

			setSending(true);
			setMessage("");

			// =================================================
			// FORWARD MAIL
			// =================================================

			if (composeMode === "FORWARD") {

				if (!originalMailId) {
					throw new Error("Original mail ID is missing.");
				}

				const toUserIds = recipientUserIds.to || [];
				const ccUserIds = recipientUserIds.cc || [];
				const bccUserIds = recipientUserIds.bcc || [];

				if (toUserIds.length === 0) {
					throw new Error("Select at least one TO recipient.");
				}

				const contractId = String(
					mailData.contractId || ""
				).trim();

				if (!contractId) {
					throw new Error("Please select a valid contract.");
				}

				const forwardPayload = {

					toUserIds,
					ccUserIds,
					bccUserIds,

					subject: mailData.subject,
					body: mailData.body,

					parentMailId: Number(originalMailId),

					action: "FORWARD",

					projectId: mailData.projectId || null,

					contractId,

					contractShortName:
						mailData.contractShortName || "",

					correspondenceLetterNo:
						mailData.correspondenceLetterNo || "",

					category: mailData.category || "",

					priority: mailData.priority || "NORMAL",

					requiredResponse: requiredResponse,

					targetResponseDate: requiredResponse
						? (mailData.responseDate || null)
						: null
				};

				console.log("FORWARD MAIL PAYLOAD:", forwardPayload);

				const endpoint =
					`${API_BASE_URL}/api/mail/${originalMailId}/forward`;

				const response = await fetch(endpoint, {

					method: "POST",

					credentials: "include",

					headers: {
						"Content-Type": "application/json",
						"Accept": "application/json"
					},

					body: JSON.stringify(forwardPayload)

				});

				const responseText = await response.text();

				console.log("FORWARD MAIL RESPONSE:", responseText);

				if (!response.ok) {
					throw new Error(
						responseText || "Failed to forward mail."
					);
				}

				setMessage("Mail forwarded successfully.");

				alert("Mail forwarded successfully.");

				navigate("/mail/inbox");

				return;
			}

			// =================================================
			// REPLY / REPLY ALL
			// =================================================

			if (
				composeMode === "REPLY" ||
				composeMode === "REPLY_ALL"
			) {

				if (!originalMailId) {
					throw new Error("Original mail ID is missing.");
				}

				const toUserIds = recipientUserIds.to || [];
				const ccUserIds = recipientUserIds.cc || [];
				const bccUserIds = recipientUserIds.bcc || [];

				if (
					toUserIds.length === 0 &&
					ccUserIds.length === 0
				) {
					throw new Error(
						"Select at least one internal recipient."
					);
				}

				const endpoint =
					composeMode === "REPLY"
						? `${API_BASE_URL}/api/mail/${originalMailId}/reply`
						: `${API_BASE_URL}/api/mail/${originalMailId}/reply-all`;

				const replyPayload = {

					toUserIds,
					ccUserIds,
					bccUserIds,

					subject: mailData.subject,

					body: mailData.body,

					parentMailId: Number(originalMailId),

					action: composeMode,

					// Correspondence metadata

					correspondenceLetterNo:
						mailData.correspondenceLetterNo || "",

					category: mailData.category || "",

					priority: mailData.priority || "NORMAL",

					requiredResponse: requiredResponse,

					targetResponseDate: requiredResponse
						? (mailData.responseDate || null)
						: null,

					// Project and contract

					projectId: mailData.projectId || null,

					contractId: String(
						mailData.contractId || ""
					).trim(),

					contractShortName:
						mailData.contractShortName || ""

				};

				if (!replyPayload.contractId) {
					throw new Error(
						"Please select a valid contract."
					);
				}

				const formData = new FormData();

				formData.append(
					"mailData",
					JSON.stringify(replyPayload)
				);

				// Upload only newly selected local files.

				(attachments || []).forEach((file) => {

					if (file instanceof File && file.size > 0) {
						formData.append("files", file);
					}

				});

				const response = await fetch(endpoint, {

					method: "POST",

					credentials: "include",

					headers: {
						Accept: "application/json"
					},

					body: formData

				});

				const responseText = await response.text();

				if (!response.ok) {
					throw new Error(
						responseText || "Failed to send reply."
					);
				}

				setMessage(
					composeMode === "REPLY"
						? "Reply sent successfully."
						: "Reply All sent successfully."
				);

				alert(
					composeMode === "REPLY"
						? "Reply sent successfully."
						: "Reply All sent successfully."
				);

				navigate("/mail/inbox");

				return;
			}

			// =================================================
			// NORMAL SEND / DRAFT SEND
			// =================================================

			const formData = createMailFormData();

			for (const [key, value] of formData.entries()) {
				console.log("FORM DATA:", key, value);
			}

			// =================================================
			// SELECT CORRECT SEND ENDPOINT
			// =================================================

			const currentDraftId = draftIdRef.current;

			let url;

			if (currentDraftId) {

				// Existing draft: update and send the same mail ID.

				url =
					`${API_BASE_URL}/api/mail/draft/${currentDraftId}/send`;

			} else {

				// New mail: create a new sent mail.

				url =
					`${API_BASE_URL}/api/mail/send`;

			}

			console.log("CURRENT DRAFT ID:", currentDraftId);
			console.log("SEND URL:", url);

			// =================================================
			// SEND REQUEST
			// =================================================

			const response = await fetch(url, {

				method: "POST",

				credentials: "include",

				// Do not set Content-Type manually for FormData.

				body: formData

			});

			const responseText = await response.text();

			console.log("SEND MAIL RESPONSE:", responseText);

			if (!response.ok) {
				throw new Error(
					responseText || "Failed to send mail."
				);
			}

			let sentMail = null;

			try {

				sentMail = JSON.parse(responseText);

			} catch {

				console.warn("Send response was not JSON.");

			}

			// =================================================
			// VERIFY MAIL ID
			// =================================================

			if (currentDraftId && sentMail?.id != null) {

				console.log("ORIGINAL DRAFT ID:", currentDraftId);
				console.log("SENT MAIL ID:", sentMail.id);

				if (
					Number(sentMail.id) !== Number(currentDraftId)
				) {

					console.error(
						"Mail ID changed unexpectedly:",
						{
							originalDraftId: currentDraftId,
							sentMailId: sentMail.id
						}
					);

					// Backend already returned success.
					// Do not report the send as failed here.

				}

			}

			// =================================================
			// CLEAR DRAFT ID AFTER SUCCESS
			// =================================================

			setDraftId(null);

			draftIdRef.current = null;

			autoCreatedDraftRef.current = false;

			// =================================================
			// CLEAR FORM
			// =================================================

			// =================================================
			// CLEAR FORM AFTER SUCCESSFUL SEND
			// =================================================

			setMailData((prev) => ({
				...prev,

				// Clear Project and Contract
				projectId: "",
				contractId: "",
				contractName: "",
				contractShortName: "",
				correspondenceLetterNo: "",


				// Clear mail fields
				to: "",
				cc: "",
				bcc: "",
				subject: "",
				body: "",
				responseDate: "",
				referenceId: ""
			}));

			// Clear contract dropdown data
			setContracts([]);
			setContractRecipients([]);
			setRecipientSuggestions([]);
			setRequiredResponse(true);

			setAttachments([]);

			setRepositoryDocumentIds([]);

			setLinkedDocumentIds([]);

			setSelectedTags([]);

			setMessage("Mail sent successfully.");

			alert("Mail sent successfully.");

			// Generate a reference for the next mail.
			// Contract information is retained above.

			await generateReferenceId();

		} catch (error) {

			console.error("SEND MAIL ERROR:", error);

			setMessage(
				error.message || "Failed to send mail."
			);

			alert(
				error.message || "Failed to send mail."
			);

		} finally {

			setSending(false);

		}

	};


	// =====================================================
	// SAVE / UPDATE DRAFT
	// =====================================================

	const handleSaveDraft = async () => {
		if (savingDraft) {
			return;
		}

		if (
			!mailData.subject.trim() &&
			!mailData.body.trim() &&
			!mailData.to.trim() &&
			!mailData.cc.trim() &&
			!mailData.bcc.trim() &&
			attachments.length === 0 &&
			repositoryDocumentIds.length === 0 &&
			linkedDocumentIds.length === 0
		) {
			alert("Nothing to save as draft.");
			return;
		}

		try {
			setSavingDraft(true);
			setMessage("");

			const formData = createMailFormData();
			const currentDraftId = draftIdRef.current;

			let url;
			let method;

			if (currentDraftId) {
				// Update the existing draft.
				url = `${API_BASE_URL}/api/mail/draft/${currentDraftId}`;
				method = "PUT";
			} else {
				// Create a draft only when no draft ID exists.
				url = `${API_BASE_URL}/api/mail/draft`;
				method = "POST";
			}

			console.log("SAVE DRAFT METHOD:", method);
			console.log("CURRENT DRAFT ID:", currentDraftId);
			console.log("SAVE DRAFT URL:", url);

			const response = await fetch(url, {
				method,
				credentials: "include",
				body: formData
			});

			const responseText = await response.text();

			console.log("SAVE DRAFT RESPONSE:", responseText);

			if (!response.ok) {
				throw new Error(
					responseText || "Failed to save draft."
				);
			}

			let savedDraft = null;

			try {
				savedDraft = JSON.parse(responseText);
			} catch {
				console.warn("Draft response was not JSON.");
			}

			// Keep the original ID for both POST and PUT.
			if (savedDraft?.id != null) {
				const savedId = Number(savedDraft.id);

				setDraftId(savedId);
				draftIdRef.current = savedId;

				console.log("SAVED DRAFT ID:", savedId);
			} else if (currentDraftId) {
				// PUT updates the existing draft, so retain its ID.
				setDraftId(Number(currentDraftId));
				draftIdRef.current = Number(currentDraftId);
			}

			const successMessage =
				method === "POST"
					? "Draft saved successfully."
					: "Draft updated successfully.";

			setMessage(successMessage);
			alert(successMessage);

		} catch (error) {
			console.error("SAVE DRAFT ERROR:", error);

			setMessage(
				error.message || "Failed to save draft."
			);

			alert(
				error.message || "Failed to save draft."
			);
		} finally {
			setSavingDraft(false);
		}
	};


	const handleContractChange = async (e) => {
		const selectedContractId = e.target.value;

		const selectedContract = contracts.find(
			(contract) =>
				String(contract.contract_id ?? contract.contractId) ===
				String(selectedContractId)
		);

		if (!selectedContract) {
			setMailData((prev) => ({
				...prev,
				contractId: "",
				contractShortName: "",
				to: "",
				cc: "",
				bcc: "",
			}));

			setContractRecipients([]);
			setRecipientSuggestions([]);
			setRecipientUserIds({ to: [], cc: [], bcc: [] });
			return;
		}




		const contractId =
			selectedContract.contract_id ?? selectedContract.contractId;

		const contractShortName = String(
			selectedContract.contract_short_name ??
			selectedContract.contractShortName ??
			selectedContract.contract_shortname ??
			selectedContract.contractShortname ??
			""
		).trim();

		setMailData((prev) => ({
			...prev,
			contractId,
			contractShortName,
			to: "",
			cc: "",
			bcc: "",
		}));

		setContractRecipients([]);
		setRecipientSuggestions([]);
		setRecipientQuery("");
		setActiveRecipientField(null);
		setRecipientUserIds({ to: [], cc: [], bcc: [] });

		if (!contractShortName) {
			console.error(
				"The contracts API did not return a contract short name.",
				selectedContract
			);
			return;
		}

		await fetchContractRecipients(contractShortName);
	};
	const handleRecipientChange = (e) => {
		const { name, value } = e.target;

		setMailData(prev => ({
			...prev,
			[name]: value
		}));

		setActiveRecipientField(name);

		const query = value.split(",").pop().trim().toLowerCase();
		setRecipientQuery(query);

		if (query.length < 2) {
			setRecipientSuggestions([]);
			return;
		}

		setRecipientSuggestions(
			contractRecipients.filter(user => {
				const username = String(user.username || "").toLowerCase();
				const userId = String(user.userId || "").toLowerCase();
				const email = String(user.emailId || "").toLowerCase();


				return (
					username.includes(query) ||
					userId.includes(query) ||
					email.includes(query)
				);
			})
		);
	};




	const selectRecipient = (field, user) => {
		if (!user?.userId) return;

		const displayName = user.username || user.userId;

		setMailData(prev => {
			const existingNames = (prev[field] || "")
				.split(",")
				.map(item => item.trim())
				.filter(Boolean)
				.filter(name =>
					contractRecipients.some(candidate =>
						String(candidate.username || candidate.userId).toLowerCase() ===
						name.toLowerCase()
					)
				);

			if (!existingNames.some(
				name => name.toLowerCase() === displayName.toLowerCase()
			)) {
				existingNames.push(displayName);
			}

			return {
				...prev,
				[field]: existingNames.join(", ")
			};
		});

		setRecipientUserIds(prev => {
			const existingIds = prev[field] || [];

			return {
				...prev,
				[field]: existingIds.includes(user.userId)
					? existingIds
					: [...existingIds, user.userId]
			};
		});

		setRecipientSuggestions([]);
		setRecipientQuery("");
		setActiveRecipientField(null);
	};
	// =====================================================
	// PREVIEW
	// =====================================================

	const handlePreview = () => {

		alert(
			`To: ${mailData.to}\n\n` +
			`Subject: ${mailData.subject}\n\n` +
			`Message:\n${mailData.body}`
		);
	};

	useEffect(() => {
		const replyData = location.state;

		// Do not override a draft currently being edited.
		if (mailId || !replyData?.composeMode) {
			return;
		}

		let cancelled = false;

		const initializeReply = async () => {

			setComposeMode(replyData.composeMode);

			setRecipientUserIds({
				to: Array.isArray(replyData.toUserIds)
					? replyData.toUserIds.map(String)
					: [],
				cc: Array.isArray(replyData.ccUserIds)
					? replyData.ccUserIds.map(String)
					: [],
				bcc: Array.isArray(replyData.bccUserIds)
					? replyData.bccUserIds.map(String)
					: [],
			});

			setOriginalMailId(replyData.originalMailId ?? null);
			setOriginalAttachments(
				Array.isArray(replyData.originalAttachments)
					? replyData.originalAttachments
					: []
			);

			setQuotedOriginalMessage(replyData.body || "");

			const projectId = replyData.projectId ?? "";
			const contractId = replyData.contractId ?? "";
			const contractShortName = replyData.contractShortName ?? "";
			const contractName = replyData.contractName ?? "";

			setMailData(previous => ({
				...previous,
				to: replyData.to || "",
				cc: replyData.cc || "",
				bcc: replyData.bcc || "",
				subject: replyData.subject || "",
				body: "",
				projectId: String(replyData.projectId || ""),
				contractId: String(replyData.contractId || ""),
				contractName: replyData.contractName || "",
				contractShortName: replyData.contractShortName || "",
				// ...
			}));

			let loadedContracts = [];

			if (projectId) {
				try {
					const params = new URLSearchParams();
					params.append("project_id_fk", String(projectId));

					const response = await api.post(
						`${API_BASE_URL}/contract/ajax/getContracts`,
						params,
						{ withCredentials: true }
					);

					loadedContracts = Array.isArray(response.data)
						? response.data.filter((contract) => contract.contract_id)
						: [];

					setContracts(loadedContracts);
				} catch (error) {
					console.error("Failed to load contracts for reply:", error);
					setContracts([]);
				}
			} else {
				setContracts([]);
			}

			if (cancelled) return;


			const normalize = (value) =>
				String(value ?? "").trim().toLowerCase();

			const getId = (contract) =>
				String(contract.contract_id ?? contract.contractId ?? "");

			const getFullName = (contract) =>
				String(
					contract.contract_name ??
					contract.contractName ??
					""
				).trim();

			const getShortName = (contract) =>
				String(
					contract.contract_short_name ??
					contract.contractShortName ??
					contract.contract_shortname ??
					contract.contractShortname ??
					""
				).trim();

			const requestedId = normalize(replyData.contractId);
			const requestedName = normalize(replyData.contractName);
			const requestedShortName = normalize(replyData.contractShortName);

			let matchedContract = loadedContracts.find(
				(contract) =>
					requestedId && normalize(getId(contract)) === requestedId
			);

			// Fall back to the saved contract name if the ID wasn't passed.
			if (!matchedContract && requestedName) {
				matchedContract = loadedContracts.find(
					(contract) =>
						normalize(getFullName(contract)) === requestedName ||
						normalize(getShortName(contract)) === requestedName
				);
			}

			// Also support a saved value that contains the contract's display name.
			if (!matchedContract && requestedShortName) {
				matchedContract = loadedContracts.find(
					(contract) =>
						normalize(getFullName(contract)) === requestedShortName ||
						normalize(getShortName(contract)) === requestedShortName
				);
			}
			if (matchedContract) {
				const matchedId = getId(matchedContract);
				const matchedName = getFullName(matchedContract);
				const matchedShortName = getShortName(matchedContract);

				console.log("Reply contract selected:", {
					matchedId,
					matchedName,
					matchedShortName,
				});

				setMailData((previous) => ({
					...previous,

					projectId: String(projectId || previous.projectId || ""),
					contractId: matchedId,
					contractName: matchedName,
					contractShortName: matchedShortName,

					correspondenceLetterNo:
						replyData.correspondenceLetterNo || "",

					category: replyData.category || "",
					priority: replyData.priority || "NORMAL",

					responseDate:
						formatLocalDate(replyData.responseDate) || "",

					referenceId: replyData.referenceId || "",
				}));

				if (matchedShortName) {
					const recipients = await fetchContractRecipients(matchedShortName);

					if (cancelled) return;

					const getNamesByIds = (ids) => {
						const idSet = new Set(
							(Array.isArray(ids) ? ids : []).map((id) =>
								String(id).trim()
							)
						);

						return recipients
							.filter((user) => idSet.has(user.userId))
							.map((user) => user.username)
							.filter(Boolean)
							.join(", ");
					};

					const toNames = getNamesByIds(replyData.toUserIds);
					const ccNames = getNamesByIds(replyData.ccUserIds);
					const bccNames = getNamesByIds(replyData.bccUserIds);

					setRecipientUserIds({
						to: replyData.toUserIds || [],
						cc: replyData.ccUserIds || [],
						bcc: replyData.bccUserIds || [],
					});


					setMailData((previous) => ({
						...previous,

						// Keep the matched contract values.
						projectId: String(projectId || previous.projectId || ""),
						contractId: matchedId,
						contractName: matchedName,
						contractShortName: matchedShortName,

						// Display recipient names if these fields are used by your UI.
						to: toNames,
						cc: ccNames,
						bcc: bccNames,
					}));

					console.log("AUTO POPULATED REPLY ALL:", {
						toUserIds: replyData.toUserIds,
						ccUserIds: replyData.ccUserIds,
						bccUserIds: replyData.bccUserIds,

						toNames,
						ccNames,
						bccNames,
					});
				}

				setRequiredResponse(Boolean(replyData.requiredResponse));

			} else {
				console.error("Could not match reply contract", {
					replyData: {
						projectId: replyData.projectId,
						contractId: replyData.contractId,
						contractName: replyData.contractName,
						contractShortName: replyData.contractShortName,
					},
					availableContracts: loadedContracts.map((contract) => ({
						id: getId(contract),
						name: getFullName(contract),
						shortName: getShortName(contract),
					})),
				});

				// Preserve the original contract details if matching fails.
				setMailData((previous) => ({
					...previous,
					projectId: String(projectId || ""),
					contractId: contractId,
					contractName: contractName,
					contractShortName: contractShortName,
				}));

				setRequiredResponse(Boolean(replyData.requiredResponse));
			}

			if (cancelled) return;

			setAttachments([]);
			setRepositoryDocumentIds([]);
			setLinkedDocumentIds([]);
			setSelectedTags([]);

			// Consume navigation state so refreshing the page doesn't
			// unexpectedly prefill the same reply again.
			navigate(location.pathname, {
				replace: true,
				state: null,
			});
		};

		initializeReply().catch((error) => {
			console.error("Failed to initialize reply:", error);
		});

		return () => {
			cancelled = true;
		};
	}, [location.key, mailId]);

	// =====================================================
	// RENDER
	// =====================================================

	return (
		<div className={styles.container}>

			{/* =================================================
                HEADER
            ================================================= */}

			<div className={styles.pageHeader}>

				<div>
					<h2>Compose Mail</h2>
				</div>

				<div
					className={
						styles.headerButtons
					}
				>

					<button
						type="button"
						className={
							styles.secondaryBtn
						}
						onClick={
							handleSaveDraft
						}
						disabled={
							savingDraft
						}
					>

						<Save size={16} />

						{savingDraft
							? "Saving..."
							: "Save Draft"}

					</button>

					<button
						type="button"
						className={
							styles.iconBtn
						}
					>
						↗
					</button>

				</div>
			</div>


			{/* =================================================
    BASIC MAIL FIELDS
================================================= */}

			<div className={styles.formGrid}>

				{/* PROJECT */}
				<div className={styles.formField}>
					<label>
						Project <span>*</span>
					</label>

					<select
						name="projectId"
						value={mailData.projectId || ""}
						disabled={lockProjectContract}

						onChange={(e) => {
							const projectId = e.target.value;

							setMailData((prev) => ({
								...prev,
								projectId,
								contractId: "",
							}));

							setContracts([]);
							setContractRecipients([]);
							setRecipientSuggestions([]);
							setRecipientQuery("");
							setActiveRecipientField(null);

							fetchContracts(projectId);
						}}
					>
						<option value="">
							{loadingProjects ? "Loading projects..." : "Select Project"}
						</option>

						{projects.map((project) => {
							const id =
								project.project_id ??
								project.project_id_fk ??
								project.projectId;

							const name =
								project.project_name ??
								project.projectName ??
								id;

							return (
								<option key={id} value={id}>
									{name}
								</option>
							);
						})}
					</select>
				</div>

				{/* CONTRACT */}

				<div className={styles.formField}>
					<label>
						Contract <span>*</span>
					</label>

					<select
						name="contractId"
						value={mailData.contractId || ""}
						onChange={handleContractChange}
						disabled={lockProjectContract ||
							!mailData.projectId || loadingContracts}
					>
						<option value="">
							{loadingContracts ? "Loading contracts..." : "Select Contract"}
						</option>

						{contracts.map((contract) => {
							const id = contract.contract_id ?? contract.contractId;

							const fullName =
								contract.contract_name ??
								contract.contractName ??
								"";

							const shortName =
								fullName.length > 65
									? `${fullName.slice(0, 62)}...`
									: fullName;

							return (
								<option
									key={id}
									value={id}
									title={fullName}
								>
									{shortName}
								</option>
							);

							// return (
							// 	<option
							// 		key={id}
							// 		value={id}
							// 		title={fullName}
							// 	>
							// 		{fullName}
							// 	</option>
							// );
						})}
					</select>
				</div>


				{/* TO */}
				<div className={styles.formField}>
					<label>
						To <span>*</span>
					</label>

					<div className={styles.recipientInputWrapper}>
						<input
							type="text"
							name="to"
							placeholder="Enter name or email address..."
							value={mailData.to}
							onChange={handleRecipientChange}
							onFocus={() => {
								setActiveRecipientField("to");
								const parts = (mailData.to || "").split(",");
								setRecipientQuery(parts[parts.length - 1].trim());
							}}
							autoComplete="off"
						/>

						{activeRecipientField === "to" &&
							recipientQuery.trim().length >= 2 && (
								<div className={styles.recipientSuggestions}>
									{recipientLoading && (
										<div className={styles.recipientSuggestionEmpty}>
											Searching users...
										</div>
									)}

									{!recipientLoading &&
										recipientSuggestions.length === 0 && (
											<div className={styles.recipientSuggestionEmpty}>
												No matching users found
											</div>
										)}

									{!recipientLoading &&
										recipientSuggestions.map((user) => (
											<button
												type="button"
												key={user.userId || user.emailId}
												className={styles.recipientSuggestion}
												onMouseDown={(e) => e.preventDefault()}
												onClick={() => selectRecipient("to", user)}
											>
												<span className={styles.recipientAvatar}>
													{(user.username || user.userId || "U")
														.charAt(0)
														.toUpperCase()}
												</span>

												<span className={styles.recipientDetails}>
													<strong>{user.username || "Unknown user"}</strong>
													<small>{user.userId}</small>
													<small>{user.emailId}</small>
												</span>
											</button>
										))}
								</div>
							)}
					</div>

					<small>
						Example: user1@gmail.com, user2@gmail.com
					</small>
				</div>

				{/* CC */}
				<div className={styles.formField}>
					<label>CC</label>

					<div className={styles.recipientInputWrapper}>
						<input
							type="text"
							name="cc"
							placeholder="Enter CC name or email address..."
							value={mailData.cc}
							onChange={handleRecipientChange}
							onFocus={() => {
								setActiveRecipientField("cc");
								const parts = (mailData.cc || "").split(",");
								setRecipientQuery(parts[parts.length - 1].trim());
							}}
							autoComplete="off"
						/>

						{activeRecipientField === "cc" &&
							recipientQuery.trim().length >= 2 && (
								<div className={styles.recipientSuggestions}>
									{recipientLoading && (
										<div className={styles.recipientSuggestionEmpty}>
											Searching users...
										</div>
									)}

									{!recipientLoading &&
										recipientSuggestions.length === 0 && (
											<div className={styles.recipientSuggestionEmpty}>
												No matching users found
											</div>
										)}

									{!recipientLoading &&
										recipientSuggestions.map((user) => (
											<button
												type="button"
												key={user.userId || user.emailId}
												className={styles.recipientSuggestion}
												onMouseDown={(e) => e.preventDefault()}
												onClick={() => selectRecipient("cc", user)}
											>
												<span className={styles.recipientAvatar}>
													{(user.username || user.userId || "U")
														.charAt(0)
														.toUpperCase()}
												</span>

												<span className={styles.recipientDetails}>
													<strong>
														{user.username || user.userId}
													</strong>
													<small>{user.userId}</small>
													<small>{user.emailId}</small>
												</span>
											</button>
										))}
								</div>
							)}
					</div>
				</div>

				{/* BCC */}
				<div className={styles.formField}>
					<label>BCC</label>

					<div className={styles.recipientInputWrapper}>
						<input
							type="text"
							name="bcc"
							placeholder="Enter BCC name or email address..."
							value={mailData.bcc}
							onChange={handleRecipientChange}
							onFocus={() => {
								setActiveRecipientField("bcc");
								const parts = (mailData.bcc || "").split(",");
								setRecipientQuery(parts[parts.length - 1].trim());
							}}
							autoComplete="off"
						/>

						{activeRecipientField === "bcc" &&
							recipientQuery.trim().length >= 2 && (
								<div className={styles.recipientSuggestions}>
									{recipientLoading && (
										<div className={styles.recipientSuggestionEmpty}>
											Searching users...
										</div>
									)}

									{!recipientLoading &&
										recipientSuggestions.length === 0 && (
											<div className={styles.recipientSuggestionEmpty}>
												No matching users found
											</div>
										)}

									{!recipientLoading &&
										recipientSuggestions.map((user) => (
											<button
												type="button"
												key={user.userId || user.emailId}
												className={styles.recipientSuggestion}
												onMouseDown={(e) => e.preventDefault()}
												onClick={() => selectRecipient("bcc", user)}
											>
												<span className={styles.recipientAvatar}>
													{(user.username || user.userId || "U")
														.charAt(0)
														.toUpperCase()}
												</span>

												<span className={styles.recipientDetails}>
													<strong>
														{user.username || user.userId}
													</strong>
													<small>{user.userId}</small>
													<small>{user.emailId}</small>
												</span>
											</button>
										))}
								</div>
							)}
					</div>
				</div>

				{/* SUBJECT */}
				<div className={styles.formField}>
					<label>
						Subject <span>*</span>
					</label>

					<input
						type="text"
						name="subject"
						placeholder="Enter subject..."
						value={mailData.subject}
						onChange={handleChange}
					/>
				</div>

			</div>



			<div className={styles.formGrid}>
				{/* REFERENCE */}

				<div className={styles.referenceBox}>
					<span>Reference / Mail ID (Auto)</span>
					<strong>{mailData.referenceId}</strong>
				</div>

				{/* correspondance letter no */}

				<div className={styles.optionCard}>
					<label className={styles.mtp0}>Correspondence Letter No</label>

					<div className={styles.correspondenceDropdown}>
						<input
							type="text"
							name="correspondenceLetterNo"
							value={mailData.correspondenceLetterNo || ""}
							onChange={handleCorrespondenceChange}
							onFocus={() => setShowCorrespondenceDropdown(true)}
							onBlur={() => {
								// Delay closing so dropdown options remain clickable.
								setTimeout(() => {
									setShowCorrespondenceDropdown(false);
								}, 150);
							}}
							placeholder="Search or enter letter number..."
							autoComplete="off"
						/>

						{showCorrespondenceDropdown && (
							<div className={styles.correspondenceOptions}>
								{correspondenceLetterNumbers
									.filter(number =>
										number.toLowerCase().includes(
											(mailData.correspondenceLetterNo || "")
												.trim()
												.toLowerCase()
										)
									)
									.map(number => (
										<button
											type="button"
											key={number}
											className={styles.correspondenceOption}
											onMouseDown={e => e.preventDefault()}
											onClick={() =>
												selectCorrespondenceNumber(number)
											}
										>
											{number}
										</button>
									))}

								{mailData.correspondenceLetterNo?.trim() &&
									!correspondenceLetterNumbers.some(
										number =>
											number.toLowerCase() ===
											mailData.correspondenceLetterNo.trim().toLowerCase()
									) && (
										<button
											type="button"
											className={styles.addCorrespondenceOption}
											onMouseDown={e => e.preventDefault()}
											onClick={addCorrespondenceNumber}
										>
											<Plus size={15} />
											Add "{mailData.correspondenceLetterNo.trim()}"
										</button>
									)}

								{!mailData.correspondenceLetterNo?.trim() &&
									correspondenceLetterNumbers.length === 0 && (
										<div className={styles.noCorrespondenceOptions}>
											No correspondence numbers available
										</div>
									)}
							</div>
						)}
					</div>
				</div>

			</div>



			{/* =================================================
                OPTIONS
            ================================================= */}

			<div
				className={
					styles.optionGrid
				}
			>

				{/* CATEGORY */}

				<div className={styles.optionCard}>

					<label>
						Category <span>*</span>
					</label>

					<select
						name="category"
						value={mailData.category || ""}
						onChange={handleChange}
					>
						{/* Make sure loaded category is also available */}
						{mailData.category &&
							!categories.includes(mailData.category) && (
								<option value={mailData.category}>
									{mailData.category}
								</option>
							)}

						{categories.map(category => (
							<option
								key={category}
								value={category}
							>
								{category}
							</option>
						))}
					</select>

					<button
						type="button"
						className={styles.linkButton}
						onClick={handleAddCategory}
					>
						<Plus size={14} />
						New Category
					</button>

				</div>

				{/* REQUIRED RESPONSE */}

				<div
					className={
						styles.optionCard
					}
				>

					<label>
						Required Response
						<span>*</span>
					</label>

					<div
						className={
							styles.radioRow
						}
					>

						<label>

							<input
								type="radio"
								checked={
									!requiredResponse
								}
								onChange={() =>
									setRequiredResponse(
										false
									)
								}
							/>

							No

						</label>

						<label>

							<input
								type="radio"
								checked={
									requiredResponse
								}
								onChange={() =>
									setRequiredResponse(
										true
									)
								}
							/>

							Yes

						</label>

					</div>

				</div>

				{/* TARGET DATE */}

				<div
					className={
						styles.optionCard
					}
				>

					<label>
						Target Response Date
						<span>*</span>
					</label>

					<div
						className={
							styles.dateInput
						}
					>

						<Calendar size={18} />

						<input
							type="date"
							name="responseDate"
							value={
								mailData.responseDate
							}
							onChange={
								handleChange
							}
							disabled={
								!requiredResponse
							}
						/>

					</div>

					<small>
						You will be reminded
						before due date.
					</small>

				</div>

				{/* PRIORITY */}

				<div
					className={
						styles.optionCard
					}
				>

					<label>
						Priority
					</label>

					<div
						className={
							styles.priorityRow
						}
					>

						{[
							"LOW",
							"NORMAL",
							"HIGH",
							"URGENT"
						].map(priority => (

							<label
								key={
									priority
								}
								className={
									styles[
									priority.toLowerCase()
									]
								}
							>

								<input
									type="radio"
									name="priority"
									value={
										priority
									}
									checked={
										mailData.priority ===
										priority
									}
									onChange={
										handleChange
									}
								/>

								{priority}

							</label>

						))}

					</div>

				</div>

			</div>

			{/* ==================================================
					ATTACHMENT AREA
				================================================== */}

			<div className={styles.attachmentSection}>

				<div className={styles.attachmentActions}>

					{/* LOCAL SYSTEM FILE */}
					<button
						type="button"
						className={styles.attachButton}
						onClick={() => {
							localFileInputRef.current?.click();
						}}
					>
						<Paperclip size={16} />
						<span>Attach File</span>
					</button>

					<input
						ref={localFileInputRef}
						type="file"
						multiple
						hidden
						onChange={handleFileSelect}
					/>

					{/* REPOSITORY */}
					<button
						type="button"
						className={styles.repositoryButton}
						onClick={() => setShowRepository(true)}
					>
						<HardDrive size={16} />
						<span>From Repository</span>
					</button>

				</div>

				{/* SELECTED LOCAL FILES */}
				{attachments.length > 0 && (
					<div className={styles.attachmentsList}>

						{attachments.map((file, index) => {

							const fileName =
								file.documentName ||
								file.name ||
								file.fileName ||
								"Attachment";

							const fileSize =
								file.fileSize ??
								file.size;

							return (
								<div
									key={
										file.id ??
										`${fileName}-${index}`
									}
									className={styles.attachmentItem}
								>

									<div className={styles.attachmentFileIcon}>
										<FileIcon size={17} />
									</div>

									<div className={styles.attachmentInfo}>

										<span
											title={fileName}
										>
											{fileName}
										</span>

										{fileSize != null && (
											<small>
												{formatFileSize(fileSize)}
											</small>
										)}

									</div>

									<button
										type="button"
										className={styles.removeAttachment}
										onClick={() =>
											removeAttachment(index)
										}
										aria-label="Remove attachment"
									>
										<X size={15} />
									</button>

								</div>
							);
						})}

					</div>
				)}

			</div>



			{/* ======================================================
				REPOSITORY POPUP
			====================================================== */}

			<MailRepositoryPicker
				open={showRepository}
				onClose={() =>
					setShowRepository(false)
				}
				onSelect={
					handleRepositorySelect
				}
			/>




			{/* LINKED DOCUMENTS */}

			{linkedDocumentIds.length >
				0 && (

					<div
						className={
							styles.selectedAttachments
						}
					>

						<strong>
							Linked Documents
						</strong>

						{linkedDocumentIds.map(
							id => {

								const document =
									findRepositoryDocument(
										id
									);

								return (

									<div
										key={
											`link-${id}`
										}
										className={
											styles.attachmentItem
										}
									>

										<Link2
											size={16}
										/>

										<span>
											{document
												? getDocumentName(
													document
												)
												: `Document ID: ${id}`}
										</span>

										<button
											type="button"
											onClick={() =>
												removeLinkedDocument(
													id
												)
											}
										>
											×
										</button>

									</div>

								);
							}
						)}

					</div>

				)}

			{/* =================================================
                MESSAGE
            ================================================= */}

			<div
				className={
					styles.section
				}
			>

				<label
					className={
						styles.editorLabel
					}
				>
					Message <span>*</span>
				</label>

				<textarea
					className={
						styles.messageEditor
					}
					name="body"
					placeholder={
						"Type your message here..."
					}
					rows={12}
					value={
						mailData.body
					}
					onChange={
						handleChange
					}
				/>

			</div>

			{/* Message Editor */}
			{/* Keep your existing message editor JSX above this section */}

			{/* Quoted Original Email */}
			{quotedOriginalMessage && (
				<div className={styles.quotedOriginalMessage}>
					<div className={styles.quotedHeader}>
						<span className={styles.quotedBar}></span>
						<span>Original Message</span>
					</div>

					<div className={styles.quotedBody}>
						{quotedOriginalMessage.split("\n").map((line, index) => (
							<div key={index}>
								{line || "\u00A0"}
							</div>
						))}
					</div>
				</div>
			)}

			{/* =================================================
            TAGS / LABELS
             ================================================= */}

			<div className={styles.section}>

				<label className={styles.editorLabel}>
					Tags / Labels
				</label>

				{/* SUGGESTED TAGS */}
				<div style={{ marginBottom: "15px" }}>

					<div
						style={{
							fontSize: "13px",
							fontWeight: "600",
							marginBottom: "8px",
							color: "#555"
						}}
					>
						Suggested Tags
					</div>

					<div
						style={{
							display: "flex",
							flexWrap: "wrap",
							gap: "8px"
						}}
					>

						{suggestedTags.map(tag => {

							const selected =
								selectedTags.some(
									selectedTag =>
										selectedTag.toLowerCase() ===
										tag.toLowerCase()
								);

							return (
								<button
									key={tag}
									type="button"
									disabled={selected}
									onClick={() =>
										handleSuggestedTag(tag)
									}
									style={{
										padding: "6px 12px",
										borderRadius: "15px",
										border: "1px solid #ccc",
										background: selected
											? "#e3f2fd"
											: "#fff",
										color: selected
											? "#1976d2"
											: "#444",
										cursor: selected
											? "default"
											: "pointer"
									}}
								>
									{tag}
								</button>
							);
						})}

					</div>

				</div>


				{/* ADD NEW TAG */}
				<div
					style={{
						display: "flex",
						gap: "8px",
						marginBottom: "15px"
					}}
				>

					<input
						type="text"
						value={newTag}
						onChange={(e) => {
							console.log(
								"Typing tag:",
								e.target.value
							);

							setNewTag(e.target.value);
						}}
						onKeyDown={handleTagKeyDown}
						placeholder="Enter new tag..."
						style={{
							flex: 1,
							padding: "9px 12px",
							border: "1px solid #ccc",
							borderRadius: "6px",
							outline: "none"
						}}
					/>

					<button
						type="button"
						onClick={handleAddTag}
						style={{
							padding: "9px 16px",
							border: "none",
							borderRadius: "6px",
							background: "#1976d2",
							color: "#fff",
							cursor: "pointer",
							display: "flex",
							alignItems: "center",
							gap: "5px"
						}}
					>
						<Plus size={14} />
						Add Tag
					</button>

				</div>


				{/* SELECTED TAGS */}
				<div className={styles.selectedTags}>

					{selectedTags.length === 0 ? (

						<span
							style={{
								color: "#888",
								fontSize: "14px"
							}}
						>
							No tags added
						</span>

					) : (

						selectedTags.map(tag => (

							<span
								key={tag}
								className={styles.tagChip}
							>
								{tag}

								<button
									type="button"
									onClick={() =>
										handleRemoveTag(tag)
									}
								>
									×
								</button>

							</span>

						))

					)}

				</div>

			</div>
			{/* =================================================
                MESSAGE
            ================================================= */}

			{message && (

				<div
					className={
						styles.statusMessage
					}
				>
					{message}
				</div>

			)}

			{/* =================================================
                FOOTER
            ================================================= */}

			<div
				className={
					styles.footerButtons
				}
			>

				<button
					type="button"
					className={
						styles.previewBtn
					}
					onClick={
						handlePreview
					}
				>

					<Eye size={18} />

					Preview

				</button>

				<button
					type="button"
					className={
						styles.draftBtn
					}
					onClick={
						handleSaveDraft
					}
					disabled={
						savingDraft
					}
				>

					<Save size={18} />

					{savingDraft
						? "Saving..."
						: "Save Draft"}

				</button>

				<button
					type="button"
					className={
						styles.sendBtn
					}
					onClick={
						handleSend
					}
					disabled={
						sending
					}
				>

					<Send size={18} />

					{sending
						? "Sending..."
						: "Send"}

					<ChevronDown
						size={16}
					/>

				</button>

			</div>

			{/* =================================================
                REPOSITORY MODAL
            ================================================= */}

			{showRepositoryModal && (

				<RepositoryDocumentModal

					mode={
						repositoryMode
					}

					documents={
						filteredRepositoryDocuments
					}

					loading={
						repositoryLoading
					}

					search={
						repositorySearch
					}

					setSearch={
						setRepositorySearch
					}

					selectedIds={
						selectedRepositoryIds
					}

					onToggle={
						toggleRepositoryDocument
					}

					onClose={
						closeRepository
					}

					onConfirm={
						confirmRepositorySelection
					}

					getDocumentId={
						getDocumentId
					}

					getDocumentName={
						getDocumentName
					}

				/>

			)}

			<Outlet />

		</div>
	);
}

// ============================================================
// FILE SIZE HELPER
// ============================================================

function formatFileSize(bytes) {

	if (
		bytes === null ||
		bytes === undefined
	) {
		return "";
	}

	if (bytes === 0) {
		return "0 Bytes";
	}

	const units = [
		"Bytes",
		"KB",
		"MB",
		"GB",
		"TB",
	];

	const index =
		Math.floor(
			Math.log(bytes) /
			Math.log(1024)
		);

	return `${parseFloat(
		(
			bytes /
			Math.pow(
				1024,
				index
			)
		).toFixed(2)
	)} ${units[index]}`;

}


// =====================================================
// REPOSITORY DOCUMENT MODAL
// =====================================================

function RepositoryDocumentModal({
	mode,
	documents,
	loading,
	search,
	setSearch,
	selectedIds,
	onToggle,
	onClose,
	onConfirm,
	getDocumentId,
	getDocumentName
}) {

	return (

		<div
			style={{
				position: "fixed",
				inset: 0,
				background:
					"rgba(0,0,0,0.45)",
				display: "flex",
				justifyContent:
					"center",
				alignItems:
					"center",
				zIndex: 9999
			}}
		>

			<div
				style={{
					width: "700px",
					maxWidth: "95%",
					maxHeight: "85vh",
					background: "#fff",
					borderRadius: "10px",
					boxShadow:
						"0 10px 40px rgba(0,0,0,0.25)",
					display: "flex",
					flexDirection: "column"
				}}
			>

				{/* HEADER */}

				<div
					style={{
						padding: "18px 20px",
						borderBottom:
							"1px solid #ddd",
						display: "flex",
						justifyContent:
							"space-between",
						alignItems:
							"center"
					}}
				>

					<div>

						<h3
							style={{
								margin: 0
							}}
						>
							{mode === "ATTACH"
								? "Select Repository Documents"
								: "Link Repository Documents"}
						</h3>

						<small>
							Select one or more
							documents
						</small>

					</div>

					<button
						type="button"
						onClick={
							onClose
						}
						style={{
							border: "none",
							background:
								"transparent",
							cursor: "pointer"
						}}
					>

						<X size={22} />

					</button>

				</div>

				{/* SEARCH */}

				<div
					style={{
						padding: "15px 20px",
						borderBottom:
							"1px solid #eee"
					}}
				>

					<div
						style={{
							display: "flex",
							alignItems:
								"center",
							gap: "8px",
							border:
								"1px solid #ccc",
							borderRadius:
								"6px",
							padding:
								"8px 10px"
						}}
					>

						<Search
							size={18}
						/>

						<input
							type="text"
							value={
								search
							}
							onChange={e =>
								setSearch(
									e.target.value
								)
							}
							placeholder={
								"Search documents..."
							}
							style={{
								border: "none",
								outline: "none",
								width: "100%"
							}}
						/>

					</div>

				</div>

				{/* DOCUMENT LIST */}

				<div
					style={{
						padding: "10px 20px",
						overflowY:
							"auto",
						flex: 1
					}}
				>

					{loading && (

						<div
							style={{
								textAlign:
									"center",
								padding:
									"30px"
							}}
						>
							Loading repository
							documents...
						</div>

					)}

					{!loading &&
						documents.length ===
						0 && (

							<div
								style={{
									textAlign:
										"center",
									padding:
										"40px",
									color:
										"#777"
								}}
							>
								No repository
								documents found.
							</div>

						)}

					{!loading &&
						documents.map(
							document => {

								const id =
									getDocumentId(
										document
									);

								const name =
									getDocumentName(
										document
									);

								const selected =
									selectedIds.includes(
										id
									);

								return (

									<div
										key={id}
										onClick={() =>
											onToggle(
												id
											)
										}
										style={{
											display:
												"flex",
											alignItems:
												"center",
											gap:
												"12px",
											padding:
												"12px",
											marginBottom:
												"6px",
											border:
												selected
													? "1px solid #1976d2"
													: "1px solid #ddd",
											borderRadius:
												"6px",
											background:
												selected
													? "#eef6ff"
													: "#fff",
											cursor:
												"pointer"
										}}
									>

										<input
											type="checkbox"
											checked={
												selected
											}
											onChange={() =>
												onToggle(
													id
												)
											}
											onClick={e =>
												e.stopPropagation()
											}
										/>

										<FileText
											size={
												20
											}
										/>

										<div
											style={{
												flex: 1
											}}
										>

											<div
												style={{
													fontWeight:
														600
												}}
											>
												{name}
											</div>

											{document.category && (

												<small>
													Category:
													{" "}
													{
														document.category
													}
												</small>

											)}

										</div>

									</div>

								);
							}
						)}

				</div>

				{/* FOOTER */}

				<div
					style={{
						padding:
							"15px 20px",
						borderTop:
							"1px solid #ddd",
						display:
							"flex",
						justifyContent:
							"flex-end",
						gap: "10px"
					}}
				>

					<button
						type="button"
						onClick={
							onClose
						}
					>
						Cancel
					</button>

					<button
						type="button"
						onClick={
							onConfirm
						}
						disabled={
							selectedIds.length ===
							0
						}
					>
						{mode === "ATTACH"
							? `Attach Selected (${selectedIds.length})`
							: `Link Selected (${selectedIds.length})`}
					</button>

				</div>

			</div>

		</div>
	);
}