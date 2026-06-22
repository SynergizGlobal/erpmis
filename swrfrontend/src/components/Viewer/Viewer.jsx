import React, { useState, useRef } from "react";
import "./Viewer.css";
import {
  FaSearch,
  FaBell,
  FaUpload,
  FaFolderOpen,
  FaProjectDiagram,
  FaChevronDown,
  FaChevronRight,
  FaUserCircle,
  FaChartBar,
  FaFileExport
} from "react-icons/fa";

export default function Viewer() {

  const viewerRef = useRef(null);

  const [search, setSearch] = useState("");

  const [selectedFile, setSelectedFile] = useState(null);

  const [expandedNodes, setExpandedNodes] = useState({
    bridge: true,
    station: true
  });

  const [selectedNode, setSelectedNode] = useState(null);

  const projectTree = [
    {
      id: "bridge",
      title: "Bridge Package",
      children: [
        {
          id: 1,
          name: "Pier P1"
        },
        {
          id: 2,
          name: "Pier P2"
        },
        {
          id: 3,
          name: "Deck Slab"
        }
      ]
    },
    {
      id: "station",
      title: "Station Building",
      children: [
        {
          id: 4,
          name: "Platform"
        },
        {
          id: 5,
          name: "Roof"
        }
      ]
    }
  ];

  const toggleNode = (id) => {
    setExpandedNodes(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const uploadModel = () => {
    console.log(selectedFile);
  };

  return (

<div className="viewerPage">

{/* ================= HEADER ================= */}

<div className="viewerHeader">

<div className="headerLeft">

<div className="logoBox">
🏗
</div>

<div>

<h2>
SWR PMIS BIM Platform
</h2>

<p>
Autodesk APS Integrated Digital Engineering Portal
</p>

</div>

</div>

<div className="headerCenter">

<div className="searchBox">

<FaSearch/>

<input
type="text"
placeholder="Search Project / Component..."
value={search}
onChange={(e)=>setSearch(e.target.value)}
/>

</div>

</div>

<div className="headerRight">

<button className="iconBtn">
<FaBell/>
</button>

<button className="primaryBtn">
<FaChartBar/>

Dashboard
</button>

<button className="primaryBtn">

<FaFileExport/>

Generate Report

</button>

<div className="userBox">

<FaUserCircle size={34}/>

Admin

</div>

</div>

</div>

{/* ================= KPI ================= */}

<div className="kpiContainer">

<div className="kpiCard">

<span>Total Models</span>

<h2>12</h2>

</div>

<div className="kpiCard">

<span>Total Components</span>

<h2>45,281</h2>

</div>

<div className="kpiCard">

<span>Issues</span>

<h2>18</h2>

</div>

<div className="kpiCard">

<span>Photos</span>

<h2>284</h2>

</div>

<div className="kpiCard">

<span>Documents</span>

<h2>91</h2>

</div>

<div className="kpiCard success">

<span>Progress</span>

<h2>84%</h2>

</div>

</div>

{/* ================= RIBBON ================= */}

<div className="ribbon">

<div className="uploadGroup">

<label>

DWG

<input
type="file"
accept=".dwg"
onChange={(e)=>setSelectedFile(e.target.files[0])}
/>

</label>

<label>

IFC

<input
type="file"
accept=".ifc"
/>

</label>

<label>

RVT

<input
type="file"
accept=".rvt"
/>

</label>

<label>

NWD

<input
type="file"
accept=".nwd"
/>

</label>

<button
className="uploadBtn"
onClick={uploadModel}
>

<FaUpload/>

Upload Model

</button>

</div>

</div>

{/* ================= MAIN ================= */}

<div className="viewerMain">

{/* ================= LEFT ================= */}

<div className="leftPanel">

<div className="panelTitle">

<FaFolderOpen/>

Project Explorer

</div>

{
projectTree.map(section=>(

<div
key={section.id}
className="treeSection"
>

<div
className="treeHeader"
onClick={()=>toggleNode(section.id)}
>

{
expandedNodes[section.id]
?

<FaChevronDown/>

:

<FaChevronRight/>

}

<FaProjectDiagram/>

{section.title}

</div>

{

expandedNodes[section.id]

&&

section.children

.filter(item=>

item.name

.toLowerCase()

.includes(search.toLowerCase())

)

.map(item=>(

<div

key={item.id}

className={`treeItem ${
selectedNode===item.id
?

"active"

:

""
}`}

onClick={()=>setSelectedNode(item.id)}

>

{item.name}

</div>

))

}

</div>

))

}

</div>      {/* ================= CENTER VIEWER ================= */}

      <div className="viewerCenter">

        <div className="viewerToolbar">

          <button title="Fit View">🏠</button>

          <button title="Zoom In">🔍+</button>

          <button title="Zoom Out">🔍-</button>

          <button title="Pan">🖐</button>

          <button title="Orbit">🌀</button>

          <button title="Measure">📏</button>

          <button title="Section">✂</button>

          <button title="Isolate">👁</button>

          <button title="Explode">💥</button>

          <button title="Markup">✏</button>

          <button title="Comment">💬</button>

          <button title="Screenshot">📷</button>

        </div>

        <div
          ref={viewerRef}
          className="viewerCanvas"
        >

          <div className="viewerOverlay">

            <h2>Autodesk APS Viewer</h2>

            <p>
              3D Model Visualization Area
            </p>

            <button className="primaryBtn">
              Open Model
            </button>

          </div>

        </div>

      </div>

      {/* ================= RIGHT PANEL ================= */}

      <div className="rightPanel">

        <div className="panelTitle">
          Properties
        </div>

        <div className="propertyCard">

          <div className="propertyLabel">
            Component
          </div>

          <div className="propertyValue">
            {selectedNode
              ? `Object ${selectedNode}`
              : "-"}
          </div>

        </div>

        <div className="propertyCard">

          <div className="propertyLabel">
            Category
          </div>

          <div className="propertyValue">
            Structural
          </div>

        </div>

        <div className="propertyCard">

          <div className="propertyLabel">
            Status
          </div>

          <div className="statusGreen">
            Approved
          </div>

        </div>

        <div className="propertyCard">

          <div className="propertyLabel">
            Progress
          </div>

          <div className="propertyValue">
            84%
          </div>

        </div>

        <div className="propertyCard">

          <div className="propertyLabel">
            GUID
          </div>

          <div className="propertyValue">
            8F2D-74AB-2391
          </div>

        </div>

        <div className="propertyCard">

          <div className="propertyLabel">
            Updated
          </div>

          <div className="propertyValue">
            Today
          </div>

        </div>

        <button className="primaryBtn">
          Edit Properties
        </button>

        <button className="secondaryBtn">
          View History
        </button>

        <div className="aiPanel">

          <h3>
            🤖 AI Insights
          </h3>

          <ul>

            <li>
              ✔ Reinforcement Completed
            </li>

            <li>
              ✔ Geometry Valid
            </li>

            <li>
              ⚠ Delay Risk Detected
            </li>

            <li>
              ⚠ Missing Drawing Revision
            </li>

            <li>
              ✔ Ready For Approval
            </li>

          </ul>

          <button className="primaryBtn">
            Analyze Model
          </button>

        </div>

      </div>

    </div>

    {/* ================= BOTTOM ================= */}

    <div className="bottomTabs">

      <div className="tabCard">

        <div className="panelTitle">
          Remarks
        </div>

        <textarea
          rows={5}
          placeholder="Enter remarks..."
        />

        <button className="primaryBtn">
          Save Remark
        </button>

      </div>

      <div className="tabCard">

        <div className="panelTitle">
          Issues
        </div>

        <ul className="issueList">

          <li>
            🔴 Pier P1 reinforcement missing
          </li>

          <li>
            🟡 Drawing revision pending
          </li>

          <li>
            🟢 Land acquisition completed
          </li>

        </ul>

      </div>

      <div className="tabCard">

        <div className="panelTitle">
          Documents
        </div>

        <input
          type="file"
          multiple
        />

        <button className="primaryBtn">
          Upload
        </button>

      </div>

      <div className="tabCard">

        <div className="panelTitle">
          Photos
        </div>

        <input
          type="file"
          multiple
        />

        <button className="primaryBtn">
          Upload
        </button>

      </div>

    </div>

    {/* ================= FOOTER ================= */}

    <div className="viewerFooter">

      <div>
        🟢 Connected
      </div>

      <div>
        X:0.000 | Y:0.000 | Z:0.000
      </div>

      <div>
        Zoom : 100%
      </div>

      <div>
        Selection : {selectedNode || "None"}
      </div>

      <div>
        Progress : 84%
      </div>

    </div>

  </div>

);
}