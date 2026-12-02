/* eslint-disable @next/next/no-img-element */
import type { ImgHTMLAttributes } from "react";

/** Photos libres de droits Pexels (licence Pexels : usage commercial gratuit, sans attribution obligatoire). */
export function pexels(id: number, w = 1600) {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;
}

export const PHOTOS = {
  yaounde: 17290989,
  yaoundeArena: 17290973,
  solarFarm: 6996421,
  solarTower: 37684097,
  substation: 33915172,
  circuit: 39712866,
  technician: 34526423,
  codingLab: 30879378,
  lagosOffice: 30690402,
  womenOffice: 3869650,
  droneCrops: 34182367,
  droneNairobi: 29293708,
  laptopYellow: 9432954,
  callCenter: 7689758,
} as const;

interface PhotoProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "id"> {
  id: number;
  alt: string;
  priority?: boolean;
}

export function Photo({ id, alt, priority = false, className = "", sizes = "(min-width: 1024px) 50vw, 100vw", ...rest }: PhotoProps) {
  return (
    <img
      src={pexels(id, 1600)}
      srcSet={`${pexels(id, 800)} 800w, ${pexels(id, 1600)} 1600w, ${pexels(id, 2400)} 2400w`}
      sizes={sizes}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={`h-full w-full object-cover ${className}`}
      {...rest}
    />
  );
}
