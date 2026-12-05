import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { BookOpen, Upload, Download, RotateCcw, ChevronLeft, ChevronRight, Volume2, Square, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BOOKS_KEY, mergeLibrary, openBook, readingDay, validateLibrary, type BookLibrary } from "@/lib/evening/books";
import { tr } from "@/lib/evening/i18n";

const EMPTY: BookLibrary = { v: 1, books: [], activeId: "" };

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function DailyBook() {
  const [library, setLibrary] = useState<BookLibrary>(EMPTY);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [preview, setPreview] = useState<number | null>(null);
  const [tts, setTts] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const upload = useRef<HTMLInputElement>(null);
  const restore = useRef<HTMLInputElement>(null);
  const speechId = useRef(0);
  const mounted = useRef(true);
  const book = library.books.find((b) => b.id === library.activeId);
  const index = preview ?? book?.current ?? 0;
  const unit = book?.units[index];

  function save(next: BookLibrary) {
    setLibrary(next);
    try { localStorage.setItem(BOOKS_KEY, JSON.stringify(next)); return true; }
    catch { setStatus("本机空间不足或存储被禁用：书籍仅在本次页面保留，请立即导出书籍备份"); return false; }
  }

  useEffect(() => {
    mounted.current = true;
    setTts("speechSynthesis" in window);
    try {
      const raw = localStorage.getItem(BOOKS_KEY);
      if (raw) {
        const saved = validateLibrary(JSON.parse(raw));
        const day = readingDay(new Date());
        const next = { ...saved, books: saved.books.map((b) => openBook(b, day)) };
        setLibrary(next);
        try { localStorage.setItem(BOOKS_KEY, JSON.stringify(next)); }
        catch { setStatus("本机空间不足或存储被禁用：书籍仅在本次页面保留，请立即导出书籍备份"); }
      }
    } catch { setStatus("本机书籍记录无法读取，原记录未删除；请恢复书籍备份"); }
    setReady(true);
    return () => {
      mounted.current = false;
      speechId.current++;
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  function stop() {
    speechId.current++;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>, backup = false) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true); setStatus("正在读取书籍…"); stop();
    try {
      let next: BookLibrary;
      if (backup) {
        const incoming = validateLibrary(JSON.parse(await file.text()));
        next = mergeLibrary(library, incoming);
      } else {
        const { importBook } = await import("@/lib/evening/book-import");
        const added = await importBook(file, readingDay(new Date()), (page, total) => {
          if (mounted.current) setStatus(`正在读取 PDF：${page}/${total}`);
        });
        if (!mounted.current) return;
        const existing = library.books.find((b) => b.id === added.id);
        next = { ...library, activeId: added.id, books: existing ? library.books : [...library.books, added] };
      }
      if (!mounted.current) return;
      setPreview(null);
      if (save(next)) setStatus(backup ? "书籍备份已恢复，已有书籍和进度未覆盖" : "书籍文字与进度已保存在本机");
    } catch (error) {
      if (mounted.current) setStatus(error instanceof Error && /[\p{Script=Han}]/u.test(error.message) ? error.message : "无法读取这本书，请检查文件是否完整或受保护");
    } finally { if (mounted.current) setBusy(false); }
  }

  function readAloud() {
    if (speaking) { stop(); return; }
    if (!unit?.text || !tts) return;
    stop();
    const language = /\p{Script=Han}/u.test(unit.text) ? "zh-CN" : "en-US";
    const voice = window.speechSynthesis.getVoices().find((v) => v.localService && v.lang.toLowerCase().startsWith(language.slice(0, 2)));
    if (!voice) { setStatus("没有可用的本机朗读声音；为避免上传书籍，未启用联网语音"); return; }
    const id = speechId.current;
    const chunks = unit.text.match(/[\s\S]{1,600}(?:[。！？.!?\s]|$)|[\s\S]{1,600}/g) ?? [];
    let i = 0;
    setSpeaking(true);
    const next = () => {
      if (id !== speechId.current || !mounted.current) return;
      const text = chunks[i++];
      if (!text) { setSpeaking(false); return; }
      const utterance = new SpeechSynthesisUtterance(text);
      // Original book language is retained; the UI toggle never translates a book.
      utterance.lang = language;
      utterance.rate = 0.9;
      utterance.voice = voice;
      utterance.onend = next;
      utterance.onerror = () => { if (id === speechId.current) { setSpeaking(false); setStatus("朗读未能继续，可重试或阅读文字"); } };
      window.speechSynthesis.speak(utterance);
    };
    next();
  }

  return (
    <section aria-labelledby="daily-book-title" className="border-b border-border pb-6 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="daily-book-title" className="flex items-center gap-2 font-display text-xl"><BookOpen className="h-5 w-5 text-primary" aria-hidden />每日读书</h3>
        <Button variant="secondary" className="h-11" disabled={!ready || busy} onClick={() => upload.current?.click()}><Upload aria-hidden />上传书籍</Button>
      </div>
      <input ref={upload} type="file" accept=".epub,.pdf,application/epub+zip,application/pdf" aria-label="上传 EPUB 或 PDF" className="hidden" disabled={busy} onChange={(e) => void importFile(e)} />
      <input ref={restore} type="file" accept=".json,application/json" aria-label="恢复书籍备份文件" className="hidden" disabled={busy} onChange={(e) => void importFile(e, true)} />
      <p className="mt-2 text-xs leading-6 text-muted-foreground">每次打开看当天一份 · 一章，长章拆成约 10 页 · 同一天不自动换篇</p>
      {status && <p role="status" className="mt-2 text-sm leading-6 text-gold-foreground">{status}</p>}
      {book && unit ? (
        <>
          <label className="mt-4 flex items-center gap-3 text-sm"><span className="shrink-0">当前书籍</span>
            <select aria-label="当前书籍" disabled={busy} value={book.id} className="h-11 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-foreground" onChange={(e) => { stop(); setPreview(null); save({ ...library, activeId: e.target.value }); }} data-no-i18n>
              {library.books.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
            </select>
          </label>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-gold-foreground">{preview === null ? "今日阅读" : "翻阅"} · {index + 1}/{book.units.length}</p>
            {tts && <Button variant="ghost" className="h-11" disabled={!unit.text.trim()} onClick={readAloud} aria-pressed={speaking}>{speaking ? <Square aria-hidden /> : <Volume2 aria-hidden />}{speaking ? "停止朗读" : "朗读"}</Button>}
          </div>
          <h4 className="mt-2 break-words font-display text-lg" data-no-i18n>{unit.chapter || book.title}</h4>
          <p className="mt-1 text-xs text-muted-foreground"><span>本章分段</span> {unit.part}/{unit.parts}{unit.firstPage !== null && <> · <span>PDF 页码</span> {unit.firstPage}–{unit.lastPage}</>}</p>
          <div tabIndex={0} aria-label="书籍原文" data-no-i18n className="mt-4 max-h-[28rem] overflow-y-auto whitespace-pre-wrap break-words border-l-2 border-gold/50 pl-4 text-[15px] leading-8 text-foreground/85">{unit.text || ""}</div>
          {!unit.text.trim() && <p className="mt-2 text-sm text-muted-foreground">这一份没有可提取文字，请查看原书</p>}
          <p className="mt-3 break-words text-xs text-muted-foreground"><span>出处：</span><span data-no-i18n>{book.title}</span> · {book.format.toUpperCase()}</p>
          <div className="mt-3 flex items-center justify-between gap-2">
            <Button variant="outline" className="h-11 w-11" aria-label="上一份" title="上一份" disabled={index === 0 || busy} onClick={() => { stop(); setPreview(index - 1); }}><ChevronLeft aria-hidden /></Button>
            <Button variant="ghost" className="h-11" disabled={preview === null} onClick={() => { stop(); setPreview(null); }}>回到今日</Button>
            <Button variant="outline" className="h-11 w-11" aria-label="下一份" title="下一份" disabled={index >= book.units.length - 1 || busy} onClick={() => { stop(); setPreview(index + 1); }}><ChevronRight aria-hidden /></Button>
          </div>
          {book.basis === "epub-sections" && <p className="mt-3 text-xs leading-6 text-muted-foreground">EPUB 按原书阅读顺序和目录分节；约 10 页按中文 500 字／英文 300 词每页估算，不是固定原书页码。</p>}
          {book.basis === "pdf-bookmarks" && <p className="mt-3 text-xs leading-6 text-muted-foreground">PDF 按原书顶层书签分章，长章按每份最多 10 个文件页面拆分。</p>}
          {book.basis === "pdf-pages" && <p className="mt-3 text-xs leading-6 text-muted-foreground">此 PDF 没有可用章节书签，先按每份最多 10 个文件页面分配，不冒称分章。</p>}
          {book.blankPages > 0 && <p className="mt-2 text-xs leading-6 text-gold-foreground">部分页面没有可提取文字，图表和扫描页请查看原书；本版不支持 OCR。</p>}
          {book.current === book.units.length - 1 && <p className="mt-2 text-xs text-muted-foreground">已到最后一份，随时可以回看</p>}
          <div className="mt-3 flex flex-wrap gap-1">
            <Button variant="ghost" className="h-11" onClick={() => download(`${book.title}.txt`, `${book.title}\n\n${book.units.map((u) => `${u.chapter}\n${u.text}`).join("\n\n")}`, "text/plain;charset=utf-8")}><Download aria-hidden />导出书籍文字</Button>
            <Button variant="ghost" className="h-11" disabled={busy} onClick={() => {
              const question = "删除这本书及阅读进度？其他记录不受影响。";
              if (!window.confirm(document.documentElement.lang === "en" ? tr(question) : question)) return;
              stop(); setPreview(null);
              const books = library.books.filter((b) => b.id !== book.id);
              if (save({ v: 1, books, activeId: books[0]?.id ?? "" })) setStatus("书籍已删除，其他记录未改动");
            }}><Trash2 aria-hidden />删除这本书</Button>
          </div>
        </>
      ) : <p className="mt-4 text-sm leading-7 text-muted-foreground">还没有导入书籍</p>}
      <div className="mt-3 flex flex-wrap gap-1">
        <Button variant="ghost" className="h-11" disabled={!library.books.length || busy} onClick={() => download("lifeos-books-backup.json", JSON.stringify(library, null, 2), "application/json")}><Download aria-hidden />导出书籍备份</Button>
        <Button variant="ghost" className="h-11" disabled={!ready || busy} onClick={() => restore.current?.click()}><RotateCcw aria-hidden />恢复书籍备份</Button>
      </div>
      <p className="mt-3 text-xs leading-6 text-muted-foreground">书籍文字与进度只保存在本机，不上传、不调用 AI；原文件、图片和版式不保存在应用里，请保留原书。清理浏览器数据会丢失阅读记录，请导出备份。</p>
      <p className="mt-2 text-xs leading-6 text-muted-foreground">Notion 书库：未连接，尚不能读取；需要真实授权和安全连接。</p>
    </section>
  );
}