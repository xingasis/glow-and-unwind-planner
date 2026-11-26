export type GroupId = "dinner" | "prep" | "hand" | "device" | "quiet" | "late";
export interface Activity {
  id: string;
  name: string;
  minutes: number;
  group: GroupId;
  parallelOk?: boolean;
  defaultParallel?: boolean;
  fixed?: "ibkr";
  options?: number[];
}

export const GROUPS: { id: GroupId; name: string; sub: string }[] = [
  { id: "dinner", name: "饭后时光", sub: "还坐在餐桌边的时候" },
  { id: "prep", name: "洗漱准备", sub: "把今天轻轻放下" },
  { id: "hand", name: "手法类", sub: "用指腹照顾自己" },
  { id: "device", name: "仪器类", sub: "交给安静的器具" },
  { id: "quiet", name: "睡前静读", sub: "给心一点留白" },
  { id: "late", name: "睡前收尾", sub: "看一眼，就放下" },
];

export const ACTIVITIES: Activity[] = [
  { id: "calligraphy", name: "练字", minutes: 10, group: "dinner" },
  { id: "shower", name: "洗澡", minutes: 15, group: "prep" },
  { id: "wash", name: "洗漱", minutes: 5, group: "prep" },
  { id: "skincare", name: "基础护肤", minutes: 5, group: "hand" },
  { id: "guasha", name: "刮痧按摩", minutes: 5, group: "hand" },
  { id: "oil", name: "精油按摩", minutes: 10, group: "hand" },
  { id: "beauty", name: "美容仪", minutes: 10, group: "device" },
  { id: "massager", name: "按摩仪", minutes: 15, group: "device", parallelOk: true, defaultParallel: true },
  { id: "moxa", name: "艾灸仪", minutes: 30, group: "device", parallelOk: true, defaultParallel: true },
  { id: "book", name: "纸书", minutes: 15, group: "quiet", options: [5, 15, 30] },
  { id: "journal", name: "日记", minutes: 5, group: "quiet" },
  { id: "music", name: "音乐", minutes: 10, group: "quiet", parallelOk: true },
  { id: "chant", name: "唱诵八大咒", minutes: 8, group: "quiet" },
  { id: "affirm", name: "积极暗示", minutes: 5, group: "quiet" },
  { id: "ibkr", name: "IBKR 开盘", minutes: 20, group: "late", fixed: "ibkr", options: [15, 20, 25, 30] },
];

export function getActivity(id: string): Activity | undefined {
  return ACTIVITIES.find((a) => a.id === id);
}

export function planItemName(item: { id: string; name?: string }): string {
  return item.name || getActivity(item.id)?.name || item.id;
}

export const MEDITATION_OPTIONS = [5, 10, 20, 30, 45, 60];

export type ContextId = "dinner" | "unwashed" | "washed" | "bed";
export const CONTEXTS: { id: ContextId; label: string }[] = [
  { id: "dinner", label: "饭后餐桌" },
  { id: "unwashed", label: "尚未洗漱" },
  { id: "washed", label: "洗漱之后" },
  { id: "bed", label: "已经在床" },
];
