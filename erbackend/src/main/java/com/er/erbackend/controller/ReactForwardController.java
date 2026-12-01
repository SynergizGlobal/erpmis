package com.er.erbackend.controller;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestMapping;


@Controller
public class ReactForwardController {

    @RequestMapping(value = {

        /* ===================== Common & Dashboards ===================== */
        "/",
        "/login",
        "/home",
        "/admin",
        "/faq",
        "/tutorialvideos",
        "/chatbox",
        "/support/chat",
        "/dashboardlevel1",
        "/dashboardlevel2",
        "/work-overview-dashboard",
        "/project-overview-dashboard",
        "/execution-overview",
        "/execution-overview/**",
        "/execution-strip-chart-dashboard",
        "/execution-overview-dashboard-contractlevel",
        "/execution-overview-dashboard",
        "/contract-overview-dashboard",
        "/progress-table-dashboard",
        "/progress-table",
        "/timeline-schedule-dashboard",
        "/issues-overview-dashboard",
        "/monthwise-progress-dashboard",
        "/monthwise-plan-dashboard",
        "/daily-progress-dashboard",
        "/gis-map-dashboard",
        "/site-photos-dashboard",
        "/Works",
        "/execution-strip-chart",
        "/execution-strip-chart/**",
        "/daily-progress-by-project-level",
        "/daily-progress-by-project-level/**",
        "/site-photos-by-project-level",
        "/site-photos-by-project-level/**",        
        "/land-acquisition",
        "/land-acquisition/**",
        "/land-strip-chart",
        "/land-strip-chart/**",
        "/land-details",
        "/land-details/**",
        "/utility-shifting",
        "/utility-shifting/**",
        "/utility-strip-chart",
        "/utility-strip-chart/**",
        "/utility-shifting-details",
        "/utility-shifting-details/**",
        "/utility-shifting-map",
        "/utility-shifting-map/**",
        "/contracts-overview",
        "/contracts-overview/**",
        "/design",
        "/design/**",
        "/in-progress",
        "/in-progress/**",
        "/completed",
        "/completed/**",
        "/issues",
        "/issues/**",
        "/issue-pending",
        "/issue-pending/**",
        "/timeline-schedule",
        "/timeline-schedule/**",
        "/progress-table",
        "/progress-table/**",
        "/yesOrNoStatus",
        "/formation",

        /* ===================== Reference Forms : Contract ===================== */
        "/bank-guarantee-type",
        "/contractFileType",
        "/contractorSpecialization",
        "/contractType",

        /* ===================== Reference Forms : Design ===================== */
        "/asBuiltStatus",
        "/as-built-status",
        "/drawingType",
        "/approvalAuthority",
        "/stage",
        "/submittedBy",
        "/designFileType",
        "/purposeOfSubmission",
        "/designExecutives",
        "/approvalMatrix",
        "/organizationDepartment",

        /* ===================== Reference Forms : Execution & Monitoring ===================== */
        "/structureType",

        /* ===================== Reference Forms : Issues ===================== */
        "/issueCategory",
        "/issueCategoryTitle",
        "/issueContractCategory",
        "/issueFileType",
        "/issuePriority",
        "/issueOtherOrganisation",
        "/issueStatus",
        

        /* ===================== Reference Forms : Land Acquisition ===================== */
        "/LaCategory",
        "/laLandType",
        "/laCategory",
        "/laSubCategory",
        "/laStatus",
        "/laFileType",
        "/laLandStatus",
        "/laExecutives",

        /* ===================== Reference Forms : Others ===================== */
        "/dashboard-type",
        "/user-type",
        "/general-status",
        "/execution-status",
        "/execution-status/**",
        
        "/executionStatus",
        "/executionStatus/**",

        "/add-execution-status",
        "/add-execution-status/**",

        "/update-execution-status",
        "/update-execution-status/**",

        /* ===================== Reference Forms : Utility Shifting ===================== */
        "/utility-category",
        "/utility-execution-agency",
        "/utility-requirement-stage",
        "/utility-status",
        "/utility-types",
        "/utility-shifting-filetyp",
        "/utility-shifting-executives",



        /* ===================== Reference Forms : Quality Inspections ===================== */
        "/inspectionitems",
        "/testCategory",
        "/testSubCategory",
        "/inspectionType",
        "/testParameters",
         "/materialMaster",
         "/documentsMaster",
         "/qualityTestMaster",

        /* ===================== Reference Forms : Safety ===================== */
        "/safetycategory",
        "/safetyimpact",
        "/safetyrootcause",
        "/safetystatus",

        /* ===================== Update Forms ===================== */
        "/updateforms",
        "/updateforms/qualitytestregister",
        "/updateforms/qualitytestsummaryreport",
        "/updateforms/ncr-observations",
        "/updateforms/project",
        "/updateforms/project/projectform",

        "/updateforms/structure",
        "/updateforms/structure/addstructureform",
        "/updateforms/structure-form",

        "/updateforms/contract",
        "/updateforms/contract/add-contract-form",

        "/updateforms/contractor",
        "/updateforms/contractor/add-contractor-form",

        "/updateforms/p6-new-data",
        "/updateforms/new-activities-update",

        "/updateforms/design",
        "/updateforms/design/add-design-form",
        "/erpmis/design/export-design",

        "/updateforms/issues",
        "/updateforms/issues/issuesform",

        "/updateforms/dms/correspondence",
        "/updateforms/dms/dms-documents",
        "/updateforms/dms/folders",
        "/updateforms/dms/filterform",
        "/UpdateForms/QualityInspections",
        "/UpdateForms/QualityInspections/qualityinspectionsform",
        "/updateforms/safety",
        "/updateforms/qualitytestsummaryreport",
        "/updateforms/safety/safetyform",




        "/admin/reference-forms",
        "/admin/dashboards-menu-submenu",
        "/admin/custom-report",
        "/admin/left-menu",
        "/admin/users",
        "/admin/users/userform",
        "/admin/access-forms",
        "/admin/access-reports",
        "/admin/web-links",
        "/admin/template-upload",
        "/admin/delete-activities",

        "/updateforms/land-acquisition",
        "/updateforms/land-acquisition/landacquisitionform",

        "/updateforms/landacquisitionprocess",
        "/updateforms/landacquisitionprocess/landacquisitionprocessform",

        "/updateforms/utilityshifting",
        "/updateforms/utilityshifting/add-utility-shifting",
        "/insuranceType" ,
        "/revisionStatus" ,
        "/bankName" ,
        "/contractExecutives" ,
        "/designStage" ,
        "/railway",
        "/documentType",
        "/department" ,
        "/projectType",
        "/formationActivity",
        "/formation-activities",
        "/formation-activities/**",
        "/electrical-building-types",
        "/buildingType",
        "/electrical-building-types/**", 
        "/station-components",
        "/stationComponents",
        "/station-components/**",
        "/utilityShiftingfiletyp",
        "/utilityExecutionagency",
        "/utilityTypes",
        "/utilityRequirementstage",
        "/utilityCategory",
        "/utilityStatus",
        "/utilityShiftingexecutives",
        "/material-master",
        "/material-master/**",
        "/rfi-item-form",
        "/rfi-item-form/**",

        "/rfi-material-form",
        "/rfi-material-form/**",
        
        /* =====================Reports ===================== */        
        "/reports/contracts",
        "/reports/contracts/**",
        "/reports/bg-contractual-letters",
        "/reports/insurance-contractual-letters",
        "/reports/doc-contractual-letters",
        "/issuesdetailsreport",
        "/pendingissuesreport",
        "/landacquisitionreport",
        "/activitiesexportreport",
        "/utility-report",
        "/admin/custom-report",
        
        /* =====================Documents ===================== */
        "/documents",
        "/documents/codes-and-manuals",
        "/documents/faq",
        "/documents/policiesandcirculars",
        
        /* =====================Quick Links ===================== */
        "/quicklinks",
        
       /* =====================RDSO Digital Library ===================== */
        "/rdso-digital-library",
        
        /* ===================== Mail Module ===================== */

        "/mailsidebar",
        "/mailsidebar/**",

        "/mailtopbar",
        "/mailtopbar/**",

        "/mail",
        "/mail/**",

        "/mail/inbox",
        "/mail/inbox/**",

        "/mail/composemail",
        "/mail/composemail/**",

        "/mail/sentmail",
        "/mail/sentmail/**",

        "/mail/drafts",
        "/mail/drafts/**",

        "/mail/trash",
        "/mail/trash/**",

        "/mail/important",
        "/mail/important/**",

        "/mail/maillabel",
        "/mail/maillabel/**",

        "/mail/label",
        "/mail/label/**",

        "/mail/repository",
        "/mail/repository/**",

        "/mail/mailrepositorypicker",
        "/mail/mailrepositorypicker/**",

        "/mail/mailrepository",
        "/mail/mailrepository/**",
        
        "/mail/compose",
        "/mail/compose/**",

        "/mail/compose/*",
        "/mail/compose/*/**",
        
        /* ===================== RFI ===================== */

        "/rfi",
        "/rfi/**",

        /* ===================== Other RFI URLs ===================== */

        "/rfi-log-List",
        "/rfi-assign-executive",
        "/rfi-inspection-reference-form"
        
        
    })
    
    public String forwardReact() {
        return "forward:/index.html";
    }
}





