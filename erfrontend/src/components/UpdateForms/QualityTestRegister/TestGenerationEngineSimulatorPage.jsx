import React, { useEffect, useState } from 'react';
import { simulateMaterialReceipt, simulateWorkProgress, simulateStructureEvent, listStructureReferences } from '../../../api/qualityTestApi';
import api from '../../../api/axiosInstance';
import { API_BASE_URL } from '../../../config';

export default function TestGenerationEngineSimulatorPage() {
  const [projectOptions, setProjectOptions] = useState([]);
  const [sectionOptions, setSectionOptions] = useState([]);
  const [contractOptions, setContractOptions] = useState([]);

  const [projectId, setProjectId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [contractId, setContractId] = useState('');

  useEffect(() => {
    api.get(`${API_BASE_URL}/material-receipt/dropdown-projects`).then((res) => {
      if (res.data.success) setProjectOptions(res.data.data ?? []);
    });
  }, []);

  useEffect(() => {
    if (!projectId) {
      setSectionOptions([]);
      setContractOptions([]);
      return;
    }
    api
      .get(`${API_BASE_URL}/material-receipt/dropdown-sections`, { params: { projectIdFk: projectId } })
      .then((res) => {
        if (res.data.success) setSectionOptions(res.data.data ?? []);
      });
    api
      .get(`${API_BASE_URL}/material-receipt/dropdown-contracts`, { params: { projectIdFk: projectId } })
      .then((res) => {
        if (res.data.success) setContractOptions(res.data.data ?? []);
      });
  }, [projectId]);

  return (
    <div className="innerPage">
      <div className="pageHeading">
        <h2>Test Generator</h2>
      </div>

      <div className="filterRow">
        <div className="filterOptions">
          <label>Project</label>
          <select value={projectId} onChange={(e) => { setProjectId(e.target.value); setSectionId(''); setContractId(''); }}>
            <option value="">Select Project</option>
            {projectOptions.filter(el => el.projectName && el.projectIdFk).map((p) => (
              <option key={p.projectIdFk ?? p.id} value={p.projectIdFk ?? p.id}>
                {p.projectName ?? p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filterOptions">
          <label>Section</label>
          <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} disabled={!projectId}>
            <option value="">Select Section</option>
            {sectionOptions.map((s) => (
              <option key={s.section_id ?? s.id} value={s.section_id ?? s.id}>
                {s.section_name ?? s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filterOptions">
          <label>Contract</label>
          <select value={contractId} onChange={(e) => setContractId(e.target.value)} disabled={!projectId}>
            <option value="">Select Contract</option>
            {contractOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <MaterialReceiptSimulator projectId={projectId} sectionId={sectionId} contractId={contractId} />
      <WorkProgressSimulator projectId={projectId} sectionId={sectionId} contractId={contractId} />
      <StructureEventSimulator projectId={projectId} sectionId={sectionId} contractId={contractId} />
    </div>
  );
}

function ResultBlock({ result, error }) {
  if (error) {
    return <div className="form-error">{error}</div>;
  }
  if (result === null) return null;
  if (result.length === 0) {
    return (
      <div style={{ padding: 12, background: '#fdf1d6', borderRadius: 4, marginTop: 12 }}>
        No new tests were created — either nothing is due yet, or this exact item was already tested.
      </div>
    );
  }
  return (
    <div style={{ padding: 12, background: '#dcf3e3', borderRadius: 4, marginTop: 12 }}>
      <strong>{result.length} test{result.length > 1 ? 's' : ''} created:</strong>
      <ul style={{ margin: '8px 0 0', paddingLeft: 20 }}>
        {result.map((o) => (
          <li key={o.id}>
            <strong>{o.obligationCode}</strong> — {o.testName}
            {o.obligationBasisCoverage ? ` (${o.obligationBasisCoverage})` : ''}
          </li>
        ))}
      </ul>
    </div>
  );
}

function MaterialReceiptSimulator({ projectId, sectionId, contractId }) {
  const [materials, setMaterials] = useState([]);
  const [materialCode, setMaterialCode] = useState('');
  const [batchLotNo, setBatchLotNo] = useState('');
  const [sourceKey, setSourceKey] = useState('');
  const [cumulativeQuantityReceived, setCumulativeQuantityReceived] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get(`${API_BASE_URL}/material-receipt/dropdown-materials`).then((res) => {
      if (res.data.success) setMaterials(res.data.data ?? []);
    });
  }, []);

  const run = async () => {
    if (!projectId || !contractId) {
      setError('Select a Project and Contract above first.');
      return;
    }
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const data = await simulateMaterialReceipt({
        projectId,
        sectionId: sectionId || undefined,
        contractId,
        materialCode,
        batchLotNo: batchLotNo || undefined,
        sourceKey: sourceKey || undefined,
        cumulativeQuantityReceived,
      });
      setResult(data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="filterRow" style={{ flexDirection: 'column', alignItems: 'stretch', marginTop: 18 }}>
      <h3 style={{ marginTop: 0 }}>Material Receipt</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        <div className="filterOptions">
          <label>Material Code</label>
          <select value={materialCode} onChange={(e) => setMaterialCode(e.target.value)}>
            <option value="">Select Material</option>
            {materials.map((m) => (
              <option key={m.materialCode} value={m.materialCode}>
                {m.materialName} ({m.materialCode})
              </option>
            ))}
          </select>
        </div>
        <div className="filterOptions">
          <label>Batch / Lot No.</label>
          <input value={batchLotNo} onChange={(e) => setBatchLotNo(e.target.value)} />
        </div>
        <div className="filterOptions">
          <label>Source</label>
          <input value={sourceKey} onChange={(e) => setSourceKey(e.target.value)} />
        </div>
        <div className="filterOptions">
          <label>Quantity Received</label>
          <input
            type="number"
            value={cumulativeQuantityReceived}
            onChange={(e) => setCumulativeQuantityReceived(e.target.value)}
          />
        </div>
      </div>
      <div style={{ marginTop: 12 }}>
        <button className="btn btn-primary" onClick={run} disabled={running}>
          {running ? 'Running…' : 'Run'}
        </button>
      </div>
      <ResultBlock result={result} error={error} />
    </div>
  );
}

function WorkProgressSimulator({ projectId, sectionId, contractId }) {
  const [activityOrMaterialGroup, setActivityOrMaterialGroup] = useState('');
  const [cumulativeExecutedLengthOrArea, setCumulativeExecutedLengthOrArea] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const run = async () => {
    if (!projectId || !contractId) {
      setError('Select a Project and Contract above first.');
      return;
    }
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const data = await simulateWorkProgress({
        projectId,
        sectionId: sectionId || undefined,
        contractId,
        activityOrMaterialGroup,
        cumulativeExecutedLengthOrArea,
      });
      setResult(data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="filterRow" style={{ flexDirection: 'column', alignItems: 'stretch', marginTop: 18 }}>
      <h3 style={{ marginTop: 0 }}>Work Progress</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        <div className="filterOptions">
          <label>Activity</label>
          <input value={activityOrMaterialGroup} onChange={(e) => setActivityOrMaterialGroup(e.target.value)} />
          <span style={{ fontSize: 12, color: '#9aa3b2' }}>No master list yet — enter the material code this activity is tested against.</span>
        </div>
        <div className="filterOptions">
          <label>Quantity Executed</label>
          <input
            type="number"
            value={cumulativeExecutedLengthOrArea}
            onChange={(e) => setCumulativeExecutedLengthOrArea(e.target.value)}
          />
        </div>
      </div>
      <div style={{ marginTop: 12 }}>
        <button className="btn btn-primary" onClick={run} disabled={running}>
          {running ? 'Running…' : 'Run'}
        </button>
      </div>
      <ResultBlock result={result} error={error} />
    </div>
  );
}

function StructureEventSimulator({ projectId, sectionId, contractId }) {
  const [components, setComponents] = useState([]);
  const [structureOrMaterialGroup, setStructureOrMaterialGroup] = useState('');
  const [structureKey, setStructureKey] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!contractId) {
      setComponents([]);
      return;
    }
    listStructureReferences(contractId).then(setComponents).catch(() => setComponents([]));
  }, [contractId]);

  const run = async () => {
    if (!projectId || !contractId) {
      setError('Select a Project and Contract above first.');
      return;
    }
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const data = await simulateStructureEvent({
        projectId,
        sectionId: sectionId || undefined,
        contractId,
        structureOrMaterialGroup,
        structureKey,
      });
      setResult(data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="filterRow" style={{ flexDirection: 'column', alignItems: 'stretch', marginTop: 18 }}>
      <h3 style={{ marginTop: 0 }}>Structure</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        <div className="filterOptions">
          <label>Structure Type</label>
          <input value={structureOrMaterialGroup} onChange={(e) => setStructureOrMaterialGroup(e.target.value)} />
          <span style={{ fontSize: 12, color: '#9aa3b2' }}>No master list yet — enter the material code this structure type is tested against.</span>
        </div>
        <div className="filterOptions">
          <label>Component</label>
          <select
            value={structureKey}
            onChange={(e) => {
              const key = e.target.value;
              setStructureKey(key);
              const picked = components.find((c) => c.component === key);
              if (picked) setStructureOrMaterialGroup(picked.materialCode);
            }}
            disabled={!contractId}
          >
            <option value="">Select Component</option>
            {components.map((c) => (
              <option key={c.id} value={c.component}>
                {c.component}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div style={{ marginTop: 12 }}>
        <button className="btn btn-primary" onClick={run} disabled={running}>
          {running ? 'Running…' : 'Run'}
        </button>
      </div>
      <ResultBlock result={result} error={error} />
    </div>
  );
}