import ReactModal from "react-modal";
import { X } from "lucide-react";
import styles from "./AppModal.module.css";

const SIZE_CLASS_NAMES = {
  small: styles.small,
  medium: styles.medium,
  large: styles.large,
};

const hasRenderableContent = (content) =>
  content !== null && content !== undefined;

const AppModal = ({
  isOpen,
  onRequestClose,
  onAfterOpen,
  title,
  titleId,
  size = "medium",
  children,
  footer,
}) => {
  const sizeClassName =
    SIZE_CLASS_NAMES[size] ?? SIZE_CLASS_NAMES.medium;

  return (
    <ReactModal
      isOpen={isOpen}
      onRequestClose={onRequestClose}
      onAfterOpen={onAfterOpen}
      className={`${styles.content} ${sizeClassName}`}
      overlayClassName={styles.overlay}
      bodyOpenClassName={styles.bodyOpen}
      role="dialog"
      aria={{ labelledby: titleId }}
      shouldCloseOnEsc
      shouldCloseOnOverlayClick
      shouldFocusAfterRender
      shouldReturnFocusAfterClose
      preventScroll
    >
      <header className={styles.header}>
        <h2 id={titleId}>{title}</h2>

        <button
          type="button"
          className={styles.closeButton}
          onClick={onRequestClose}
          aria-label={`Close ${title}`}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      <div className={styles.body}>{children}</div>

      {hasRenderableContent(footer) ? (
        <footer className={styles.footer}>{footer}</footer>
      ) : null}
    </ReactModal>
  );
};

export default AppModal;