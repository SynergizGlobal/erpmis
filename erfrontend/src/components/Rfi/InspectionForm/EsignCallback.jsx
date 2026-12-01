import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

const EsignCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
		const API_BASE_URL = process.env.REACT_APP_API_BACKEND_URL;

    const txnId = searchParams.get("txnId");
    const eSignStatus = searchParams.get("status"); // eSign returns status: SUCCESS/FAIL
    if (!txnId) return navigate("/inspection");

    const pendingPayload = localStorage.getItem(`pendingInspectionForm_${txnId}`);
    if (!pendingPayload) return navigate("/inspection");

    const submitInspection = async () => {
      try {
        const inspectionData = JSON.parse(pendingPayload);

        if (eSignStatus === "SUCCESS") {
          // Call finalSubmit only if eSign succeeded
          const formData = new FormData();
          formData.append("data", JSON.stringify(inspectionData));

          const res = await fetch(`${API_BASE_URL}rfi/finalSubmit`, {
            method: "POST",
            body: formData,
            credentials: "include",
          });

          if (!res.ok) throw new Error(await res.text());
          alert("Inspection submitted successfully after eSign!");
          localStorage.removeItem(`pendingInspectionForm_${txnId}`);
          navigate("/inspection");
        } else {
          alert("eSign failed! Inspection not submitted. Please try again.");
        }
      } catch (err) {
        console.error(err);
        alert("Error submitting inspection after eSign: " + err.message);
      }
    };

    submitInspection();
  }, []);

  return (
    <div style={{ textAlign: "center", marginTop: "100px" }}>
      <h2>Processing eSign...</h2>
      <p>Please wait, you will be redirected shortly.</p>
    </div>
  );
};

export default EsignCallback;
