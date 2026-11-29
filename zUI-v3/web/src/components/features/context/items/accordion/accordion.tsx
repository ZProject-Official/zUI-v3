import type { FC } from "react";
import ContextBase, { type ContextComponentProps } from "../base/base";
import "./accordion.scss";

const ContextAccordion: FC<ContextComponentProps> = (props) => (
  <ContextBase
    {...props}
    properties={{ IsDisabled: false, ...props.properties }}
    rightComponent={
      <svg
        className={`context_accordion_chevron${props.expanded ? " expanded" : ""}`}
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
      >
        <path d="m6 8 4 4 4-4" />
      </svg>
    }
  />
);

export default ContextAccordion;
