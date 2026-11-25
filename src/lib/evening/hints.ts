import type { ContextId } from "./data";

export interface Hint {
  id: string;
  title: string;
  body: string;
  add?: string;
  action?: "light";
}

export function getHints(o: {
  context: ContextId;
  hour: number;
  budget: number | null;
  plan: string[];
  ibkrWait: number;
  mode: "calm" | "light";
}): Hint[] {
  const h: Hint[] = [];
  const has = (id: string) => o.plan.includes(id);
  if (o.budget !== null && o.budget < 0 && o.mode === "calm") {
    h.push({ id: "tight", title: "时间有点紧", body: "先留住冥想，其余的可以留白。", action: "light" });
  }
  if (o.context === "dinner") {
    if (!has("calligraphy")) h.push({ id: "callig", title: "餐桌还在", body: "饭后正适合练字十分钟。", add: "calligraphy" });
  }
  if (o.context === "unwashed") {
    if (!has("shower")) h.push({ id: "shower", title: "先洗个澡", body: "身体降温之后，更容易入睡。", add: "shower" });
  }
  if (o.context === "washed") {
    h.push({ id: "corner", title: "换个舒服的角落", body: "护肤搬到床边或沙发，不必站在洗手台前。" });
    if (!has("massager")) h.push({ id: "massager", title: "一边坐着", body: "按摩仪可以和阅读并行。", add: "massager" });
  }
  if (o.context === "bed") {
    if (!has("book")) h.push({ id: "book", title: "已经在床", body: "纸书最容易开始，翻几页就好。", add: "book" });
    h.push({ id: "dim", title: "灯再暗一点", body: "调暗灯光，直接进入冥想也很好。" });
  }
  if (o.ibkrWait > 0 && o.ibkrWait <= 120) {
    h.push({ id: "wait", title: `开盘前 ${o.ibkrWait} 分钟`, body: "等待时可以先做一件短的事。" });
  }
  if (o.hour >= 23 && o.mode === "calm" && !h.some((x) => x.id === "tight")) {
    h.push({ id: "late", title: "已经很晚了", body: "今晚轻量一点，也是在照顾明天。", action: "light" });
  }
  return h.slice(0, 3);
}
