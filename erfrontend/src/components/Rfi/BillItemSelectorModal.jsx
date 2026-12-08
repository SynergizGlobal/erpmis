import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ListChecks, X } from "lucide-react";
import BillItemSelector from "./BillItemSelector";
import styles from "./BillItemSelectorModal.module.css";

const FOCUSABLE_SELECTOR =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

  const BillItemSelectorModal = ({
    rowContext,
    disabled = false,
    schedules = [],
    loading = false,
    selectedItems = [],
    onToggle,
    onClose,
  }) => {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  
  const [changed, setChanged] = useState(false);

  const handleToggle = (item) => {
    setChanged(true);
    onToggle?.(item);
  };

  useEffect(() => {
    const triggerElement = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    // Existing keyboard handler

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusableElements = Array.from(
        dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
      );

      if (!focusableElements.length) return;

      const firstElement = focusableElements[0];
      const lastElement =
        focusableElements[focusableElements.length - 1];

      if (
        event.shiftKey &&
        document.activeElement === firstElement
      ) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === lastElement
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      triggerElement?.focus?.();
    };
  }, [onClose]);

  const selectedItem = selectedItems[0];

  return createPortal(
    <div
      className={styles.modalOverlay}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className={styles.modalDialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bill-selector-title"
        aria-describedby="bill-selector-context"
      >
        <header className={styles.modalHeader}>
          <div className={styles.titleGroup}>
            <span className={styles.titleIcon} aria-hidden="true">
              <ListChecks size={20} />
            </span>

            <div>
              <h2 id="bill-selector-title">
                Select bill item
              </h2>

              <p id="bill-selector-context">
                {rowContext}
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Close bill item selector"
            title="Close"
          >
            <X size={19} aria-hidden="true" />
          </button>
        </header>

        <div className={styles.modalBody}>
		<BillItemSelector
		  disabled={disabled}
		  schedules={schedules}
		  loading={loading}
		  selectedItems={selectedItems}
		  onToggle={handleToggle}
		/>
        </div>

        <footer className={styles.modalFooter}>
          <span className={styles.selectionSummary}>
            {selectedItem
              ? `Selected item: ${selectedItem.code}. Selection updates immediately.`
              : "No bill item selected. Selection updates immediately."}
          </span>

		  <button
		    type="button"
		    className={styles.closeAction}
		    onClick={onClose}
		  >
		    {changed ? "Done" : "Close"}
		  </button>
        </footer>
      </div>
    </div>,
    document.body
  );
};

export default BillItemSelectorModal;