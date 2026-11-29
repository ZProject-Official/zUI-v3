import type { FC } from "react";
import Base, { type ComponentProps } from "../base/base";
import "./accordion.scss";

const Accordion: FC<ComponentProps> = (props) => (
  <Base
    {...props}
    properties={props.properties ?? { IsDisabled: false }}
    rightComponent={
      <svg
        className={`menu_accordion_chevron${props.expanded ? " expanded" : ""}`}
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
      >
        <path d="m6 8 4 4 4-4" />
      </svg>
    }
  />
);

export default Accordion;
