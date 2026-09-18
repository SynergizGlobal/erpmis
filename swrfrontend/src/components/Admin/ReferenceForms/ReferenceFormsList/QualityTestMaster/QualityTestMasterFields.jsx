import React from 'react';
import Select from 'react-select';
import {
  FREQUENCY_BASES,
  FREQUENCY_UNITS,
  PERIOD_DAY_OPTIONS,
  TEXT_FIELDS
} from './qualityTestMasterConfig';
import styles from './AddQualityTestMasterModal.module.css';

export default function QualityTestMasterFields({
  newTest,
  onValueChange,
  handleFieldChange,
  materialSelectRef,
  materialMenuOpen,
  setMaterialMenuOpen,
  materials,
  materialLoading,
  disabled,
  errors
}) {
  const weekly = newTest.frequencyBasis === 'WEEKLY_TIME';
  const attributes = (name) => ({
    id: `quality-test-${name}`,
    name,
    value: newTest[name],
    onChange: handleFieldChange,
    disabled,
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name]
      ? `quality-test-${name}-error`
      : undefined
  });
  const error = (name) =>
    errors[name] ? (
      <span
        id={`quality-test-${name}-error`}
        className={styles.fieldError}
      >
        {errors[name]}
      </span>
    ) : null;
  const textField = ([name, label, placeholder]) => (
    <div className={styles.fieldGroup} key={name}>
      <label htmlFor={`quality-test-${name}`}>{label}</label>
      <input
        {...attributes(name)}
        type="text"
        placeholder={placeholder}
      />
      {error(name)}
    </div>
  );
  return (
    <div className={styles.testFields}>
      <div className={`${styles.fieldGroup} ${styles.materialField}`}>
        <label htmlFor="quality-test-materialCode">Material</label>
        <Select
          ref={materialSelectRef}
          inputId="quality-test-materialCode"
          className={styles.materialSelect}
          classNamePrefix="quality-material"
          options={materials}
          value={newTest.material}
          isLoading={materialLoading}
          isDisabled={
            disabled || materialLoading || !materials.length
          }
          isClearable
          onChange={(value) => onValueChange('material', value)}
          placeholder="Select material"
          aria-invalid={!!errors.materialCode}
          aria-describedby={
            errors.materialCode
              ? 'quality-test-materialCode-error'
              : undefined
          }
          menuIsOpen={materialMenuOpen}
          onMenuOpen={() => setMaterialMenuOpen(true)}
          onMenuClose={() => setMaterialMenuOpen(false)}
          menuPlacement="auto"
          maxMenuHeight={160}
        />
        {error('materialCode')}
      </div>
      {textField([
        'materialGroup',
        'Material Group',
        'Enter material group'
      ])}
      {TEXT_FIELDS.map(textField)}
      <div className={styles.fieldGroup}>
        <label htmlFor="quality-test-frequencyBasis">
          Frequency Basis
        </label>
        <select {...attributes('frequencyBasis')}>
          <option value="">Select frequency basis</option>
          {FREQUENCY_BASES.map((basis) => (
            <option key={basis}>{basis}</option>
          ))}
        </select>
        {error('frequencyBasis')}
      </div>
      <div className={styles.fieldGroup}>
        <label htmlFor="quality-test-frequencyQuantity">
          Frequency Quantity
        </label>
        <input
          {...attributes('frequencyQuantity')}
          disabled={disabled || weekly}
          type="number"
          step="any"
          placeholder="Enter quantity"
        />
        {error('frequencyQuantity')}
      </div>
      <div className={styles.fieldGroup}>
        <label htmlFor="quality-test-frequencyUnit">
          Frequency Unit
        </label>
        <select
          {...attributes('frequencyUnit')}
          disabled={disabled || weekly}
        >
          <option value="">Select frequency unit</option>
          {FREQUENCY_UNITS.map((unit) => (
            <option key={unit}>{unit}</option>
          ))}
        </select>
        {error('frequencyUnit')}
      </div>
      {weekly ? (
        <div className={styles.fieldGroup}>
          <label htmlFor="quality-test-periodDays">Period Days</label>
          <input
            {...attributes('periodDays')}
            type="number"
            step="1"
            list="quality-test-period-options"
            placeholder="Enter period in days"
          />
          <datalist id="quality-test-period-options">
            {PERIOD_DAY_OPTIONS.map((days) => (
              <option key={days} value={days} />
            ))}
          </datalist>
          {error('periodDays')}
        </div>
      ) : null}
      {textField([
        'mandatoryAttachments',
        'Mandatory Attachments',
        'Enter required attachments'
      ])}
      <div className={styles.fieldGroup}>
        <span
          id="quality-test-active-label"
          className={styles.fieldLabel}
        >
          Active
        </span>
        <div
          className={styles.radioGroup}
          role="radiogroup"
          aria-labelledby="quality-test-active-label"
          aria-invalid={!!errors.active}
          aria-describedby={
            errors.active ? 'quality-test-active-error' : undefined
          }
        >
          {[true, false].map((value) => (
            <label
              className={styles.radioOption}
              key={String(value)}
            >
              <input
                id={`quality-test-active-${value ? 'yes' : 'no'}`}
                type="radio"
                name="active"
                disabled={disabled}
                checked={newTest.active === value}
                onChange={() => onValueChange('active', value)}
              />
              <span>{value ? 'Yes' : 'No'}</span>
            </label>
          ))}
        </div>
        {error('active')}
      </div>
    </div>
  );
}
