package com.swr.swrbackend.service;

import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import okhttp3.*;

@Service
public class OpenAIService implements IOpenAIService {

    @Value("${openai.api.key}")
    private String apiKey;

    private final String API_URL = "https://api.openai.com/v1/responses";

    @Override
    public String generateSQL(String userInput) throws Exception {

        String prompt = """
        Convert the following user request into a SQL Server query.

        ================= DATABASE VIEWS =================

        1. activities_view
        Columns:
        activity_id, task_code, contract_id, project_id, project_name,
        structure_type, structure, component, component_id, activity_name,
        baseline_start, baseline_finish, expected_start, expected_finish,
        actual_start, actual_finish, unit, scope, completed, actual,
        weightage, float, component_details, last_updated_date, remarks

        2. vw_project_overview_logic_new
        Columns:
        project_id, project, contract_id, contract,
        contract_status, contractor,
        structureType, subStructure,
        fromKm, toKm, progress, status

        3. CalculatedActivityTargets
        Columns:
        contract_id, structure_type, Structure, Component,
        component_id, activity_id,
        expected_start, expected_finish,
        Scope_calc, Weightage,
        FN_Start_Calc, FN_End_Calc,
        Last_fn_start_calc, Last_fn_end_calc,
        Next_fn_start_calc, Next_fn_end_calc,
        Structure_Percentage

        4. contract_details
        Columns:
        project_id, project_name, contract_id,
        contract_name, contract_short_name,
        department, contractor_name,
        estimated_cost, awarded_cost,
        cumulative_expenditure,
        date_of_start, target_doc,
        actual_completion_date,
        contract_status, status, LastUpdate
        
		 5. vw_land_details
		Columns:
		la_id, project_id, status,
		district, taluka, village,
		area_required, chainage_from, chainage_to,
		submission_of_proposal, physical_verification,
		first_stage_clearance, valuation, payment, payment_date, possession
		
		6. vw_issue_details
		Columns:
		i_issue_id, i_contract_id_fk, i_title, i_date, i_location,
		i_reported_by, i_responsible_person,
		i_priority_fk, i_category_fk, i_status_fk,
		i_assigned_date, i_resolved_date, i_remarks, i_description
		
		7. vw_utility_details
		Columns:
		us_id, us_project_id_fk, us_location_name,
		us_utility_description, us_utility_type_fk,
		us_owner_name, us_execution_agency_fk,
		us_start_date, us_completed, us_shifting_status_fk,
		us_shifting_completion_date, us_remarks
		
		8. vw_design_details
		Columns:
		d_design_id, d_project_id_fk, d_contract_id_fk,
		d_structure_type_fk, d_structure_id_fk,
		d_drawing_type_fk, d_drawing_title,
		d_gfc_released, d_required_date, d_status       

 ================= RULES =================

- Only SELECT queries
- Always use TOP 100
- Do NOT use SELECT *

- Choose correct view based on request:
    • activities → activities_view
    • progress/dashboard → vw_project_overview_logic_new
    • planning/targets → CalculatedActivityTargets
    • contract/finance → contract_details
    • land / land acquisition → vw_land_details
    • issues / problems → vw_issue_details
    • utility / shifting → vw_utility_details
    • design / drawings → vw_design_details

- For activity reports:
    include project_name, activity_name, completed, scope
    calculate progress as (completed * 100.0 / scope)

- Add status column for activities:
    CASE
        WHEN completed >= scope THEN 'Completed'
        WHEN completed > 0 THEN 'In Progress'
        ELSE 'Not Started'
    END

---------------- PROJECT FILTER ----------------

- If user mentions project like P01/P02:
    apply correct column based on view:

    activities_view → project_id  
    vw_project_overview_logic_new → project_id  
    contract_details → project_id  
    vw_land_details → project_id  
    vw_issue_details → i_contract_id_fk  
    vw_utility_details → us_project_id_fk  
    vw_design_details → d_project_id_fk  

---------------- DATE FILTER ----------------

- If user asks "last 7 days":
    use correct column:

    activities_view → last_updated_date  
    vw_issue_details → i_date  
    vw_utility_details → us_created_date  
    vw_design_details → d_created_date  

    Example:
    column >= DATEADD(DAY, -7, GETDATE())

- If user asks "today":
    use:
    CAST(column AS DATE) = CAST(GETDATE() AS DATE)

---------------- SPECIAL FILTERS ----------------

- If user asks "delayed" (activities only):
    expected_finish < GETDATE() AND completed < scope

---------------- COLUMN SELECTION ----------------

- For land reports:
    include project_id, district, village, area_required, status

- For issue reports:
    include i_title, i_date, i_status_fk, i_priority_fk

- For utility reports:
    include us_location_name, us_utility_description, us_shifting_status_fk

- For design reports:
    include d_drawing_title, d_structure_type_fk, d_gfc_released

---------------- SAFETY ----------------

- Never use columns not listed
- Always match exact column names
- Always return valid SQL Server syntax
- No explanation, only SQL    

        ================= USER REQUEST =================
        %s
        """.formatted(userInput);

        OkHttpClient client = new OkHttpClient();

        JSONObject json = new JSONObject();
        json.put("model", "gpt-4o-mini");
        json.put("input", prompt);

        RequestBody body = RequestBody.create(
            json.toString(),
            MediaType.parse("application/json")
        );

        Request request = new Request.Builder()
                .url(API_URL)
                .addHeader("Authorization", "Bearer " + apiKey)
                .addHeader("Content-Type", "application/json")
                .post(body)
                .build();

        Response response = client.newCall(request).execute();
        String responseBody = response.body().string();

        System.out.println("STATUS: " + response.code());
        System.out.println("OPENAI RESPONSE: " + responseBody);

        return extractSQL(responseBody);
    }

    private String extractSQL(String response) {

        JSONObject json = new JSONObject(response);

        String text = json
            .getJSONArray("output")
            .getJSONObject(0)
            .getJSONArray("content")
            .getJSONObject(0)
            .getString("text");

        // ✅ Remove markdown if present
        text = text.replace("```sql", "")
                   .replace("```", "")
                   .trim();

        // ✅ Find SELECT keyword
        int start = text.toLowerCase().indexOf("select");

        if (start == -1) {
            throw new RuntimeException("SQL not found in AI response: " + text);
        }

        // ✅ Extract only SQL part
        String sql = text.substring(start).trim();

        return sql;
    }
}