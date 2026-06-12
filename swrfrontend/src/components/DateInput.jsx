import React, { forwardRef, useRef } from "react";

const DateInput = forwardRef(
  ({ register, name, disabled, ...props }, ref) => {
    const inputRef = useRef(null);

    const registerField = register(name);

    const setRefs = (el) => {
      inputRef.current = el;

      registerField.ref(el);

      // forwardRef support
      if (typeof ref === "function") ref(el);
      else if (ref) ref.current = el;
    };

    const handleClick = () => {
      if (inputRef.current?.showPicker) {
        inputRef.current.showPicker();
      }
    };

    return (
      <input
        {...registerField}
        ref={setRefs}  
        type="date"
        disabled={disabled}
        onClick={handleClick}
        style={{
          width: "100%",
          cursor: disabled ? "not-allowed" : "pointer",
        }}
        {...props}
      />
    );
  }
);

export default DateInput;