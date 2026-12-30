import type { PageText } from "./chunker";

/**
 * Extracts text from a PDF entirely in the browser.
 * The file never leaves the user's machine — only the extracted text
 * is sent to our API. No storage costs, no upload wait, better privacy.
 */
export async function extractPdfText(
  file: File,
  onPage?: (page: number, total: number) => void
): Promise<PageText[]> {
  const pdfjs = await import("pdfjs-dist");

  // pdf.js does its heavy lifting in a Web Worker. The bundler ships it with
  // the app, so it always matches the installed version and needs no CDN.
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();

  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const doc = await task.promise;
    const pages: PageText[] = [];

    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();

      // Rebuild text: items are fragments; hasEOL marks visual line ends.
      // We separate lines with blank lines so the chunker treats each line
      // as a unit — chunks then never cut mid-line.
      let text = "";
      for (const item of content.items) {
        if (!("str" in item)) continue; // skip marked-content markers
        text += item.str;
        if (item.hasEOL) text += "\n\n";
      }
      pages.push({ page: i, text: text.replace(/[ \t]+/g, " ").trim() });
      page.cleanup();
      onPage?.(i, doc.numPages);
    }
    return pages;
  } catch (e) {
    const name = e instanceof Error ? e.name : "";
    if (name === "PasswordException") {
      throw new Error("This PDF is password-protected. Save a copy without the password and try again.");
    }
    if (name === "InvalidPDFException") {
      throw new Error("This PDF is damaged or incomplete, so it can't be read. Try exporting it again.");
    }
    throw e;
  } finally {
    await task.destroy(); // frees the worker and the document's memory
  }
}
