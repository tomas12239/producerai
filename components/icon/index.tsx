"use client";

import type { IconType } from "react-icons";
import {
  RiArrowRightLine,
  RiArrowRightSLine,
  RiAwardLine,
  RiBankCardLine,
  RiCameraLine,
  RiChatSmile2Line,
  RiCheckboxCircleFill,
  RiEditLine,
  RiEyeLine,
  RiFlashlightLine,
  RiGalleryLine,
  RiImageLine,
  RiOrderPlayLine,
  RiPaletteLine,
  RiRefreshLine,
  RiSparkling2Line,
  RiSparklingFill,
  RiSparklingLine,
  RiStackLine,
  RiTimeLine,
  RiVipCrownLine,
} from "react-icons/ri";

const iconComponents: Record<string, IconType> = {
  RiArrowRightLine,
  RiArrowRightSLine,
  RiAwardLine,
  RiBankCardLine,
  RiCameraLine,
  RiChatSmile2Line,
  RiCheckboxCircleFill,
  RiEditLine,
  RiEyeLine,
  RiFlashlightLine,
  RiGalleryLine,
  RiImageLine,
  RiOrderPlayLine,
  RiPaletteLine,
  RiRefreshLine,
  RiSparkling2Line,
  RiSparklingFill,
  RiSparklingLine,
  RiStackLine,
  RiTimeLine,
  RiVipCrownLine,
};

export default function Icon({
  name,
  className,
  onClick,
}: {
  name: string;
  className?: string;
  onClick?: () => void;
}) {
  const IconComponent = iconComponents[name];
  if (!IconComponent) return null;

  return (
    <IconComponent
      className={className}
      onClick={onClick}
      style={{ cursor: onClick ? "pointer" : "default" }}
    />
  );
}
