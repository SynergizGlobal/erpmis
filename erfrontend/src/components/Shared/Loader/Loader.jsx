import styles from './Loader.module.css';

export default function Loader({
  size = 40,
  color = 'var(--primary-color, #1E4F8A)',
  label = 'Loading',
}) {
  return (
    <span
      className={styles.status}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      aria-label={label}
      style={{ color }}
    >
      <svg
        className={styles.spinner}
        width={size}
        height={size}
        viewBox="0 0 50 50"
        aria-hidden="true"
        focusable="false"
      >
        <circle
          cx="25"
          cy="25"
          r="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          opacity="0.2"
        />
        <circle
          cx="25"
          cy="25"
          r="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="90 150"
        />
      </svg>
    </span>
  );
}
