import React, { useState } from 'react';
import { createMaterialReceipt } from '../api/qualityTestApi';

/**
 * Contractor-facing "Create Material Receipt" form.
 * Supports multiple material line items under a single receipt, each
 * carrying its own Batch/Lot No. so downstream tests can be linked back.
 */
const emptyItem = () => ({
  materialId: '',
  materialName: '',
  batchLotNo: '',
  quantity: '',
  unit: 'Cum',
  sizeGrade: '',
  source: '',
});

export default function MaterialReceiptForm({ projectId, contractId, sectionId, onSubmitted }) {
  const [items, setItems] = useState([emptyItem()]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const updateItem = (index, field, value) => {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, [field]: value } : it)));
  };

  const addItem = () => setItems((prev) => [...prev, emptyItem()]);

  const removeItem = (index) => setItems((prev) => prev.filter((_, i) => i !== index));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (items.some((it) => !it.materialName || !it.batchLotNo || !it.quantity)) {
      setError('Material, Batch/Lot No. and Quantity are required for every line item.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        projectId,
        sectionId,
        contractId,
        items: items.map((it) => ({
          ...it,
          materialId: Number(it.materialId) || null,
          quantity: Number(it.quantity),
        })),
      };
      const created = await createMaterialReceipt(payload);
      setItems([emptyItem()]);
      onSubmitted && onSubmitted(created);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to submit material receipt.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="material-receipt-form">
      <h3>Create Material Receipt</h3>

      {error && <div className="form-error">{error}</div>}

      <table className="receipt-items-table">
        <thead>
          <tr>
            <th>Material</th>
            <th>Batch / Lot No.</th>
            <th>Quantity</th>
            <th>Unit</th>
            <th>Size / Grade</th>
            <th>Source</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={index}>
              <td>
                <input
                  value={item.materialName}
                  onChange={(e) => updateItem(index, 'materialName', e.target.value)}
                  placeholder="e.g. Borrow Soil"
                  required
                />
              </td>
              <td>
                <input
                  value={item.batchLotNo}
                  onChange={(e) => updateItem(index, 'batchLotNo', e.target.value)}
                  placeholder="BS-08082026-01"
                  required
                />
              </td>
              <td>
                <input
                  type="number"
                  min="0"
                  step="0.001"
                  value={item.quantity}
                  onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                  required
                />
              </td>
              <td>
                <select value={item.unit} onChange={(e) => updateItem(index, 'unit', e.target.value)}>
                  <option>Cum</option>
                  <option>Sqm</option>
                  <option>Rmt</option>
                  <option>MT</option>
                  <option>Nos</option>
                </select>
              </td>
              <td>
                <input
                  value={item.sizeGrade}
                  onChange={(e) => updateItem(index, 'sizeGrade', e.target.value)}
                  placeholder="e.g. 20mm"
                />
              </td>
              <td>
                <input
                  value={item.source}
                  onChange={(e) => updateItem(index, 'source', e.target.value)}
                  placeholder="Quarry name"
                />
              </td>
              <td>
                {items.length > 1 && (
                  <button type="button" className="btn-link" onClick={() => removeItem(index)}>
                    Remove
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <button type="button" className="btn-secondary" onClick={addItem}>
        + Add another material item
      </button>

      <div className="form-actions">
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Submitting…' : 'Submit Material Receipt'}
        </button>
      </div>
    </form>
  );
}
