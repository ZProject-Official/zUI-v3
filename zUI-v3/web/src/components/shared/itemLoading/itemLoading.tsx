import type { FC } from "react";
import "./itemLoading.scss";

const ItemLoading: FC<{ loading?: boolean; color: string }> = ({ loading, color }) => {
  if (!loading) return null;

  return (
    <span className="item_loading_slot" aria-hidden="true">
      <span className="item_loading_spinner" style={{ color }} />
    </span>
  );
};

export default ItemLoading;
