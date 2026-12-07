const BRANDING_SUFFIX = "-debi-sakti";

export type WatermarkPlacement = {
  x: number;
  y: number;
  width: number;
  height: number;
  padding: number;
};

export function calculateWatermarkPlacement(
  frameWidth: number,
  frameHeight: number,
  markWidth: number,
  markHeight: number,
): WatermarkPlacement {
  const shortestSide = Math.min(frameWidth, frameHeight);
  const targetLongestSide = shortestSide * 0.115;
  const scale = targetLongestSide / Math.max(markWidth, markHeight);
  const width = markWidth * scale;
  const height = markHeight * scale;
  const padding = shortestSide * 0.026;

  return {
    x: frameWidth - width - padding,
    y: frameHeight - height - padding,
    width,
    height,
    padding,
  };
}

function brandedFilename(filename: string, extension: string) {
  const withoutExtension = filename.replace(/\.[^.]+$/, "");
  return `${withoutExtension || "satsang-media"}${BRANDING_SUFFIX}.${extension}`;
}

function loadBrandMark() {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The official DEBI SAKTI monogram could not be loaded."));
    const basePath = typeof import.meta.env === "undefined" ? "/" : import.meta.env.BASE_URL;
    image.src = `${basePath}brand/debi-sakti-monogram.png`;
  });
}

function drawBrandMark(
  context: CanvasRenderingContext2D,
  mark: HTMLImageElement,
  frameWidth: number,
  frameHeight: number,
) {
  const placement = calculateWatermarkPlacement(frameWidth, frameHeight, mark.naturalWidth, mark.naturalHeight);
  context.save();
  context.globalAlpha = 0.84;
  context.shadowColor = "rgba(30, 12, 22, 0.4)";
  context.shadowBlur = Math.max(2, Math.min(12, placement.padding * 0.65));
  context.shadowOffsetY = 1;
  context.drawImage(mark, placement.x, placement.y, placement.width, placement.height);
  context.restore();
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error("The branded media copy could not be created."));
    }, type);
  });
}

function containsChunk(bytes: Uint8Array, chunk: string) {
  const needle = new TextEncoder().encode(chunk);
  return bytes.some((byte, index) => needle.every((value, offset) => bytes[index + offset] === value));
}

async function rejectAnimatedImageFormats(source: Blob) {
  if (source.type === "image/gif") {
    throw new Error("Animated GIF export is not supported yet; the original was not shared or downloaded.");
  }

  if (source.type === "image/webp" || source.type === "image/avif") {
    const bytes = new Uint8Array(await source.slice(0, 1024 * 1024).arrayBuffer());
    const animatedChunk = source.type === "image/webp" ? "ANIM" : "avis";
    if (containsChunk(bytes, animatedChunk)) {
      throw new Error("Animated image export is not supported yet; the original was not shared or downloaded.");
    }
  }
}

async function watermarkImage(source: Blob, filename: string) {
  await rejectAnimatedImageFormats(source);
  const bitmap = await createImageBitmap(source);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("Image export is not available in this browser.");
  }

  try {
    context.drawImage(bitmap, 0, 0);
    const mark = await loadBrandMark();
    drawBrandMark(context, mark, canvas.width, canvas.height);
    const brandedBlob = await canvasToBlob(canvas, "image/png");
    return new File([brandedBlob], brandedFilename(filename, "png"), {
      type: "image/png",
      lastModified: Date.now(),
    });
  } finally {
    bitmap.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}

function supportedVideoMimeType() {
  if (typeof MediaRecorder === "undefined") return null;
  return [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ].find(type => MediaRecorder.isTypeSupported(type)) ?? null;
}

async function watermarkVideo(source: Blob, filename: string) {
  const mimeType = supportedVideoMimeType();
  if (!mimeType || typeof HTMLMediaElement === "undefined") {
    throw new Error("Watermarked video export is not supported in this browser. The original was not shared or downloaded.");
  }

  const video = document.createElement("video");
  const sourceUrl = URL.createObjectURL(source);
  video.preload = "auto";
  video.playsInline = true;
  video.muted = false;
  video.src = sourceUrl;

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("This video could not be opened for watermarking."));
    });

    if (!video.videoWidth || !video.videoHeight) {
      throw new Error("This video has no usable picture frames.");
    }

    const mark = await loadBrandMark();
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    const captureStream = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream;
    if (!context || !captureStream || typeof canvas.captureStream !== "function") {
      throw new Error("Watermarked video export is not supported in this browser. The original was not shared or downloaded.");
    }

    const videoStream = canvas.captureStream(30);
    const sourceStream = captureStream.call(video);
    for (const audioTrack of sourceStream.getAudioTracks()) {
      videoStream.addTrack(audioTrack);
    }

    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(videoStream, { mimeType });
    const recorded = new Promise<Blob>((resolve, reject) => {
      recorder.ondataavailable = event => {
        if (event.data.size) chunks.push(event.data);
      };
      recorder.onerror = () => reject(new Error("The branded video copy could not be recorded."));
      recorder.onstop = () => {
        const output = new Blob(chunks, { type: mimeType });
        if (output.size) resolve(output);
        else reject(new Error("The branded video copy was empty."));
      };
      video.onended = () => {
        if (recorder.state !== "inactive") recorder.stop();
      };
    });

    let animationFrame = 0;
    const paintFrame = () => {
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        drawBrandMark(context, mark, canvas.width, canvas.height);
      }
      if (!video.ended && recorder.state !== "inactive") {
        animationFrame = window.requestAnimationFrame(paintFrame);
      }
    };

    recorder.start(250);
    animationFrame = window.requestAnimationFrame(paintFrame);
    try {
      await video.play();
    } catch {
      recorder.stop();
      throw new Error("This browser could not play the video for watermarking. The original was not shared or downloaded.");
    }

    try {
      const brandedBlob = await recorded;
      return new File([brandedBlob], brandedFilename(filename, "webm"), {
        type: mimeType,
        lastModified: Date.now(),
      });
    } finally {
      window.cancelAnimationFrame(animationFrame);
      for (const track of videoStream.getTracks()) track.stop();
      for (const track of sourceStream.getTracks()) track.stop();
      canvas.width = 0;
      canvas.height = 0;
    }
  } finally {
    video.pause();
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(sourceUrl);
  }
}

export async function createWatermarkedCommunityMedia(source: Blob, filename: string) {
  let media = source;
  let mediaType = source.type.split(";")[0].trim().toLowerCase();
  if (!mediaType || mediaType === "application/octet-stream") {
    const extension = filename.split(".").at(-1)?.toLowerCase();
    const inferredType = extension === "jpg" || extension === "jpeg" ? "image/jpeg"
      : extension === "png" ? "image/png"
        : extension === "webp" ? "image/webp"
          : extension === "gif" ? "image/gif"
            : extension === "avif" ? "image/avif"
              : extension === "mp4" || extension === "m4v" ? "video/mp4"
                : extension === "webm" ? "video/webm"
                  : extension === "mov" ? "video/quicktime"
                    : null;
    if (inferredType) {
      mediaType = inferredType;
      media = source.slice(0, source.size, inferredType);
    }
  }

  if (mediaType.startsWith("image/")) return watermarkImage(media, filename);
  if (mediaType.startsWith("video/")) return watermarkVideo(media, filename);
  throw new Error("Only image and video media can be watermarked for sharing.");
}

export async function fetchAndWatermarkCommunityMedia(url: string, filename: string) {
  const response = await fetch(url, {
    mode: "cors",
    credentials: "same-origin",
    referrerPolicy: "no-referrer",
  });
  if (!response.ok) throw new Error("Media source did not allow an export.");
  const blob = await response.blob();
  if (!blob.size) throw new Error("The media source returned an empty file.");
  return createWatermarkedCommunityMedia(blob, filename);
}
