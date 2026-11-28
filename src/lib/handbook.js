import { useEffect, useState } from "react";
import { api } from "./api";

// Serverless hosts cap a request at ~4.5 MB, so the PDF travels in pieces.
const CHUNK_SIZE = 3 * 1024 * 1024;

/**
 * Uploads a handbook PDF: counts its pages (so the viewer can say "page 12
 * of 40"), sends it chunk by chunk, then makes it the live handbook.
 */
export async function uploadHandbook(file, { title, version }, onProgress = () => {}) {
  if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") throw new Error("Choose a PDF file");
  if (file.size > 25 * 1024 * 1024) throw new Error("The PDF must be under 25 MB");

  const bytes = await file.arrayBuffer();
  const { countPdfPages } = await import("../components/HandbookViewer");
  const pageCount = await countPdfPages(bytes.slice(0));

  const chunkCount = Math.ceil(file.size / CHUNK_SIZE);
  const { uploadId, details } = await api.startHandbookUpload({
    fileName: file.name,
    title,
    version,
    size: file.size,
    chunkCount,
    pageCount,
  });
  for (let i = 0; i < chunkCount; i++) {
    await api.uploadHandbookChunk(uploadId, i, file.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE));
    onProgress((i + 1) / chunkCount);
  }
  return api.completeHandbookUpload(uploadId, details);
}

/** Downloads the live handbook and returns a blob: URL for the viewer, or null while loading. */
export function useHandbookUrl(handbook) {
  const [state, setState] = useState({ url: null, error: null });
  const key = handbook?.uploadId;

  useEffect(() => {
    if (!key) return undefined;
    let cancelled = false;
    let url = null;
    (async () => {
      try {
        const parts = [];
        for (let i = 0; i < handbook.chunkCount; i++) parts.push(await api.getHandbookChunk(i));
        url = URL.createObjectURL(new Blob(parts, { type: "application/pdf" }));
        if (!cancelled) setState({ url, error: null });
      } catch (err) {
        if (!cancelled) setState({ url: null, error: err.message });
      }
    })();
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return key ? state : { url: null, error: null };
}
