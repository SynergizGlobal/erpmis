import React from 'react';
import Select from 'react-select';
import {
  MATERIAL_OPTIONS,
  FREQUENCY_BASES,
  FREQUENCY_UNITS,
  PERIOD_DAY_OPTIONS,
  TEXT_FIELDS
} from './qualityTestMasterConfig';
import styles from './AddQualityTestMasterModal.module.css';

export default function QualityTestMasterFields({
  newTest,
  setNewTest,
  handleFieldChange,
  materialSelectRef,
  materialMenuOpen,
  setMaterialMenuOpen
}) {
  const showPeriodDays = newTest.frequencyBasis === 'WEEKLY_TIME';

  return (
    <div className={styles.testFields}>
      <div className={`${styles.fieldGroup} ${styles.materialField}`}>
        <label htmlFor="quality-test-material">Material</label>
        <Select
          ref={materialSelectRef}
          inputId="quality-test-material"
          className={styles.materialSelect}
          classNamePrefix="quality-material"
          isMulti
          closeMenuOnSelect={false}
          options={MATERIAL_OPTIONS}
          value={newTest.materials}
          onChange={(materials) =>
            setNewTest((previous) => ({
              ...previous,
              materials: materials || []
            }))
          }
          placeholder="Select materials"
          menuIsOpen={materialMenuOpen}
          onMenuOpen={() => setMaterialMenuOpen(true)}
          onMenuClose={() => setMaterialMenuOpen(false)}
          menuPlacement="auto"
          maxMenuHeight={160}
          menuShouldScrollIntoView
        />
      </div>
      {TEXT_FIELDS.map(([name, label, placeholder]) => (
        <div className={styles.fieldGroup} key={name}>
          <label htmlFor={`quality-test-${name}`}>{label}</label>
          <input
            id={`quality-test-${name}`}
            type="text"
            name={name}
            value={newTest[name]}
            onChange={handleFieldChange}
            placeholder={placeholder}
          />
        </div>
      ))}
      <div className={styles.fieldGroup}>
        <label htmlFor="quality-test-frequency-basis">Frequency Basis</label>
        <select
          id="quality-test-frequency-basis"
          name="frequencyBasis"
          value={newTest.frequencyBasis}
          onChange={handleFieldChange}
        >
          <option value="">Select frequency basis</option>
          {FREQUENCY_BASES.map((basis) => (
            <option key={basis} value={basis}>
              {basis}
            </option>
          ))}
        </select>
      </div>
      <div className={styles.fieldGroup}>
        <label htmlFor="quality-test-frequency-quantity">
          Frequency Quantity
        </label>
        <input
          id="quality-test-frequency-quantity"
          type="number"
          step="any"
          name="frequencyQuantity"
          value={newTest.frequencyQuantity}
          onChange={handleFieldChange}
          placeholder="Enter quantity"
        />
      </div>
      <div className={styles.fieldGroup}>
        <label htmlFor="quality-test-frequency-unit">Frequency Unit</label>
        <select
          id="quality-test-frequency-unit"
          name="frequencyUnit"
          value={newTest.frequencyUnit}
          onChange={handleFieldChange}
        >
          <option value="">Select frequency unit</option>
          {FREQUENCY_UNITS.map((unit) => (
            <option key={unit} value={unit}>
              {unit}
            </option>
          ))}
        </select>
      </div>
      {showPeriodDays ? (
        <div className={styles.fieldGroup}>
          <label htmlFor="quality-test-period-days">Period Days</label>
          <input
            id="quality-test-period-days"
            type="number"
            step="any"
            list="quality-test-period-options"
            name="periodDays"
            value={newTest.periodDays}
            onChange={handleFieldChange}
            placeholder="Enter period in days"
          />
          <datalist id="quality-test-period-options">
            {PERIOD_DAY_OPTIONS.map((days) => (
              <option key={days} value={days} />
            ))}
          </datalist>
        </div>
      ) : null}
      <div className={styles.fieldGroup}>
        <label htmlFor="quality-test-attachments">Mandatory Attachments</label>
        <input
          id="quality-test-attachments"
          type="text"
          name="mandatoryAttachments"
          value={newTest.mandatoryAttachments}
          onChange={handleFieldChange}
          placeholder="Enter required attachments"
        />
      </div>
      <div className={styles.fieldGroup}>
        <label htmlFor="quality-test-active">Active</label>
        <div className={styles.checkboxWrapper}>
          <input
            id="quality-test-active"
            type="checkbox"
            name="active"
            checked={newTest.active}
            onChange={handleFieldChange}
          />
          <span aria-hidden="true">{newTest.active ? 'Yes' : 'No'}</span>
        </div>
      </div>
    </div>
  );
}
