import { useEffect } from "react";

import { tr, type Lang } from "@/lib/evening/i18n";

const ATTRS = ["aria-label", "placeholder", "title"] as const;

/** Translates rendered Chinese text in place while English is on, and restores it when switched back. */
export function LangLayer({ lang }: { lang: Lang }) {
  useEffect(() => {
    document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
    if (lang !== "en") return;
    const origText = new WeakMap<Text, string>();
    const shown = new WeakMap<Text, string>();
    const origAttr = new Map<Element, Record<string, string>>();
    const skip = (n: Node) => !!(n.parentElement?.closest("[data-no-i18n],textarea,script,style"));
    const doText = (t: Text) => {
      if (skip(t)) return;
      const cur = t.nodeValue ?? "";
      if (shown.get(t) === cur) return;
      const next = tr(cur);
      origText.set(t, cur);
      shown.set(t, next);
      if (next !== cur) t.nodeValue = next;
    };
    const doEl = (el: Element) => {
      if (el.closest("[data-no-i18n]")) return;
      for (const a of ATTRS) {
        const v = el.getAttribute(a);
        if (!v) continue;
        const next = tr(v);
        if (next === v) continue;
        const rec = origAttr.get(el) ?? {};
        rec[a] = v;
        origAttr.set(el, rec);
        el.setAttribute(a, next);
      }
    };
    const walk = (root: Node) => {
      if (root.nodeType === 3) return doText(root as Text);
      if (root.nodeType !== 1) return;
      doEl(root as Element);
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? doText(n as Text) : doEl(n as Element);
    };
    walk(document.body);
    const title = document.title;
    document.title = tr(title);
    const mo = new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === "characterData") doText(m.target as Text);
        else if (m.type === "attributes") doEl(m.target as Element);
        else m.addedNodes.forEach(walk);
      }
    });
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] });
    return () => {
      mo.disconnect();
      document.title = title;
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        const t = n as Text;
        const o = origText.get(t);
        if (o !== undefined && shown.get(t) === t.nodeValue) t.nodeValue = o;
      }
      origAttr.forEach((rec, el) => { for (const a in rec) if (el.getAttribute(a) === tr(rec[a])) el.setAttribute(a, rec[a] ?? ""); });
    };
  }, [lang]);
  return null;
}
