import React, { useEffect, useState } from "react";
import api from "../../../../api/axiosInstance";
import DmsTable from "../DmsTable/DmsTable";

export default function Drafts({ onBack, onEdit }) {
  const [tableData, setTableData] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const fetchDrafts = async (page = 1, size = 10) => {
    try {
      setLoading(true);

      const res = await api.post("/api/correspondence/drafts", {
        draw: page,
        start: (page - 1) * size,
        length: size
      });

      console.log("Drafts API Response:", res.data);

      const rows = res.data?.data || [];
    
      const mapped = rows.map((r) => ({
        correspondenceId: r.correspondenceId,
        Category: r.category || "",
        "Letter Number": r.letterNumber || "",
        From: r.from || "",
        To: r.to || "",
        Subject: r.subject || "",
        "Required Response": r.requiredResponse || "",
        "Project Name": r.projectName || "",
        "Contract Name": r.contractName || "",
        Status: r.currentStatus || "",
        Department: r.department || "",
        Attachment: r.attachment || "",
        Type: r.type || ""
      }));

      setTableData(mapped);
    } catch (err) {
      console.error("Draft fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
      fetchDrafts();
    }, []);


  return (
    <div>
      <DmsTable
        loading={loading}
        columns={[
          "Category",
          "Letter Number",
          "From",
          "To",
          "Subject",
          "Required Response",
          "Project Name",
          "Contract Name",
          "Status",
          "Department",
          "Attachment",
          "Type"
        ]}
        mockData={tableData}
        onRowClick={(row) => {
          if (onEdit && row.correspondenceId) {
            onEdit(row.correspondenceId);
          }
        }}
      
      />
    </div>
  );
}