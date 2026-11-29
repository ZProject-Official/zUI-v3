import { useEffect, useRef, useState, type FC } from "react";
import Base, { type ComponentProps } from "../base/base";
import "./textarea.scss";

interface TextAreaProps extends ComponentProps {
  isFocused: boolean;
  onCancel: () => void;
  onSubmit: (value: string) => void;
}

const TextArea: FC<TextAreaProps> = ({
  value: externalValue = "",
  placeholder,
  isFocused,
  onCancel,
  onSubmit,
  ...props
}) => {
  const [value, setValue] = useState(externalValue);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const properties = {
    IsDisabled: false,
    RightLabel: "",
    RightBadge: "",
    LeftBadge: "",
    ...props.properties,
  };

  useEffect(() => {
    if (!isFocused) setValue(externalValue);
  }, [externalValue, isFocused]);

  useEffect(() => {
    if (isFocused) {
      inputRef.current?.focus();
      inputRef.current?.select();
    } else {
      inputRef.current?.blur();
    }
  }, [isFocused]);

  return (
    <Base
      {...props}
      value={externalValue}
      properties={properties}
      rightComponentWidth="45%"
      rightComponent={
        <div className={`menu_textarea${isFocused ? " menu_textarea_focused" : ""}`}>
          <input
            ref={inputRef}
            type="text"
            value={value}
            placeholder={placeholder}
            readOnly={!isFocused}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              event.stopPropagation();
              if (event.key === "Enter") {
                event.preventDefault();
                onSubmit(value);
              } else if (event.key === "Escape") {
                event.preventDefault();
                setValue(externalValue);
                onCancel();
              }
            }}
          />
        </div>
      }
    />
  );
};

export default TextArea;
