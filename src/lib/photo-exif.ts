function positive(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

// Accept a bounded local header only. Do not forward arbitrary file metadata to the HTML.
export async function readPhotoExif(header: Buffer) {
  try {
    const { default: exifr } = await import("exifr");
    const tags: Record<string, unknown> | undefined = await exifr.parse(header, {
      gps: false,
      pick: ["Model", "LensModel", "ExposureTime", "FNumber", "ISO", "FocalLength"]
    });
    if (!tags) return;
    const { Model, LensModel, FocalLength, ExposureTime, FNumber, ISO } = tags;
    const exposure = [
      positive(FocalLength) && FocalLength + " mm",
      positive(FNumber) && "ƒ/" + FNumber,
      positive(ExposureTime) && (ExposureTime < 1 && Number.isInteger(1 / ExposureTime) ? "1/" + (1 / ExposureTime) : ExposureTime) + " s",
      positive(ISO) && "ISO " + ISO
    ].filter(Boolean).join(" · ");
    return {
      camera: typeof Model === "string" ? Model.trim() : undefined,
      lens: typeof LensModel === "string" ? LensModel.trim() : undefined,
      exposure: exposure || undefined
    };
  } catch {
    // A malformed or missing EXIF segment must not hide a usable photo.
  }
}
