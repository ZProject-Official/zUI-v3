import { useEffect, useRef, useState, type FC } from "react";
import type { ComponentProps } from "../base/base";
import "./searchbar.scss";

interface SearchBarProps extends ComponentProps {
  isFocused: boolean;
  isSelected: boolean;
  onCancel: () => void;
  onSubmit: (value: string) => void;
}

const SearchBar: FC<SearchBarProps> = ({
  value: externalValue = "",
  placeholder,
  theme,
  isFocused,
  isSelected,
  onCancel,
  onSubmit,
}) => {
  const [value, setValue] = useState(externalValue);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isFocused) setValue(externalValue);
  }, [externalValue, isFocused]);

  useEffect(() => {
    if (isFocused) inputRef.current?.focus();
    else inputRef.current?.blur();
  }, [isFocused]);

  return (
    <div
      className={`menu_searchbar${isSelected || isFocused ? " menu_searchbar_selected" : ""}`}
      style={{
        color: theme.colors.items.label,
        fontFamily: "var(--custom-menu-font, sans-serif)",
        borderRadius: `${theme.gap ? theme.corner_radius : 0}em`,
        background: theme.gap ? theme.colors.secondary : "none",
      }}
    >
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
      <svg viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path
          d="M13.5 13.5L21 21M15.5 8.5C15.5 12.366 12.366 15.5 8.5 15.5C4.63401 15.5 1.5 12.366 1.5 8.5C1.5 4.63401 4.63401 1.5 8.5 1.5C12.366 1.5 15.5 4.63401 15.5 8.5Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

export default SearchBar;
