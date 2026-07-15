import React, { useEffect, useState } from "react";
import styles from "./faq.module.css";
import { MdEditNote } from "react-icons/md";
import { API_BASE_URL } from "../../config";


export default function FAQ() {
  const [faqs, setFaqs] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(5);

  const [form, setForm] = useState({
    faq_id: null,
    question: "",
    answer: "",
  });

  const [isEdit, setIsEdit] = useState(false);

  /* ---------------- LOAD FAQ ---------------- */
  
  useEffect(() => {
    setPage(1);
  }, [search]);
  
  
  useEffect(() => {
    loadFaqs();
  }, []);

  const loadFaqs = () => {
    console.log("Loading FAQ List");

	fetch(`${API_BASE_URL}/faq/list`, {
	  credentials: "include"
	})
	  .then(res => {
	    console.log("Status:", res.status);
	    return res.json();
	  })
	  .then(data => {
	    console.log("FAQ Data:", data);
	    setFaqs(Array.isArray(data) ? data : []);
	  })
	  .catch(err => {
	    console.error("FAQ API Error:", err);
	  });
  };

  /* ---------------- FILTER ---------------- */
  const filteredData = faqs.filter((f) => {
    const text = search.toLowerCase();

    return (
      (f.question || "").toLowerCase().includes(text) ||
      (f.answer || "").toLowerCase().includes(text)
    );
  });
  

  const totalRecords = filteredData.length;
  const totalPages = Math.ceil(filteredData.length / perPage);

  const paginatedData = filteredData.slice(
    (page - 1) * perPage,
    page * perPage
  );

  /* ---------------- FORM CHANGE ---------------- */
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  /* ---------------- CLEAR ---------------- */
  const handleClear = () => {
    setForm({
      faq_id: null,
      question: "",
      answer: "",
    });

    setIsEdit(false);
  };

  /* ---------------- ADD FAQ ---------------- */
  const handleAdd = () => {
    fetch(`${API_BASE_URL}/faq/add`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include", // important if using session
      body: JSON.stringify({
        question: form.question,
        answer: form.answer,
      }),
    })
      .then(async (res) => {
        const data = await res.text();

        console.log("Status:", res.status);
        console.log("Response:", data);

        if (!res.ok) {
          throw new Error(data);
        }

        alert("FAQ Added Successfully");
        handleClear();
        loadFaqs();
      })
      .catch((err) => {
        console.error("Error adding FAQ:", err);
        alert(err.message);
      });
  };

  /* ---------------- EDIT FAQ ---------------- */
  const handleEdit = (row) => {
    setForm({
      faqId: row.faqId,
      question: row.question,
      answer: row.answer,
    });

    setIsEdit(true);
  };

  /* ---------------- UPDATE FAQ ---------------- */
  const handleUpdate = () => {
    console.log("Updating FAQ:", form);

	fetch(`${API_BASE_URL}/faq/update`, {
	  method: "PUT",
	  credentials: "include",
	  headers: {
	    "Content-Type": "application/json",
	  },
	  body: JSON.stringify(form),
	})
      .then(async (res) => {
        const data = await res.text();
        console.log("Update Status:", res.status);
        console.log("Update Response:", data);

        if (!res.ok) {
          throw new Error(data);
        }

        alert("FAQ Updated Successfully");
        handleClear();
        loadFaqs();
      })
      .catch((err) => {
        console.error("Error updating FAQ:", err);
        alert(err.message);
      });
  };

  /* ---------------- DELETE FAQ ---------------- */
  const handleDelete = (id) => {
    if (!window.confirm("Are you sure you want to delete this FAQ?")) {
      return;
    }

    fetch(`${API_BASE_URL}/faq/delete/${id}`, {
      method: "DELETE",
	  credentials: "include", 
    })
      .then(async (res) => {
        const data = await res.text();

        console.log("Delete Status:", res.status);
        console.log("Delete Response:", data);

        if (!res.ok) {
          throw new Error(data);
        }

        alert("FAQ Deleted Successfully");
        loadFaqs();
      })
      .catch((err) => {
        console.error("Error deleting FAQ:", err);
        alert(err.message);
      });
  };

  return (
    <div className={styles.container}>
	<div className="pageHeading">
        <h2>FAQ Management</h2>
      </div>

      <div className="innerPage">
        {/* FORM */}
        <div className={styles.formBox}>
		
		<input
		  type="hidden"
		  name="faqId"
		  value={form.faqId || ""}
		  onChange={handleChange}
		/>
				
          <input
            type="text"
            name="question"
            placeholder="Enter Question"
            value={form.question}
            onChange={handleChange}
          />

          <textarea
            name="answer"
            placeholder="Enter Answer"
            value={form.answer}
            onChange={handleChange}
          />

          <div className={styles.btnRow}>
            <button
              className="btn btn-primary"
              onClick={isEdit ? handleUpdate : handleAdd}
            >
              {isEdit ? "Update FAQ" : "Add FAQ"}
            </button>

            <button
              className="btn btn-secondary"
              onClick={handleClear}
            >
              Clear
            </button>
          </div>
        </div>

        {/* SEARCH */}
        <div className={styles.tableTopRow}>
          <input
            type="text"
            placeholder="Search FAQ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={styles.searchInput}
          />
        </div>

        {/* TABLE */}
        <div className="dataTable">
		<div className={styles.tableTopRow}>

		  <div className={styles.showEntries}>
		    Show
		    <select
		      value={perPage}
		      onChange={(e) => {
		        setPerPage(Number(e.target.value));
		        setPage(1);
		      }}
		    >
		      <option value={5}>5</option>
		      <option value={10}>10</option>
		      <option value={15}>15</option>
		      <option value={20}>20</option>
		    </select>
		    entries
		  </div>

		</div>	
          <table className={styles.table}>
		  <thead>
		    <tr>
		      <th>Question</th>
		      <th>Answer</th>
		      <th>Action</th>
		    </tr>
		  </thead>

		  <tbody>
		    {filteredData.length === 0 ? (
		      <tr>
		        <td colSpan="3" align="center">
		          No FAQ Found
		        </td>
		      </tr>
		    ) : (
		      paginatedData.map((row) => (
		        <tr key={row.faqId}>
		          <td>{row.question}</td>
		          <td>{row.answer}</td>

		          <td>
		            <div className={styles.actionBtns}>
		              <button
		                className="btn btn-transparent"
		                title="Edit FAQ"
		                onClick={() => handleEdit(row)}
		              >
		                <MdEditNote size={22} />
		              </button>

		              <button
		                className="btn btn-danger"
		                title="Delete FAQ"
		                onClick={() => handleDelete(row.faqId)}
		              >
		                Delete
		              </button>
		            </div>
		          </td>
		        </tr>
		      ))
		    )}
		  </tbody>
          </table>
		  <div className={styles.pagination}>
		    <button
		      onClick={() => setPage(page - 1)}
		      disabled={page === 1}
		      className={styles.pageBtn}
		    >
		      Prev
		    </button>

		    <span className={styles.pageInfo}>
		      Page {page} of {totalPages || 1}
		    </span>

		    <button
		      onClick={() => setPage(page + 1)}
		      disabled={page === totalPages || totalPages === 0}
		      className={styles.pageBtn}
		    >
		      Next
		    </button>
		  </div>
        </div>
      </div>
    </div>
  );
}