import React, { useState } from 'react';
import { simulateMaterialReceipt, simulateWorkProgress, simulateStructureEvent } from '../../../api/qualityTestApi';

/**
 * TEMPORARY — an in-app way to exercise the Test Generation Engine's rule
 * logic before real triggers (Material Receipt acceptance, Work Progress
 * approval, Structure events) are wired to call it automatically. Fill in
 * the fields, click Run, then go check the Quality Test Register grid for
 * the new row(s) with the matching "Generated From" badge.
 *
 * DELETE THIS PAGE (and its route, and TestGenerationEngineSimulationController
 * on the backend) once the real triggers call the engine directly — this
 * exists purely to make the engine testable in isolation right now.
 */
export default function TestGenerationEngineSimulatorPage() {
  return (
    <div className="quality-test-register-page">
      <div className="register-header">
        <div>
          <h2>Test Generation Engine — Simulator (Temporary)</h2>
          <p className="subtitle">
            Manually trigger each automatic-generation rule to test it. This page exists only until real
            Material Receipt / Work Progress / Structure events are wired to call the engine directly.
            After each run, check the Quality Test Register grid for the new row.
          </p>
        </div>
      </div>

      <MaterialReceiptSimulator />
      <WorkProgressSimulator />
      <StructureEventSimulator />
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
        No new obligations created — either nothing is due yet, or this exact source/batch/period was
        already tested before (the dedup logic working as intended).
      </div>
    );
  }
  return (
    <div style={{ padding: 12, background: '#dcf3e3', borderRadius: 4, marginTop: 12 }}>
      <strong>{result.length} obligation(s) created:</strong>
      <ul style={{ margin: '8px 0 0', paddingLeft: 20 }}>
        {result.map((o) => (
          <li key={o.id}>
            <strong>{o.obligationCode}</strong> — {o.testName} — {o.generatedFrom}
            {o.generationReason ? ` — ${o.generationReason}` : ''}
            {o.obligationBasisCoverage ? ` (${o.obligationBasisCoverage})` : ''}
          </li>
        ))}
      </ul>
    </div>
  );
}

function MaterialReceiptSimulator() {
  const [projectId, setProjectId] = useState('P01');
  const [sectionId, setSectionId] = useState('');
  const [contractId, setContractId] = useState('P01EN01');
  const [materialCode, setMaterialCode] = useState('IM-TEST-001');
  const [batchLotNo, setBatchLotNo] = useState('');
  const [sourceKey, setSourceKey] = useState('');
  const [cumulativeQuantityReceived, setCumulativeQuantityReceived] = useState('15000');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const run = async () => {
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
      setError(err?.response?.data?.message || 'Simulation failed.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="filter-bar" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
      <h3 style={{ marginTop: 0 }}>1. Material Receipt trigger — Quantity Based / Per Batch-Lot / Per Source / Weekly</h3>
      <p style={{ fontSize: 13, color: '#6b7789' }}>
        Fires whichever rules apply, based on which Quality Test Master rows exist for this material.
        Fill Batch/Lot No. to test PER_BATCH_LOT, and Source Key to test PER_SOURCE — leave either blank
        to skip that rule. QUANTITY_BASED and WEEKLY_TIME always run if a matching test config exists.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        <div className="filter-field">
          <label>Project ID</label>
          <input value={projectId} onChange={(e) => setProjectId(e.target.value)} />
        </div>
        <div className="filter-field">
          <label>Section ID (optional)</label>
          <input value={sectionId} onChange={(e) => setSectionId(e.target.value)} />
        </div>
        <div className="filter-field">
          <label>Contract ID</label>
          <input value={contractId} onChange={(e) => setContractId(e.target.value)} />
        </div>
        <div className="filter-field">
          <label>Material Code</label>
          <input value={materialCode} onChange={(e) => setMaterialCode(e.target.value)} />
        </div>
        <div className="filter-field">
          <label>Batch/Lot No. (Per Batch/Lot test)</label>
          <input value={batchLotNo} onChange={(e) => setBatchLotNo(e.target.value)} placeholder="e.g. BS-08082024-01" />
        </div>
        <div className="filter-field">
          <label>Source Key (Per Source test)</label>
          <input value={sourceKey} onChange={(e) => setSourceKey(e.target.value)} placeholder="e.g. Quarry-A" />
        </div>
        <div className="filter-field">
          <label>Cumulative Quantity Received (Quantity Based test)</label>
          <input
            type="number"
            value={cumulativeQuantityReceived}
            onChange={(e) => setCumulativeQuantityReceived(e.target.value)}
          />
        </div>
      </div>
      <div className="filter-actions" style={{ marginTop: 12, marginLeft: 0 }}>
        <button className="btn-primary" onClick={run} disabled={running}>
          {running ? 'Running…' : 'Run Simulation'}
        </button>
      </div>
      <ResultBlock result={result} error={error} />
    </div>
  );
}

function WorkProgressSimulator() {
  const [projectId, setProjectId] = useState('P01');
  const [sectionId, setSectionId] = useState('');
  const [contractId, setContractId] = useState('P01EN01');
  const [activityOrMaterialGroup, setActivityOrMaterialGroup] = useState('EARTHWORK');
  const [cumulativeExecutedLengthOrArea, setCumulativeExecutedLengthOrArea] = useState('1250');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const run = async () => {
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
      setError(err?.response?.data?.message || 'Simulation failed.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="filter-bar" style={{ flexDirection: 'column', alignItems: 'stretch', marginTop: 18 }}>
      <h3 style={{ marginTop: 0 }}>2. Work Progress trigger — Length/Area Based</h3>
      <p style={{ fontSize: 13, color: '#6b7789' }}>
        Matched by "Activity / Material Group" against Quality Test Master rows with that materialGroup
        and a LENGTH_BASED or AREA_BASED frequency.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        <div className="filter-field">
          <label>Project ID</label>
          <input value={projectId} onChange={(e) => setProjectId(e.target.value)} />
        </div>
        <div className="filter-field">
          <label>Section ID (optional)</label>
          <input value={sectionId} onChange={(e) => setSectionId(e.target.value)} />
        </div>
        <div className="filter-field">
          <label>Contract ID</label>
          <input value={contractId} onChange={(e) => setContractId(e.target.value)} />
        </div>
        <div className="filter-field">
          <label>Activity / Material Group</label>
          <input value={activityOrMaterialGroup} onChange={(e) => setActivityOrMaterialGroup(e.target.value)} />
        </div>
        <div className="filter-field">
          <label>Cumulative Executed Length/Area</label>
          <input
            type="number"
            value={cumulativeExecutedLengthOrArea}
            onChange={(e) => setCumulativeExecutedLengthOrArea(e.target.value)}
          />
        </div>
      </div>
      <div className="filter-actions" style={{ marginTop: 12, marginLeft: 0 }}>
        <button className="btn-primary" onClick={run} disabled={running}>
          {running ? 'Running…' : 'Run Simulation'}
        </button>
      </div>
      <ResultBlock result={result} error={error} />
    </div>
  );
}

function StructureEventSimulator() {
  const [projectId, setProjectId] = useState('P01');
  const [sectionId, setSectionId] = useState('');
  const [contractId, setContractId] = useState('P01EN01');
  const [structureOrMaterialGroup, setStructureOrMaterialGroup] = useState('PILE');
  const [structureKey, setStructureKey] = useState('Pile-P101');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const run = async () => {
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
      setError(err?.response?.data?.message || 'Simulation failed.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="filter-bar" style={{ flexDirection: 'column', alignItems: 'stretch', marginTop: 18 }}>
      <h3 style={{ marginTop: 0 }}>3. Structure Event trigger — Per Structure</h3>
      <p style={{ fontSize: 13, color: '#6b7789' }}>
        Each distinct Structure Key (e.g. a specific pile) gets exactly one obligation — running this
        again with the same key should create nothing new.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        <div className="filter-field">
          <label>Project ID</label>
          <input value={projectId} onChange={(e) => setProjectId(e.target.value)} />
        </div>
        <div className="filter-field">
          <label>Section ID (optional)</label>
          <input value={sectionId} onChange={(e) => setSectionId(e.target.value)} />
        </div>
        <div className="filter-field">
          <label>Contract ID</label>
          <input value={contractId} onChange={(e) => setContractId(e.target.value)} />
        </div>
        <div className="filter-field">
          <label>Structure / Material Group</label>
          <input value={structureOrMaterialGroup} onChange={(e) => setStructureOrMaterialGroup(e.target.value)} />
        </div>
        <div className="filter-field">
          <label>Structure Key</label>
          <input value={structureKey} onChange={(e) => setStructureKey(e.target.value)} placeholder="e.g. Pile-P101" />
        </div>
      </div>
      <div className="filter-actions" style={{ marginTop: 12, marginLeft: 0 }}>
        <button className="btn-primary" onClick={run} disabled={running}>
          {running ? 'Running…' : 'Run Simulation'}
        </button>
      </div>
      <ResultBlock result={result} error={error} />
    </div>
  );
}
