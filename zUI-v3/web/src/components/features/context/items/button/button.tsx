import type { FC } from "react";

import type { ContextComponentProps } from "../base/base";
import ContextBase from "../base/base";

const ContextButton: FC<ContextComponentProps> = (props) => {
  const properties = {
    IsDisabled: false,
    RightLabel: "",
    RightBadge: "",
    LeftBadge: "",
    ...props.properties,
  };

  return <ContextBase {...props} properties={properties} />;
};

export default ContextButton;
