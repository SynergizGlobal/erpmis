import React, { useEffect, useState, useContext } from "react";
import { RefreshContext } from "../../../context/RefreshContext";
import Select from "react-select";
import { Outlet, useLocation } from 'react-router-dom';
import styles from './LandAcquisitionReport.module.css'
import api from "../../../api/axiosInstance";
import { API_BASE_URL } from "../../../config";

export default function LandAcquisitionReport() {
    const { refresh } = useContext(RefreshContext);
    const location = useLocation();

    const [projectOptions, setProjectOptions] = useState([]);
    const [typeOfLandOptions, setTypeOfLandOptions] = useState([]);
    const [subCategoryOptions, setSubCategoryOptions] = useState([]);

    const [filters, setFilters] = useState({
        project: "",
        typeOfLand: "",
        subCategory: "",
    });

    /* -------------------- INITIAL LOAD -------------------- */
    useEffect(() => {
        loadAllDropdowns("", "", "");
    }, []);

    /* -------------------- CORE: load all 3 dropdowns with current filters -------------------- */
    const loadAllDropdowns = async (projectId, categoryFk, subCatFk) => {
        try {
            // Build query params — same pattern as JSP getLAReport()
            const projectParams = new URLSearchParams();
            if (categoryFk) projectParams.append('category_fk', categoryFk);
            if (subCatFk) projectParams.append('la_sub_category_fk', subCatFk);

            const typeParams = new URLSearchParams();
            if (projectId) typeParams.append('project_id_fk', projectId);
            if (subCatFk) typeParams.append('la_sub_category_fk', subCatFk);

            const subCatParams = new URLSearchParams();
            if (projectId) subCatParams.append('project_id_fk', projectId);
            if (categoryFk) subCatParams.append('category_fk', categoryFk);

            const [projectRes, typeRes, subCatRes] = await Promise.all([
                api.get(`${API_BASE_URL}/api/land-report/project-list?${projectParams.toString()}`, { withCredentials: true }),
                api.get(`${API_BASE_URL}/api/land-report/type-list?${typeParams.toString()}`, { withCredentials: true }),
                api.get(`${API_BASE_URL}/api/land-report/sub-category-list?${subCatParams.toString()}`, { withCredentials: true }),
            ]);

            setProjectOptions(projectRes.data.map(item => ({
                value: item.project_id,
                label: item.project_name
            })));

            setTypeOfLandOptions(typeRes.data.map(item => ({
                value: item.category_fk,
                label: item.category_fk
            })));

            setSubCategoryOptions(subCatRes.data.map(item => ({
                value: item.la_sub_category_fk,
                label: item.la_sub_category
            })));

        } catch (err) {
            console.error("Error loading dropdowns", err);
        }
    };

    /* -------------------- HANDLERS -------------------- */
    const handleProjectChange = (opt) => {
        const projectId = opt ? opt.value : '';
        setFilters({ project: projectId, typeOfLand: '', subCategory: '' });
        loadAllDropdowns(projectId, '', '');
    };

    const handleTypeOfLandChange = (opt) => {
        const categoryFk = opt ? opt.value : '';
        setFilters(prev => ({ ...prev, typeOfLand: categoryFk, subCategory: '' }));
        loadAllDropdowns(filters.project, categoryFk, '');
    };

    const handleSubCategoryChange = (opt) => {
        const subCatFk = opt ? opt.value : '';
        setFilters(prev => ({ ...prev, subCategory: subCatFk }));
    };

    const handleClearFilters = () => {
        setFilters({ project: "", typeOfLand: "", subCategory: "" });
        loadAllDropdowns("", "", "");
    };

    /* -------------------- GENERATE REPORT -------------------- */
    const handleGenerateReport = async () => {
        if (!filters.project) {
            alert("Please select project");
            return;
        }
        try {
            const payload = {};
            if (filters.project) payload.project_id_fk = filters.project;
            if (filters.typeOfLand) payload.category_fk = filters.typeOfLand;
            if (filters.subCategory) payload.la_sub_category_fk = filters.subCategory;

            const response = await api.post(
                `${API_BASE_URL}/api/land-report/generate`,
                payload,
                { responseType: "blob", withCredentials: true, validateStatus: () => true }
            );

            if (response.status === 400) {
                const text = await response.data.text();
                alert(text || "No Data Found");
                return;
            }

            if (response.status === 200) {
                const blob = new Blob([response.data], {
                    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                });
                const url = window.URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.setAttribute("download", `Land_Acquisition_Report_${new Date().toISOString()}.xlsx`);
                document.body.appendChild(link);
                link.click();
                link.remove();
                window.URL.revokeObjectURL(url);
            } else {
                alert("Unexpected error while generating report");
            }
        } catch (error) {
            console.error("Generate error:", error);
            alert("Failed to generate report");
        }
    };

    /* -------------------- RENDER -------------------- */
    return (
        <div className={styles.container}>
            <div className="pageHeading">
                <h2>Land Acquisition Report</h2>
                <div className="rightBtns">&nbsp;</div>
            </div>

            <div className="innerPage">
                <div className={styles.filterRow}>
                    <div className={styles.inputField}>
                        <label className={styles.label}>Project</label>
                        <Select
                            options={projectOptions}
                            value={projectOptions.find((o) => o.value === filters.project) || null}
                            onChange={handleProjectChange}
                            placeholder="Select Project"
                            className={styles.filterOptions}
                            isClearable
                        />
                    </div>

                    <div className={styles.inputField}>
                        <label className={styles.label}>Type Of Land</label>
                        <Select
                            options={typeOfLandOptions}
                            value={typeOfLandOptions.find((o) => o.value === filters.typeOfLand) || null}
                            onChange={handleTypeOfLandChange}
                            placeholder="Select Type Of Land"
                            className={styles.filterOptions}
                            isClearable
                        />
                    </div>

                    <div className={styles.inputField}>
                        <label className={styles.label}>Sub Category</label>
                        <Select
                            options={subCategoryOptions}
                            value={subCategoryOptions.find((o) => o.value === filters.subCategory) || null}
                            onChange={handleSubCategoryChange}
                            placeholder="Select Sub Category"
                            className={styles.filterOptions}
                            isClearable
                        />
                    </div>
                </div>

                <div className={styles.buttonRow}>
                    <button className="btn btn-2 btn-primary" onClick={handleClearFilters}>
                        Clear Filter
                    </button>
                    <button className="btn btn-2 btn-primary" onClick={handleGenerateReport}>
                        Generate Report
                    </button>
                </div>
            </div>
            <Outlet />
        </div>
    );
}