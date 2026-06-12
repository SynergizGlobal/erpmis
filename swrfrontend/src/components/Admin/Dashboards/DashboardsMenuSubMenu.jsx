import React, { useState, useEffect, useRef} from "react";
import Select from "react-select";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../../../api/axiosInstance";
import styles from "./Dashboards.module.css";
import { API_BASE_URL } from "../../../config";

export default function DashboardsMenuSubMenu() {
  const navigate = useNavigate();
  const location = useLocation();

  const [menuList, setMenuList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("");

  const [parentOptions, setParentOptions] = useState([]);
  
  const [roleOptions, setRoleOptions] = useState([]);
  const [typeOptions, setTypeOptions] = useState([]);
  const [userOptions, setUserOptions] = useState([]);

  // ✅ Pagination
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const [form, setForm] = useState({
    dashboard_name: "",
    level_type: "Project",
    url: "",
    priority: "",
    status: 1,
    is_parent: 1,
    parent_menu_id: null,
	userRole: [],
	 userType: [],
	 user: []
  });
  
  const formRef = useRef(null);
  
  // ✅ NEW — Fetch role, type, user options (reuse same API as FormsForm)
  useEffect(() => {
    const loadUserDropdowns = async () => {
      try {
        const res = await api.post(
          `${API_BASE_URL}/form-access/ajax/form/add-form-access`,
          {}
        );
        const d = res.data;

        setRoleOptions(d.user_roles.map(r => ({
          label: r.access_value_id,
          value: r.access_value_id
        })));

        setTypeOptions(d.user_types.map(t => ({
          label: t.access_value_id,
          value: t.access_value_id
        })));

        setUserOptions(d.users.map(u => ({
          label: `${u.access_value_id} - ${u.access_value_name}`,
          value: u.access_value_id
        })));
      } catch (err) {
        console.error("User dropdown load error", err);
      }
    };

    loadUserDropdowns();
  }, []);

  // ✅ Fetch list
  const fetchMenus = async () => {
    try {
      setLoading(true);
      const res = await api.get(`${API_BASE_URL}/api/dashboard/list`);
      setMenuList(res.data);
    } catch (err) {
      console.error("List fetch error", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenus();
  }, []);

  // ✅ Fetch parent menus
  useEffect(() => {
    api.get(`${API_BASE_URL}/api/dashboard/parent-menus?level_type=${form.level_type}`)
      .then(res => {
        setParentOptions(
          res.data.map(m => ({
            value: Number(m.menu_id),
            label: m.menu_name
          }))
        );
      })
      .catch(err => console.error(err));
  }, [form.level_type]);

  // ✅ Edit
  const handleEdit = async (row) => {
	formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

      setEditingId(row.dashboard_id);

      // ✅ Set basic fields from list (already working)
      setForm({
          dashboard_name: row.sub_menu_name || row.menu_name || "",
          level_type:     row.level_type || "Project",
          url:            row.url || "",
          priority:       row.priority || "",
          status:         row.status === "1" ? 1 : 0,
          is_parent:      row.is_parent === "PARENT" ? 1 : 0,
          parent_menu_id: row.parent_menu_id || null,
          userRole: [],
          userType: [],
          user: []
      });

      // ✅ Separately fetch ONLY access data
      try {
          const res = await api.get(
              `${API_BASE_URL}/api/dashboard/menuAccess/${row.dashboard_id}`
          );
          const access = res.data;

          setForm(prev => ({
              ...prev,
              userRole: access.user_role_access
                  ? access.user_role_access.split(",")
                      .filter(v => v && v.trim())
                      .map(v => ({ label: v.trim(), value: v.trim() }))
                  : [],
              userType: access.user_type_access
                  ? access.user_type_access.split(",")
                      .filter(v => v && v.trim())
                      .map(v => ({ label: v.trim(), value: v.trim() }))
                  : [],
              user: access.user_access
                  ? access.user_access.split(",")
                      .filter(v => v && v.trim())
                      .map(id => {
                          const u = userOptions.find(x => x.value === id.trim());
                          return u || { label: id.trim(), value: id.trim() };
                      })
                  : []
          }));
      } catch (err) {
          console.error("Access fetch error", err);
      }
  };

  // ✅ Reset
  const handleAddNew = () => {
    setEditingId(null);
    setForm({
      dashboard_name: "",
      level_type: "Project",
      url: "",
      priority: "",
      status: 1,
      is_parent: 1,
      parent_menu_id: null,
	  userRole: [],   // ✅ NEW
	  userType: [],   // ✅ NEW
	  user: []
    });
  };

  // Input
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  // Select
  const handleSelectChange = (name, option) => {
    setForm(prev => {
      const updated = { ...prev, [name]: Number(option?.value) }; // numeric
      
      return updated;
    });
  };
  
  // ✅ NEW — multi-select handler for userRole/userType/user
  const handleMultiChange = (name, selected) => {
    setForm(prev => ({ ...prev, [name]: selected || [] }));
  };

  // Submit
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.dashboard_name.trim()) {
      alert("Dashboard name required");
      return;
    }

    if (form.is_parent === 0 && !form.parent_menu_id) {
      alert("Select parent menu");
      return;
    }

    const payload = {
      menu_name: form.dashboard_name,
      level_type: form.level_type,
      url: form.url,
      priority: form.priority,
      status: form.status,
      is_parent: form.is_parent,
      parent_menu_id: form.is_parent === 0 ? form.parent_menu_id : null,
	  // ✅ NEW — join multi-select values as comma-separated
	        user_role_access: form.userRole.map(r => r.value).join(","),
	        user_type_access: form.userType.map(t => t.value).join(","),
	        user_access:      form.user.map(u => u.value).join(",")
    };

    try {
      if (editingId) {
        await api.put(`${API_BASE_URL}/api/dashboard/updateMenu/${editingId}`, payload);
      } else {
        await api.post(`${API_BASE_URL}/api/dashboard/menuCreate`, payload);
      }
	  
	  const alertObj = { type: "success", message: "Saved Successfully", visible: true };
	  console.log("Alert Object:", alertObj);

      alert("Saved Successfully");

      fetchMenus();
      handleAddNew();

    } catch (err) {
      alert(err?.response?.data?.message || "Error saving");
    }
  };
  
  const filteredRows = menuList.filter((row) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      (row.menu_name || "")
        .toLowerCase()
        .includes(searchText) ||
      (row.parent_name || "")
        .toLowerCase()
        .includes(searchText);

    const matchesLevel =
      !levelFilter || row.level_type === levelFilter;

    return matchesSearch && matchesLevel;
  });

  const totalRecords = filteredRows.length;


  const totalPages = Math.ceil(totalRecords / perPage);


  const paginatedRows = filteredRows.slice(
    (page - 1) * perPage,
    page * perPage
  );
  

  return (
    <div className={styles.container}>

      {/* 🔥 FORM FIRST */}
      <div className={styles.formContainer} ref={formRef}>
        <h2 className={styles.formTitle}>
          {editingId ? "Edit Dashboard" : "Add Dashboard"}
        </h2>

        <form onSubmit={handleSubmit} className={styles.formGrid}>

          <div className={styles.formGroup}>
            <label>Dashboard Name</label>
            <input
              type="text"
              name="dashboard_name"
              value={form.dashboard_name}
              onChange={handleChange}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label>Menu Type</label>
            <Select
              options={[
                { value: 1, label: "Parent" },
                { value: 0, label: "Sub" }
              ]}
              value={{
                value: form.is_parent,
                label: form.is_parent ? "Parent" : "Sub"
              }}
              onChange={(opt) => handleSelectChange("is_parent", opt)}
            />
          </div>

          {form.is_parent === 0 && (
            <div className={styles.formGroup}>
              <label>Parent Menu</label>
              <Select
                options={parentOptions}
                value={parentOptions.find(p => p.value === form.parent_menu_id)}
                onChange={(opt) => handleSelectChange("parent_menu_id", opt)}
              />
            </div>
          )}

          <div className={styles.formGroup}>
            <label>Level Type</label>
            <Select
              options={[
                { value: "Project", label: "Project" },
                { value: "Contract", label: "Contract" }
              ]}
              value={{ value: form.level_type, label: form.level_type }}
              onChange={(opt) => {
                handleSelectChange("level_type", opt);
                setForm(prev => ({ ...prev, parent_menu_id: null }));
              }}
            />
          </div>

          <div className={`${styles.formGroup} ${styles.fullWidth}`}>
            <label>URL</label>
            <input
              type="text"
              name="url"
              value={form.url}
              onChange={handleChange}
            />
          </div>

          <div className={styles.formGroup}>
            <label>Priority</label>
            <input
              type="number"
              name="priority"
              value={form.priority}
              onChange={handleChange}
            />
          </div>

          <div className={styles.formGroup}>
            <label>Status</label>
            <Select
              options={[
                { value: 1, label: "Active" },
                { value: 0, label: "Inactive" }
              ]}
              value={{
                value: form.status,
                label: form.status ? "Active" : "Inactive"
              }}
              onChange={(opt) => handleSelectChange("status", opt)}
            />
          </div>
		  {/* ✅ NEW — User Details Section */}
		  {/* ✅ User Details Section */}
		  <div className={`${styles.formGroup} ${styles.fullWidth}`}>
		    <h6 className="d-flex justify-content-center mt-1 mb-2">
		      User Details
		    </h6>
		    <div className="dataTable">
		      <table className="user-table">
		        <thead>
		          <tr>
		            <th>User Role</th>
		            <th>User Type</th>
		            <th>User</th>
		          </tr>
		        </thead>
		        <tbody>
		          <tr>
		            <td>
		              <Select
		                isMulti
		                options={roleOptions}
		                value={form.userRole}
		                onChange={(selected) => handleMultiChange("userRole", selected)}
		                placeholder="Select Role..."
		              />
		            </td>
		            <td>
		              <Select
		                isMulti
		                options={typeOptions}
		                value={form.userType}
		                onChange={(selected) => handleMultiChange("userType", selected)}
		                placeholder="Select Type..."
		              />
		            </td>
		            <td>
		              <Select
		                isMulti
		                options={userOptions}
		                value={form.user}
		                onChange={(selected) => handleMultiChange("user", selected)}
		                placeholder="Select User..."
		              />
		            </td>
		          </tr>
		        </tbody>
		      </table>
		    </div>  {/* close dataTable */}
		  </div>  {/* close formGroup fullWidth */}
		  {/* ✅ END User Details */}

		  <div className={styles.formActions}>
		    <button className={styles.saveBtn}>
		      {editingId ? "Update" : "Save"} {/* ✅ Change text */}
		    </button>
		    <button type="button" onClick={handleAddNew} className={styles.cancelBtn}>
		      Clear
		    </button>
		  </div>
        </form>
      </div>

      {/* 🔥 LIST BELOW */}
      <div className={styles.tableWrapper}>

        {/* Top row */}
        <div className={styles.tableTopRow}>
          <div>
            Show
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value));
                setPage(1);
              }}
            >
              {[5, 10, 20, 50].map(s => (
                <option key={s}>{s}</option>
              ))}
            </select>
            entries
          </div>
        </div>
		<div className={styles.tableTopRow}>

		  {/* Empty left side (optional) */}
		  <div></div>

		  {/* ✅ Right side controls */}
		  <div className={styles.rightControls}>

		    {/* 🔍 Search */}
		    <div className={styles.searchWrapper}>
		      <input
		        type="text"
		        placeholder="Search dashboard..."
		        value={search}
		        onChange={(e) => setSearch(e.target.value)}
		        className={styles.searchInput}
		      />
		    </div>

		    {/* 🎯 Level Type Filter */}
		    <div className={styles.filterSelect}>
		      <Select
		        options={[
		          { value: "", label: "All Levels" },
		          { value: "Project", label: "Project" },
		          { value: "Contract", label: "Contract" }
		        ]}
		        value={
		          levelFilter
		            ? { value: levelFilter, label: levelFilter }
		            : { value: "", label: "All Levels" }
		        }
		        onChange={(opt) => setLevelFilter(opt?.value || "")}
		        placeholder="Filter by Level"
		      />
		    </div>

		  </div>
		</div>
        <table className={styles.projectTable}>
          <thead>
            <tr>
              <th>Name</th>
              <th>Level</th>
              <th>Type</th>
              <th>Parent</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

		  <tbody>
		    {paginatedRows.map((row, i) => (
		      <tr key={i}>
		        
		        {/* Name */}
		        <td>{row.sub_menu_name || row.menu_name}</td>

		        {/* Level */}
		        <td>{row.level_type}</td>

		        {/* Type */}
		        <td>{row.is_parent === "PARENT" ? "Parent" : "Sub"}</td>

		        {/* Parent */}
		        <td>
		          {row.is_parent === "SUBMENU" ? row.menu_name : "-"}
		        </td>

		        {/* Status */}
		        <td>{row.status === "1" ? "Active" : "Inactive"}</td>

		        {/* Action */}
				<td>
				  <button 
				    className={styles.saveBtn} 
				    onClick={() => handleEdit(row)}
				  >
				    Edit
				  </button>
				</td>

		      </tr>
		    ))}
		  </tbody>
        </table>

        {/* Pagination */}
        <div className={styles.paginationBar}>
          <span>
            {(page - 1) * perPage + 1} -{" "}
            {Math.min(page * perPage, totalRecords)} of {totalRecords}
          </span>

          <div className={styles.paginationBtns}>
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>
              {"<"}
            </button>

            <button className={styles.activePage}>{page}</button>

            <button
              disabled={page === totalPages}
              onClick={() => setPage(page + 1)}
            >
              {">"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}