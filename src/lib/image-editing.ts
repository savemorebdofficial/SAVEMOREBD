export type PhotoContext = "post" | "offer" | "card" | "avatar";
export type PixelCrop = { x: number; y: number; width: number; height: number };

export function photoAspect(context: PhotoContext) {
  return context === "offer" ? 16 / 9 : context === "card" ? 1.6 : 1;
}

export function photoOutput(context: PhotoContext, aspect = photoAspect(context)) {
  const width = context === "avatar" ? 800 : 1500;
  return { width, height: Math.round(width / aspect) };
}

export async function cropPhoto(url: string, crop: PixelCrop, rotation: number, context: PhotoContext, aspect: number) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const radians = rotation * Math.PI / 180;
  const rotated = document.createElement("canvas");
  rotated.width = Math.round(Math.abs(Math.cos(radians) * image.naturalWidth) + Math.abs(Math.sin(radians) * image.naturalHeight));
  rotated.height = Math.round(Math.abs(Math.sin(radians) * image.naturalWidth) + Math.abs(Math.cos(radians) * image.naturalHeight));
  const ctx = rotated.getContext("2d");
  if (!ctx) throw new Error("Photo editing is unavailable in this browser");
  ctx.translate(rotated.width / 2, rotated.height / 2);
  ctx.rotate(radians);
  ctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
  const canvas = document.createElement("canvas");
  const size = photoOutput(context, aspect);
  canvas.width = size.width;
  canvas.height = size.height;
  const output = canvas.getContext("2d");
  if (!output) throw new Error("Photo editing is unavailable in this browser");
  output.drawImage(rotated, crop.x, crop.y, crop.width, crop.height, 0, 0, size.width, size.height);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => b ? resolve(b) : reject(new Error("Could not save this photo")), "image/png"));
  return new File([blob], "adjusted-photo.png", { type: "image/png" });
}