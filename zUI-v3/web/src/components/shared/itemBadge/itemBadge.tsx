import type { CSSProperties, FC } from "react";
import type { IconType } from "react-icons";
import {
  FaArrowLeft, FaArrowRight, FaBell, FaBolt, FaCar, FaCheck,
  FaCircleExclamation, FaCircleInfo, FaCircleQuestion, FaCoins, FaCrown,
  FaDollarSign, FaEnvelope, FaEye, FaGear, FaGift, FaHeart, FaHouse,
  FaKey, FaLink, FaLocationDot, FaLock, FaPen, FaPlus, FaShield, FaStar,
  FaTrash, FaUnlock, FaUser, FaUsers, FaXmark,
} from "react-icons/fa6";
import {
  MdInventory2, MdOutlineDirectionsCar, MdOutlinePalette, MdOutlineSpeed,
} from "react-icons/md";

import "./itemBadge.scss";

const iconRegistry: Record<string, IconType> = {
  FaArrowLeft, FaArrowRight, FaBell, FaBolt, FaCar, FaCheck,
  FaCircleExclamation, FaCircleInfo, FaCircleQuestion, FaCoins, FaCrown,
  FaDollarSign, FaEnvelope, FaEye, FaGear, FaGift, FaHeart, FaHouse,
  FaKey, FaLink, FaLocationDot, FaLock, FaPen, FaPlus, FaShield, FaStar,
  FaTrash, FaUnlock, FaUser, FaUsers, FaXmark,
  MdInventory2, MdOutlineDirectionsCar, MdOutlinePalette, MdOutlineSpeed,
};

const isImageSource = (value: string) =>
  /^(https?:|data:|blob:|nui:|file:)/i.test(value) ||
  value.startsWith("/") ||
  value.startsWith("./") ||
  value.startsWith("../");

interface ItemBadgeProps {
  value?: string;
  color?: string;
  className?: string;
}

const ItemBadge: FC<ItemBadgeProps> = ({ value, color, className = "" }) => {
  if (!value) return null;

  if (isImageSource(value)) {
    return (
      <img
        className={`item_badge ${className}`.trim()}
        src={value}
        alt=""
        draggable={false}
        aria-hidden="true"
      />
    );
  }

  const Icon = iconRegistry[value];
  if (!Icon) return null;

  return (
    <Icon
      className={`item_badge item_badge_icon ${className}`.trim()}
      style={{ color } as CSSProperties}
      aria-hidden="true"
    />
  );
};

export default ItemBadge;
