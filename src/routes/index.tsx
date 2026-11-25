import { createFileRoute } from "@tanstack/react-router";

import { EveningApp } from "@/components/evening/EveningApp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "一夕自在 · 搭配今晚" },
      { name: "description", content: "温柔地搭配今晚：冥想、洗漱护肤、阅读与声景，一屏安排到入睡。" },
      { property: "og:title", content: "一夕自在 · 搭配今晚" },
      { property: "og:description", content: "温柔地搭配今晚：冥想、洗漱护肤、阅读与声景，一屏安排到入睡。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EveningApp,
});
