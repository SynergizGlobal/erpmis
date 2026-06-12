import React, { useEffect, useState, useRef } from "react";
import { useForm } from "react-hook-form";
import Select from "react-select";
import styles from "./NewActivitiesUpdate.module.css";
import { API_BASE_URL } from "../../../config";
import api from "../../../api/axiosInstance";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";


export default function NewActivitiesUpdate() {

	// ---------- LIST STATES ----------
	const [projectsList, setProjectsList] = useState([]);
	const [contractsList, setContractsList] = useState([]);
	const [structureTypeList, setStructureTypesList] = useState([]);
	const [structureList, setStructureList] = useState([]);
	const [componentList, setComponentList] = useState([]);
	const [elementsList, setElementsList] = useState([]);
	const [activitiesList, setActivityList] = useState([]);

	// ---------- SELECTED STATES ----------
	const [selectedProject, setSelectedProject] = useState(null);
	const [selectedContract, setSelectedContract] = useState(null);
	const [selectedStructureType, setSelectedStructureType] = useState(null);
	const [selectedStructure, setSelectedStructure] = useState(null);
	const [selectedComponent, setSelectedComponent] = useState(null);
	const [selectedElement, setSelectedElement] = useState(null);
	
	const [images, setImages] = useState([]);
	const [selectedFiles, setSelectedFiles] = useState([]);

	// ---------- FORM STATES ----------
	const [progressDate, setProgressDate] = useState(
		new Date().toISOString().split("T")[0]
	);
	const [remarks, setRemarks] = useState("");

	//-------------Rrrors=-----------
	const [errors, setErrors] = useState({});

	const [latestData, setLatestData] = useState([]);

	const [latesDataLoading, setLatesDataLoading] = useState(false);
	const [selectingProjectFormAction, setSelectingProjectFromAction] = useState(false);
	const [isLoadingData,setLoadingData] = useState(false);
	const [isSubmiting, setIsSubmiting] = useState(false);
	const hasLoaded = useRef(false);

	

	// ---------- INITIAL LOAD ----------
	const loadInitialData = () => {
		api.post(`${API_BASE_URL}/newActivitiesUpdate`, {}, { withCredentials: true })
			.then(res => {
				const projects = (res.data.projectsList || []).map(p => ({
					value: p.project_id,
					label: p.project_name
				}));

				const contracts = (res.data.contractsList || []).map(c => ({
					value: c.contract_id,
					label: c.contract_short_name
				}));

				setProjectsList(projects);
				setContractsList(contracts);
			});
	};
	
	
	useEffect(() => {
		loadInitialData();
	}, []);
	
	
	useEffect(() => {

		if (!selectedProject) {

			setContractsList([]);

			loadInitialData();

			return;
		}

		api.post(
			`${API_BASE_URL}/getContractListForProject`,
			{
				project_id_fk: selectedProject?.value
			},
			{ withCredentials: true }
		)
		.then(res => {

			setContractsList(
				(res.data?.contractsList || []).map(c => ({
					value: c.contract_id,
					label: c.contract_short_name
				}))
			);

		})
		.catch(err => {

			console.error("Error loading contracts:", err);

			setContractsList([]);
		});

	}, [selectedProject]);
	
	
	

	useEffect(() => {

		try {
			setLatesDataLoading(true);
			api.post(`${API_BASE_URL}/ajax/getLastUpdateRows`, {}, { withCredentials: true })
				.then(res => {
					setLatestData((res.data || []));
				});
		}
		catch (err) {
			console.log("Error Occuered!" + err);
		}
		finally {
			setLatesDataLoading(false);
		}

	}, []);


	const fetchLastUpdateRows = async () => {
		try {
			setLatesDataLoading(true);
			api.post(`${API_BASE_URL}/ajax/getLastUpdateRows`, {}, { withCredentials: true })
				.then(res => {
					setLatestData((res.data || []));
				});
		}
		catch (err) {
			console.log("Error Occuered!" + err);
		}
		finally {
			setLatesDataLoading(false);
		}
	};
	

	// ---------- STRUCTURE TYPES ----------
	useEffect(() => {

		if (!selectedContract) {
			setStructureTypesList([]);
			return;
		}

		api.post(
			`${API_BASE_URL}/ajax/getStructureTypesInActivitiesUpdate`,
			{
				contract_id_fk: selectedContract?.value
			},
			{ withCredentials: true }
		)
		.then(res => {

			setStructureTypesList(
				(res.data || []).map(s => ({
					value: s.structure_type,
					label: s.structure_type
				}))
			);

		})
		.catch(err => {

			console.error("Error loading structure types:", err);

			setStructureTypesList([]);
		});

	}, [selectedContract]);

	// ---------- STRUCTURES ----------
	useEffect(() => {

		if (!selectedContract || !selectedStructureType) {
			setStructureList([]);
			return;
		}

		api.post(
			`${API_BASE_URL}/ajax/getNewActivitiesUpdateStructures`,
			{
				contract_id_fk: selectedContract?.value,
				structure_type_fk: selectedStructureType?.value
			},
			{ withCredentials: true }
		)
		.then(res => {

			setStructureList(
				(res.data || []).map(s => ({
					value: s.strip_chart_structure_id_fk,
					label: s.strip_chart_structure_id_fk
				}))
			);

		})
		.catch(err => {

			console.error("Error loading structures:", err);

			setStructureList([]);
		});

	}, [
		selectedContract,
		selectedStructureType
	]);

	// ---------- COMPONENTS ----------
	useEffect(() => {

		if (
			!selectedContract ||
			!selectedStructure ||
			!selectedStructureType
		) {
			setComponentList([]);
			return;
		}

		api.post(
			`${API_BASE_URL}/ajax/getNewActivitiesUpdateComponentsList`,
			{
				contract_id_fk: selectedContract?.value,
				strip_chart_structure_id_fk: selectedStructure?.value,
				structure_type_fk: selectedStructureType?.value
			},
			{ withCredentials: true }
		)
		.then(res => {

			setComponentList(
				(res.data || []).map(c => ({
					value: c.strip_chart_component,
					label: c.strip_chart_component
				}))
			);

		})
		.catch(err => {

			console.error("Error loading components:", err);

			setComponentList([]);
		});

	}, [
		selectedContract,
		selectedStructure,
		selectedStructureType
	]);

	// ---------- ELEMENTS ----------
	useEffect(() => {
		if (
			!selectedContract ||
			!selectedStructure ||
			!selectedStructureType ||
			!selectedComponent
		) {
			setElementsList([]);
			return;
		}
		api.post(`${API_BASE_URL}/ajax/getNewActivitiesUpdateComponentIdsList`,
			{
				contract_id_fk: selectedContract.value,
				strip_chart_structure_id_fk: selectedStructure.value,
				strip_chart_component: selectedComponent.value,
				structure_type_fk: selectedStructureType.value
			},
			{ withCredentials: true }
		).then(res => {
			setElementsList(res.data.map(e => ({ value: e.strip_chart_component_id, label: e.strip_chart_component_id })));
		});
	}, [selectedComponent]);

	// ---------- ACTIVITIES ----------
	useEffect(() => {
		// Parent filters must exist
		if (!selectedContract || !selectedStructure || !selectedStructureType) {
			setActivityList([]);
			return;
		}

		// At least ONE of these must be selected
		if (!selectedComponent && !selectedElement) {
			setActivityList([]);
			return;
		}

		const fetchActivities = async () => {
			try {
				if (!selectedComponent) {
					setActivityList([]);
					return;
				}
				const res = await api.post(
					`${API_BASE_URL}/ajax/getNewActivitiesfiltersList`,
					{
						contract_id_fk: selectedContract.value,
						strip_chart_structure_id_fk: selectedStructure.value,
						structure_type_fk: selectedStructureType.value,
						strip_chart_component: selectedComponent?.value || null,
						strip_chart_component_id: selectedElement?.value || null
					},
					{ withCredentials: true }
				);

				setActivityList(res.data || []);
			} catch (err) {
				console.error("Failed to load activities", err);
				setActivityList([]);
			}
		};

		fetchActivities();

	}, [
		selectedContract,
		selectedStructure,
		selectedStructureType,
		selectedComponent,
		selectedElement
	]);


	const fetchActivities = async () => {
		try {
			const res = await api.post(
				`${API_BASE_URL}/ajax/getNewActivitiesfiltersList`,
				{
					contract_id_fk: selectedContract.value,
					strip_chart_structure_id_fk: selectedStructure.value,
					structure_type_fk: selectedStructureType.value,
					strip_chart_component: selectedComponent?.value || null,
					strip_chart_component_id: selectedElement?.value || null
				},
				{ withCredentials: true }
			);

			setActivityList(res.data || []);
		} catch (err) {
			console.error("Failed to load activities", err);
			setActivityList([]);
		}
	};


	// ---------- HANDLERS ----------
	const handleActualChange = (index, value) => {
		const updated = [...activitiesList];
		updated[index].actual = value;
		setActivityList(updated);
	};

	const handleScopeChange = (index, value) => {
		const updatedList = [...activitiesList];
		updatedList[index].scope = value;
		setActivityList(updatedList);
	};

	
	const handleDateChange = (index, field, value) => {

		let formattedValue = "";

		try {

			// react-datepicker Date object
			if (value instanceof Date) {

				if (isNaN(value.getTime())) {
					return;
				}

				formattedValue = convertPayloadDate(value);
			}

			// string value
			else if (typeof value === "string") {

				// already yyyy-MM-dd
				if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {

					formattedValue = value;

				} else {

					const parsed = new Date(value);

					if (isNaN(parsed.getTime())) {
						return;
					}

					formattedValue =
						convertPayloadDate(parsed);
				}
			}

			// invalid value
			else {

				return;
			}

			setActivityList(prev => {

				const updated = [...prev];

				updated[index] = {
					...updated[index],
					[field]: formattedValue
				};

				return updated;
			});

		} catch (e) {

			console.error("Date parsing error:", e);
		}
	};


	const convertPayloadDate = (date) => {

		if (!date) return "";

		try {

			const d = new Date(date);

			if (isNaN(d.getTime())) {
				return "";
			}

			const year = d.getFullYear();

			const month = String(
				d.getMonth() + 1
			).padStart(2, "0");

			const day = String(
				d.getDate()
			).padStart(2, "0");

			return `${year}-${month}-${day}`;

		} catch (e) {

			console.error("Invalid payload date:", e);

			return "";
		}
	};

	const handleUpdate = async () => {
		const newErrors = {};

		if (!progressDate) {
			alert("Please select Progress Date");
			return;
		}

		if (!selectedContract) newErrors.contract_id_fk = true;
		if (!selectedStructureType) newErrors.structure_type_fk = true;
		if (!selectedStructure) newErrors.structure = true;
		if (!selectedComponent) newErrors.strip_chart_component = true;

		setErrors(newErrors);

		if (Object.keys(newErrors).length > 0) return;

		try {
			setIsSubmiting(true);

			const activity_ids = activitiesList.map(
				(a) => a.activity_id
			);

			const actualScopes = activitiesList.map(
				(a) => (a.actual ? a.actual.toString() : "")
			);

			const totalScopes = activitiesList.map(
				(a) => (a.scope ? a.scope.toString() : "0")
			);

			const completedScopes = activitiesList.map(
				(a) => (a.completed ? a.completed.toString() : "0")
			);

			const baseLineStart = activitiesList.map(
				(a) => convertPayloadDate(a.planned_start)
			);

			const baseLineFinish = activitiesList.map(
				(a) => convertPayloadDate(a.planned_finish)
			);

			const start = activitiesList.map(
				(a) => convertPayloadDate(a.start)
			);

			const finish = activitiesList.map(
				(a) => convertPayloadDate(a.finish)
			);

			// FormData
			const formData = new FormData();

			formData.append("contract_id_fk", selectedContract?.value);
			formData.append("structure_type_fk", selectedStructureType?.value);
			formData.append("strip_chart_structure_id_fk", selectedStructure?.value);
			formData.append("strip_chart_component", selectedComponent?.value);
			formData.append("strip_chart_component_id", selectedElement?.value);
			formData.append("progress_date", convertPayloadDate(progressDate));
			formData.append("remarks", remarks);

			// Arrays
			activity_ids.forEach((item) => {
				formData.append("activity_ids", item);
			});

			actualScopes.forEach((item) => {
				formData.append("actualScopes", item);
			});

			totalScopes.forEach((item) => {
				formData.append("totalScopes", item);
			});

			completedScopes.forEach((item) => {
				formData.append("completedScopes", item);
			});

			baseLineStart.forEach((item) => {
				formData.append("baseline_start_date", item);
			});

			baseLineFinish.forEach((item) => {
				formData.append("baseline_finish_date", item);
			});

			start.forEach((item) => {
				formData.append("start_date", item);
			});

			finish.forEach((item) => {
				formData.append("finish_date", item);
			});

			formData.append("scope", totalScopes.join(","));

			// Multiple Files
			if (selectedFiles.length > 0) {
				selectedFiles.forEach((file) => {
					formData.append("structureFileNames", file);
				});
			}

			const res = await api.post(
				`${API_BASE_URL}/update-new-activities-bulk`,
				formData,
				{
					withCredentials: true,
					headers: {
						"Content-Type": "multipart/form-data",
					},
				}
			);

			if (res.data.success) {
				alert(res.data.success);
				fetchActivities();
				fetchLastUpdateRows();
			} else if (res.data.error) {
				alert(res.data.error);
			} else {
				alert("Unexpected response from server");
			}

		} catch (err) {
			console.error(err);
			alert("Update failed");
		} finally {
			setIsSubmiting(false);
		}
	};


	const handleExport = async () => {
		const newErrors = {};



		if (!selectedContract) newErrors.contract_id_fk = true;
		if (!selectedStructureType) newErrors.structure_type_fk = true;
		if (!selectedStructure) newErrors.structure = true;
		if (!progressDate) newErrors.progress_date = true;

		setErrors(newErrors);
		if (Object.keys(newErrors).length > 0) return;

		try {

			const res = await api.post(
				`${API_BASE_URL}/exportActivitiesbyContract`,
				{
					contract_id_fk:
						selectedContract?.value || "",

					structure_type_fk:
						selectedStructureType?.value || "",

					strip_chart_structure_id_fk:
						selectedStructure?.value || "",

					progress_date:
						convertPayloadDate(progressDate),
				},
				{
					responseType: "blob",
					withCredentials: true
				}
			);

			const url =
				window.URL.createObjectURL(
					new Blob([res.data])
				);

			const link =
				document.createElement("a");

			link.href = url;

			link.download = "Activities.xlsx";

			link.click();

		} catch (error) {

			console.error(error);

			alert("Export failed");
		}
	};


	const handleResetButton = () => {

		setSelectedProject(null);
		setSelectedContract(null);
		setSelectedStructureType(null);
		setSelectedStructure(null);
		setSelectedComponent(null);
		setSelectedElement(null);
		setRemarks("");

		setActivityList([]);

		// Reset Photos
		setImages([]);
		setSelectedFiles([]);

		// Clear input
		const fileInput = document.getElementById("structureFileNames");

		if (fileInput) {
			fileInput.value = "";
		}
	};

	const [showModal, setShowModal] = useState(false);
	const [selectedFile, setSelectedFile] = useState(null);
	const [loading, setLoading] = useState(false);

	//  Handle file selection
	const handleFileChange = (e) => {
		setSelectedFile(e.target.files[0]);
	};

	const closeModal = () => {
		setShowModal(false);
		setSelectedFile(null);
	};

	
	const imagesPreview = (files) => {

		const newImages = files.map((file, index) => ({
			id: Date.now() + index,
			src: URL.createObjectURL(file),
			file: file
		}));

		setImages((prev) => [
			...prev,
			...newImages
		]);

		setSelectedFiles((prev) => [
			...prev,
			...files
		]);
	};
	
	
	const handleFileChangeAttachement = (e) => {

		const files = Array.from(e.target.files);

		if (files.length === 0) return;

		imagesPreview(files);

	};
	
	
	
	const removeli = (id) => {

		const imageToRemove = images.find(
			(img) => img.id === id
		);

		if (!imageToRemove) return;

		setImages((prevImages) =>
			prevImages.filter((img) => img.id !== id)
		);

		setSelectedFiles((prevFiles) =>
			prevFiles.filter(
				(file) => file !== imageToRemove.file
			)
		);
	};
	


	const handleUploadSubmit = async (e) => {
		e.preventDefault();

		if (!selectedFile) return alert("Select a file!");

		const formData = new FormData();
		formData.append("stripChartFile", selectedFile);

		try {
			setLoading(true);
			await api.post(`${API_BASE_URL}/upload-new-activities`, formData, {
				headers: { "Content-Type": "multipart/form-data" },
				withCredentials: true
			});
			alert("Upload successful!");
			closeModal();
			window.location.reload();
		} catch (err) {
			alert("Upload failed.");
			console.error(err);
			window.location.reload();
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {

		if (!selectingProjectFormAction) {
			return;
		}

		setSelectedContract(null);
		setSelectedStructureType(null);
		setSelectedStructure(null);
		setSelectedComponent(null);
		setSelectedElement(null);
		setSelectingProjectFromAction(false);

	}, [selectingProjectFormAction]);
	
	
	const handleActivityClick = async (activityId) => {

		try {
			setLoadingData(true);

			const response = await api.get("/ajax/bindData", {
				params: {
					activity_id: activityId
				}
			});

			if (!response.data || response.data.length === 0) {
				return;
			}

			const data = response.data[0];

			// ---------------- PROJECT ----------------

			const projectObj = projectsList.find(
				item => item.value === data.project_id_fk
			);

			setSelectingProjectFromAction(true);
			setSelectedProject(projectObj || null);

			// ---------------- CONTRACTS ----------------

			const contractRes = await api.post(
				`${API_BASE_URL}/getContractListForProject`,
				{ project_id_fk: data.project_id_fk },
				{ withCredentials: true }
			);

			const contractOptions = (contractRes.data.contractsList || []).map(c => ({
				value: c.contract_id,
				label: c.contract_short_name
			}));

			setContractsList(contractOptions);

			const contractObj = contractOptions.find(
				item => item.value === data.contract_id_fk
			);

			setSelectedContract(contractObj || null);

			// ---------------- STRUCTURE TYPES ----------------

			const structureTypeRes = await api.post(
				`${API_BASE_URL}/ajax/getStructureTypesInActivitiesUpdate`,
				{ contract_id_fk: data.contract_id_fk },
				{ withCredentials: true }
			);

			const structureTypeOptions = structureTypeRes.data.map(s => ({
				value: s.structure_type,
				label: s.structure_type
			}));

			setStructureTypesList(structureTypeOptions);

			const structureTypeObj = structureTypeOptions.find(
				item => item.value === data.structure_type_fk
			);

			setSelectedStructureType(structureTypeObj || null);

			// ---------------- STRUCTURES ----------------

			const structureRes = await api.post(
				`${API_BASE_URL}/ajax/getNewActivitiesUpdateStructures`,
				{
					contract_id_fk: data.contract_id_fk,
					structure_type_fk: data.structure_type_fk
				},
				{ withCredentials: true }
			);

			const structureOptions = structureRes.data.map(s => ({
				value: s.strip_chart_structure_id_fk,
				label: s.strip_chart_structure_id_fk
			}));

			setStructureList(structureOptions);

			const structureObj = structureOptions.find(
				item => item.value === data.structure
			);

			setSelectedStructure(structureObj || null);

			// ---------------- COMPONENTS ----------------

			const componentRes = await api.post(
				`${API_BASE_URL}/ajax/getNewActivitiesUpdateComponentsList`,
				{
					contract_id_fk: data.contract_id_fk,
					strip_chart_structure_id_fk: data.structure,
					structure_type_fk: data.structure_type_fk
				},
				{ withCredentials: true }
			);

			const componentOptions = componentRes.data.map(c => ({
				value: c.strip_chart_component,
				label: c.strip_chart_component
			}));

			setComponentList(componentOptions);

			const componentObj = componentOptions.find(
				item => item.value === data.strip_chart_component
			);

			setSelectedComponent(componentObj || null);
			setSelectedElement(null);

		} catch (error) {
			console.error(error);
		}
		finally{
			setLoadingData(false);
		}
	};
	
	
	useEffect(() => {

		const loadLatestData = async () => {

			try {

				setLoadingData(true);

				const response = await api.post(
					`${API_BASE_URL}/ajax/getLatestRowData`,
					{},
					{ withCredentials: true }
				);

				if (!response.data || response.data.length === 0) {
					return;
				}

				const data = response.data[0];

				// ---------------- PROJECT ----------------

				const projectObj = projectsList.find(
					item => item.value === data.project_id_fk
				);

				setSelectingProjectFromAction(true);
				setSelectedProject(projectObj || null);

				// ---------------- CONTRACTS ----------------

				const contractRes = await api.post(
					`${API_BASE_URL}/getContractListForProject`,
					{ project_id_fk: data.project_id_fk },
					{ withCredentials: true }
				);

				const contractOptions = (contractRes.data.contractsList || []).map(c => ({
					value: c.contract_id,
					label: c.contract_short_name
				}));

				setContractsList(contractOptions);

				const contractObj = contractOptions.find(
					item => item.value === data.contract_id_fk
				);

				setSelectedContract(contractObj || null);

				// ---------------- STRUCTURE TYPES ----------------

				const structureTypeRes = await api.post(
					`${API_BASE_URL}/ajax/getStructureTypesInActivitiesUpdate`,
					{ contract_id_fk: data.contract_id_fk },
					{ withCredentials: true }
				);

				const structureTypeOptions = structureTypeRes.data.map(s => ({
					value: s.structure_type,
					label: s.structure_type
				}));

				setStructureTypesList(structureTypeOptions);

				const structureTypeObj = structureTypeOptions.find(
					item => item.value === data.structure_type_fk
				);

				setSelectedStructureType(structureTypeObj || null);

				// ---------------- STRUCTURES ----------------

				const structureRes = await api.post(
					`${API_BASE_URL}/ajax/getNewActivitiesUpdateStructures`,
					{
						contract_id_fk: data.contract_id_fk,
						structure_type_fk: data.structure_type_fk
					},
					{ withCredentials: true }
				);

				const structureOptions = structureRes.data.map(s => ({
					value: s.strip_chart_structure_id_fk,
					label: s.strip_chart_structure_id_fk
				}));

				setStructureList(structureOptions);

				const structureObj = structureOptions.find(
					item => item.value === data.structure
				);

				setSelectedStructure(structureObj || null);

				// ---------------- COMPONENTS ----------------

				const componentRes = await api.post(
					`${API_BASE_URL}/ajax/getNewActivitiesUpdateComponentsList`,
					{
						contract_id_fk: data.contract_id_fk,
						strip_chart_structure_id_fk: data.structure,
						structure_type_fk: data.structure_type_fk
					},
					{ withCredentials: true }
				);

				const componentOptions = componentRes.data.map(c => ({
					value: c.strip_chart_component,
					label: c.strip_chart_component
				}));

				setComponentList(componentOptions);

				const componentObj = componentOptions.find(
					item => item.value === data.strip_chart_component
				);

				setSelectedComponent(componentObj || null);

				setSelectedElement(null);

			} catch (error) {

				console.error(error);

			} finally {

				setLoadingData(false);
			}
		};

		if (projectsList.length > 0 && !hasLoaded.current) {

			hasLoaded.current = true;

			loadLatestData();
		}

	}, [projectsList]);
	
	
	if (isLoadingData) {
		return (
			<div className={styles.loaderContainer}>
				<div className={styles.loader}></div>
				<p>Loading Activity Details..</p>
			</div>
		);
	}



	return (
		<div className={styles.container}>
			<div className="pageHeading">
				<h2>New Activities Update</h2>
				<div className="rightBtns md-none">
					<span>&nbsp;</span>
				</div>
			</div>

			<div className={styles.layoutWrapper}>
				{/* LEFT PANEL */}
				<div className={styles.leftSection}>

					<div className="form-row">
						<div className="form-field">
							<Select placeholder="Project"
							 value={selectedProject}
							  options={projectsList}
							  onChange={(val) => {
							  		setSelectingProjectFromAction(true);
							  		setSelectedProject(val);
							  	}}
							    isClearable />
						</div>
						<div className="form-field">
							<Select placeholder="Contract"
								value={selectedContract}
								options={contractsList}
								onChange={(val) => {
									setSelectedContract(val);
									setErrors(prev => ({ ...prev, contract_id_fk: false }));
									setSelectedStructureType(null);
									setSelectedStructure(null);
									setSelectedComponent(null);
									setSelectedElement(null);
								}}
								isClearable />
							<div>
								{errors.contract_id_fk && <span className="red">Required*</span>}
							</div>

						</div>
					</div>

					<div className="form-row flex-4">
						<div className="form-field">
							<Select
								placeholder="Structure Type"
								value={selectedStructureType}
								options={structureTypeList}
								onChange={(val) => {
									setSelectedStructureType(val);
									setErrors(prev => ({ ...prev, structure_type_fk: false }));
									setSelectedStructure(null);
									setSelectedComponent(null);
									setSelectedElement(null);
								}}
								isClearable
								isDisabled={!selectedContract}
							/>
							{errors.structure_type_fk && <span className="red">Required*</span>}
						</div>

						<div className="form-field">

							<Select placeholder="Structure"
								value={selectedStructure}
								options={structureList}
								onChange={(val) => {
									setSelectedStructure(val);
									setErrors(prev => ({ ...prev, structure: false }));
									setSelectedComponent(null);
									setSelectedElement(null);
								}}
								isClearable
								isDisabled={!selectedStructureType} />
								{errors.structure && <span className="red">Required*</span>}
						</div>
						<div className="form-field">
							<Select placeholder="Component"
								value={selectedComponent}
								options={componentList}
								onChange={(val) => {
									setSelectedComponent(val);
									setErrors(prev => ({ ...prev, strip_chart_component: false }));
									setSelectedElement(null);
								}}
								isDisabled={!selectedStructure}
								isClearable />
							{errors.strip_chart_component && <span className="red">Required*</span>}

						</div>
						<div className="form-field"><Select placeholder="Element" value={selectedElement} options={elementsList} onChange={setSelectedElement} isDisabled={!selectedComponent} isClearable /></div>

						<div className="form-row">						
						<div className="form-field">
							<label>
								Progress Date <span className="red">*</span>
							</label>

							<DatePicker
								selected={
									progressDate
										? new Date(progressDate)
										: null
								}
								onChange={(date) =>
									setProgressDate(
										convertPayloadDate(date)
									)
								}

								dateFormat="dd-MMM-yy"
								placeholderText="Select Progress Date"
								className="date-picker-input"

								showMonthDropdown
								showYearDropdown
								dropdownMode="select"
								adjustDateOnChange

								required
							/>
							{errors.progress_date && <span className="red">Required*</span>}
						</div>

						<div className="form-field">
							<label>Remarks</label>
							<input type="text" value={remarks} onChange={e => setRemarks(e.target.value)} />
						</div>
						
						<div className="form-field">
							<div className="file-field">

								<div className="btn bg-m t-c">

									<span>
										Attach Photo ({images.length})
									</span>

									<input
									    id="structureFileNames"
										type="file"
										name="structureFileNames"
										multiple
										accept="image/*"
										onChange={handleFileChangeAttachement}
									/>

								</div>

							</div>

							{/* IMAGE PREVIEW */}
							<div
								style={{
									marginTop: "10px",
									display: "flex",
									flexWrap: "wrap",
									gap: "10px"
								}}
							>

								{
									images.map((img) => (

										<div
											key={img.id}
											style={{
												position: "relative"
											}}
										>

											<button
												type="button"
												onClick={() => removeli(img.id)}
												style={{
													position: "absolute",
													top: "-5px",
													right: "-5px",
													background: "red",
													color: "#fff",
													border: "none",
													borderRadius: "50%",
													width: "20px",
													height: "20px",
													cursor: "pointer",
													zIndex: 10
												}}
											>
												x
											</button>

											<img
												src={img.src}
												alt="preview"
												style={{
													width: "100px",
													height: "100px",
													objectFit: "cover",
													border: "1px solid #ccc",
													borderRadius: "5px"
												}}
											/>

										</div>

									))
								}

							</div>

						</div>
						</div>

						
					</div>

					<div className="form-post-buttons">
						<button className="btn btn-primary" onClick={handleUpdate} disabled={isSubmiting}>{isSubmiting ? "Updating" : "Update"}</button>
						<button className="btn btn-secondary" onClick={handleResetButton}>Reset</button>
						<button className="btn btn-primary" onClick={handleExport}>Export</button>
						<button className="btn btn-secondary" onClick={() => setShowModal(true)}>Upload</button>
					</div>
				</div>
				{/* ---------------- RIGHT PANEL ---------------- */}
				<div className={styles.rightSection}>
					<h4>Latest Updated Structure → Component</h4>

					<div className={styles.latestBox}>

						{latesDataLoading ? (

							<div className={styles.latestLoader}>
								<div className={styles.loader}></div>
								<p>Loading latest updates...</p>
							</div>

						) : (

							latestData.slice(0, latestData.length).map((item, i) => (
								<p key={i}>
									<a
										href="#"
										onClick={(e) => {
											e.preventDefault();
											handleActivityClick(item.activity_id);
										}}
									>
										{item.structure} → {item.strip_chart_component}
									</a>
								</p>
							))

						)}

					</div>
				</div>
			</div>

			{activitiesList.length > 0 && (
				<div className={`dataTable ${styles.tableWrapper}`}>
					<table className={styles.projectTable}>
						<thead>
							<tr>
								<th>Task Code</th>
								<th>Activity</th>
								<th>Baseline Start</th>
								<th>Baseline Finish</th>
								<th>Expected Start</th>
								<th>Expected Finish</th>
								<th>Scope</th>
								<th>Validation Pending</th>
								<th>Completed</th>
								<th>Actual</th>
							</tr>
						</thead>
						<tbody>
							{activitiesList.map((a, i) => (
								<tr key={i}>
									<td>{a.p6_task_code}</td>

									<td>{a.strip_chart_activity_name}</td>
									<td>
										<DatePicker
											selected={
												a.planned_start
													? new Date(a.planned_start)
													: null
											}
											onChange={(date) =>
												handleDateChange(
													i,
													"planned_start",
													date
												)
											}
											dateFormat="dd-MMM-yy"
											placeholderText="Select Date"
											className="date-picker-input"
											showMonthDropdown
											showYearDropdown
											dropdownMode="select"
											adjustDateOnChange
										/>
									</td>

									<td>
										<DatePicker
											selected={
												a.planned_finish
													? new Date(a.planned_finish)
													: null
											}
											onChange={(date) =>
												handleDateChange(
													i,
													"planned_finish",
													date
												)
											}
											dateFormat="dd-MMM-yy"
											placeholderText="Select Date"
											className="date-picker-input"
											showMonthDropdown
											showYearDropdown
											dropdownMode="select"
											adjustDateOnChange
										/>
									</td>

									<td>
										<DatePicker
											selected={
												a.start
													? new Date(a.start)
													: null
											}
											onChange={(date) =>
												handleDateChange(
													i,
													"start",
													date
												)
											}
											dateFormat="dd-MMM-yy"
											placeholderText="Select Date"
											className="date-picker-input"
											showMonthDropdown
											showYearDropdown
											dropdownMode="select"
											adjustDateOnChange
										/>
									</td>

									<td>
										<DatePicker
											selected={
												a.finish
													? new Date(a.finish)
													: null
											}
											onChange={(date) =>
												handleDateChange(
													i,
													"finish",
													date
												)
											}
											dateFormat="dd-MMM-yy"
											placeholderText="Select Date"
											className="date-picker-input"
											showMonthDropdown
											showYearDropdown
											dropdownMode="select"
											adjustDateOnChange
										/>
									</td>

									{/* Scope */}
									<td>
										<input
											type="number"
											value={a.scope || ""}
											onChange={(e) => handleScopeChange(i, e.target.value)}
										/>
									</td>

									<td>{a.validation_pending}</td>
									<td>{a.completed}</td>

									{/* Actual */}
									<td>
										<input
											type="number"
											step="0.001"
											min="0"
											value={a.actual || ""}
											onChange={(e) => handleActualChange(i, e.target.value)}
										/>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}



			{showModal && (
				<div
					className="modal-overlay"
					style={{
						position: "fixed",
						inset: 0,
						background: "rgba(0,0,0,0.5)",
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						zIndex: 9999,
					}}
				>
					<div
						className="modal-content"
						style={{
							background: "#fff",
							borderRadius: "10px",
							width: "420px",
							maxWidth: "90%",
							padding: "1.5rem",
							boxShadow: "0 5px 15px rgba(0,0,0,0.3)",
						}}
					>
						<h3 className="text-center mb-2">Upload New Activities</h3>

						<form onSubmit={handleUploadSubmit} encType="multipart/form-data">
							<div className="form-group mb-3 center-align">
								<label className="form-label fw-bold mb-2">Attachment</label>
								<input
									type="file"
									id="designFile"
									name="designFile"
									//	  									accept=".xls, .xlsx"
									onChange={handleFileChange}
									required
									className="form-control"
								/>
								{selectedFile && (
									<p style={{ marginTop: "10px", color: "#475569" }}>
										Selected: {selectedFile.name}
									</p>
								)}
							</div>

							<div
								className="modal-actions"
								style={{
									display: "flex",
									justifyContent: "space-evenly",
									marginTop: "1rem",
								}}
							>
								<button
									type="submit"
									className="btn btn-primary"
									style={{ width: "48%" }}
									disabled={loading}
								>
									{loading ? "Uploading..." : "Upload"}
								</button>

								<button
									type="button"
									className="btn btn-white"
									style={{ width: "48%" }}
									onClick={closeModal}
								>
									Cancel
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

		</div>
	);
}
