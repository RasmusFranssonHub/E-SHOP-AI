"use client";

import Image from "next/image";
import { useState } from "react";
import amberWoods from "../../docs/images/AmberWoods-pr-pic.png";
import calmEvening from "../../docs/images/CalmEvening-pr-pic.png";
import softMorning from "../../docs/images/SoftMorning-pr-pic.png";
import vanillaGlow from "../../docs/images/VanillaGlow-pr-pic.png";

const photos = new Map([
  ["amberwoods", amberWoods],
  ["calmevening", calmEvening],
  ["softmorning", softMorning],
  ["vanillaglow", vanillaGlow],
]);

export default function ProductThumbnail({ name, imageUrl }: { name: string; imageUrl: string }) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const photo = photos.get(name.toLowerCase().replace(/[^a-z0-9]/g, ""));

  if (photo) return <Image src={photo} alt="" width={100} height={80} />;
  if (!imageUrl || failedUrl === imageUrl) {
    return <span aria-hidden="true" className="orders-thumbnail-placeholder" />;
  }

  /* eslint-disable-next-line @next/next/no-img-element */
  return <img src={imageUrl} alt="" width={100} height={80} onError={() => setFailedUrl(imageUrl)} />;
}
