import { splitChapter, splitPdf, type LocalBook } from "./books";

function xml(text: string): Document {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error("无法读取这本书，请检查文件是否完整或受保护");
  return doc;
}
function resolvePath(base: string, href: string): string {
  return decodeURIComponent(new URL(href.split("#")[0] ?? "", `https://book.invalid/${base}`).pathname.slice(1));
}

async function epub(data: Uint8Array) {
  const { unzipSync, strFromU8 } = await import("fflate");
  // Only extract book text/metadata, never execute scripts or load remote images.
  const files = unzipSync(data, { filter: (entry) => /\.(xml|opf|xhtml|html|htm|ncx)$/i.test(entry.name) });
  const read = (path: string) => {
    const bytes = files[path];
    if (!bytes) throw new Error("无法读取这本书，请检查文件是否完整或受保护");
    return strFromU8(bytes);
  };
  const root = xml(read("META-INF/container.xml")).getElementsByTagName("rootfile")[0]?.getAttribute("full-path");
  if (!root) throw new Error("无法读取这本书，请检查文件是否完整或受保护");
  const pkg = xml(read(root));
  const items = new Map(Array.from(pkg.getElementsByTagName("item")).map((item) => [item.getAttribute("id"), item]));
  const labels = new Map<string, string>();
  const nav = Array.from(items.values()).find((item) => item.getAttribute("properties")?.split(" ").includes("nav"));
  const navHref = nav?.getAttribute("href");
  if (navHref) {
    const path = resolvePath(root, navHref);
    const doc = new DOMParser().parseFromString(read(path), "text/html");
    doc.querySelectorAll("nav a[href]").forEach((link) => {
      const target = resolvePath(path, link.getAttribute("href") ?? "");
      if (!labels.has(target)) labels.set(target, link.textContent?.trim() ?? "");
    });
  }
  const units = [];
  for (const ref of Array.from(pkg.getElementsByTagName("itemref"))) {
    if (ref.getAttribute("linear") === "no") continue;
    const item = items.get(ref.getAttribute("idref"));
    const href = item?.getAttribute("href");
    if (!href || item?.getAttribute("properties")?.includes("nav")) continue;
    const path = resolvePath(root, href);
    const doc = new DOMParser().parseFromString(read(path), "text/html");
    doc.querySelectorAll("script,style,iframe,object,nav").forEach((el) => el.remove());
    const title = labels.get(path) || doc.querySelector("h1,h2,h3,title")?.textContent?.trim() || path.split("/").at(-1) || "";
    doc.querySelectorAll("p,div,section,h1,h2,h3,h4,li,br").forEach((el) => el.append(doc.createTextNode("\n\n")));
    const text = doc.body.textContent?.replace(/[ \t]+/g, " ").replace(/\n\s*\n/g, "\n\n").trim() ?? "";
    units.push(...splitChapter(title, text));
  }
  return { title: pkg.getElementsByTagNameNS("*", "title")[0]?.textContent?.trim() ?? "", units, basis: "epub-sections" as const, blankPages: 0 };
}

async function pdf(data: Uint8Array, progress: (page: number, total: number) => void) {
  const pdfjs = await import("pdfjs-dist");
  const { default: worker } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const task = pdfjs.getDocument({ data, useSystemFonts: true });
  const doc = await task.promise;
  try {
    const pages: string[] = [];
    let blankPages = 0;
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      let text = "";
      for (const item of content.items) if ("str" in item) text += item.str + (item.hasEOL ? "\n" : " ");
      pages.push(text.trim());
      if (!text.trim()) blankPages++;
      page.cleanup();
      progress(i, doc.numPages);
    }
    const chapters: { title: string; start: number }[] = [];
    // Top-level bookmarks are the book's own chapter boundaries; no invented headings.
    for (const item of await doc.getOutline() ?? []) {
      try {
        const dest = typeof item.dest === "string" ? await doc.getDestination(item.dest) : item.dest;
        const target = dest?.[0];
        if (target === undefined) continue;
        const index = typeof target === "number" ? target : await doc.getPageIndex(target);
        chapters.push({ title: item.title, start: index + 1 });
      } catch { /* Broken bookmark: page-based fallback remains available. */ }
    }
    const metadata = await doc.getMetadata();
    const info = metadata.info as Record<string, unknown>;
    return { title: typeof info['Title'] === "string" ? info['Title'] : "", units: splitPdf(pages, chapters), basis: chapters.length ? "pdf-bookmarks" as const : "pdf-pages" as const, blankPages };
  } finally { await task.destroy(); }
}

export async function importBook(file: File, day: string, progress: (page: number, total: number) => void): Promise<LocalBook> {
  const extension = file.name.split(".").at(-1)?.toLowerCase();
  if (extension !== "epub" && extension !== "pdf") throw new Error("请选择 EPUB 或 PDF 文件");
  const buffer = await file.arrayBuffer();
  const hash = await crypto.subtle.digest("SHA-256", buffer);
  const id = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
  const content = extension === "epub" ? await epub(new Uint8Array(buffer)) : await pdf(new Uint8Array(buffer), progress);
  if (!content.units.some((u) => u.text.trim())) throw new Error("这本书没有可提取文字，可能是扫描版或受保护文件；本版不支持 OCR 或解密");
  return { ...content, title: content.title || file.name.replace(/\.(epub|pdf)$/i, ""), id, format: extension, current: 0, day };
}