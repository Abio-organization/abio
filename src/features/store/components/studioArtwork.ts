import { apiClient } from "@/shared/lib/api-client";
import { requireUploadedImage, validateImage } from "@/shared/lib/image-upload";

export type Position = { x: number; y: number };
export type Artwork = { src: string; label: string; initial: Position };
export const centre: Position = { x: 50, y: 50 };

export const cardRatio = 1.586;
export const tilt = -7;
export function positionStyle(p: Position) {
  return p.x + "% " + p.y + "%";
}
const clamp = (n: number) => Math.max(0, Math.min(100, n));

/** Source pixels shown by object-fit: cover, before rotating the card. */
export function cropRect(w: number, h: number, at: Position) {
  const width = Math.min(w, h * cardRatio);
  const height = Math.min(h, w / cardRatio);
  return {
    left: ((w - width) * at.x) / 100,
    top: ((h - height) * at.y) / 100,
    width,
    height,
  };
}

export function pan(
  start: Position,
  dx: number,
  dy: number,
  overflow: Position,
): Position {
  const a = (-tilt * Math.PI) / 180;
  const x = dx * Math.cos(a) - dy * Math.sin(a);
  const y = dx * Math.sin(a) + dy * Math.cos(a);
  return {
    x: overflow.x > 0.5 ? clamp(start.x - (100 * x) / overflow.x) : start.x,
    y: overflow.y > 0.5 ? clamp(start.y - (100 * y) / overflow.y) : start.y,
  };
}

// One set of vector marks for both the screen and the print image.
// The viewBox is the flat card, so the two marks stay clear of the trimmed edge.
function marks(colour: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1586" height="1000" viewBox="0 0 1586 1000">
    <g fill="none" stroke="${colour}" stroke-linecap="round">
      <g transform="translate(98 98) scale(2.5)" stroke-width="4.2">
        <circle cx="6" cy="26" r="2.3" stroke="none" fill="${colour}"/>
        <path d="M15 18Q21 26 15 34M24 10Q36 26 24 42M33 3Q51 26 33 49"/>
      </g>
      <g transform="translate(1369 760)">
        <rect x="1.6" y="1.6" width="116" height="139" stroke-width="3.2"/>
        <path d="M23 115L55 29H64L96 115M33 89H86" stroke-width="8" stroke-linecap="butt" stroke-linejoin="round"/>
      </g>
    </g>
  </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

export const whiteMarks = marks("#ffffff");
export const darkMarks = marks("#101010");

export async function decodeImage(src: string) {
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
  } catch {
    throw new Error("This image could not be opened. Try a different file.");
  }
  if (!image.naturalWidth || !image.naturalHeight)
    throw new Error("Select an image with a valid size.");
  return image;
}

export async function prepareArtwork(file: File): Promise<Artwork> {
  validateImage(file);
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error("Choose a PNG, JPG or WebP image.");
  const src = URL.createObjectURL(file);
  try {
    await decodeImage(src);
    return { src, label: file.name, initial: centre };
  } catch (e) {
    URL.revokeObjectURL(src);
    throw e;
  }
}

function encode(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error("Unable to prepare the artwork.")),
      "image/jpeg",
      quality,
    ),
  );
}

/** Upload only a confirmed design. Never send the temporary local image URL. */
export async function uploadDesign(src: string, at: Position, finish: string) {
  const [image, overlay] = await Promise.all([
    decodeImage(src),
    decodeImage(whiteMarks),
  ]);
  const { left, top, width, height } = cropRect(
    image.naturalWidth,
    image.naturalHeight,
    at,
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.min(2560, Math.max(1586, Math.round(width)));
  canvas.height = Math.round(canvas.width / cardRatio);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to prepare the artwork on this device.");
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = finish;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(
    image,
    left,
    top,
    width,
    height,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  ctx.shadowColor = "rgba(0,0,0,.8)";
  ctx.shadowBlur = canvas.width * 0.005;
  ctx.shadowOffsetY = canvas.width * 0.0015;
  ctx.drawImage(overlay, 0, 0, canvas.width, canvas.height);
  let blob = await encode(canvas, 0.97);
  if (blob.size > 5 * 1024 * 1024) blob = await encode(canvas, 0.88);
  const file = new File([blob], "acard.jpg", { type: blob.type });
  validateImage(file);
  const body = new FormData();
  body.append("artwork", file);
  const { data } = await apiClient.post("/cart/artwork", body);
  return requireUploadedImage(data.data.url);
}
