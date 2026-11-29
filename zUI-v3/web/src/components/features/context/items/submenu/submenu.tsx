import type { FC } from "react";

import ContextBase, { type ContextComponentProps } from "../base/base";

const ContextSubmenu: FC<ContextComponentProps> = (props) => {
  const properties = {
    IsDisabled: false,
    RightLabel: "→",
    RightBadge: "",
    LeftBadge: "",
    ...props.properties,
  };

  return <ContextBase {...props} properties={properties} />;
};

export default ContextSubmenu;
