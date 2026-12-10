# Roadmap

## 当前界面调整
- [x] 合并洗漱、手法护肤、仪器三组；自处时间移除音乐；香薰和蜡烛只在环境提示，已验证选择不改变计划时间。
- [x] 移除「今晚的组合」区；活动库内选中变色并显示结束时间，做完划掉并重算，已在手机尺寸验证。
- [x] 删除截图中的整个「睡前收尾 / Before bed」活动区，保留已有本地记录，已验证页面不再显示。

## V1（保留）
- [x] 改名「一夕自在」；声景、阅读出处与朗读、活动分组和本地历史
- [x] 每项预计完成时间、超时放弃建议、紧凑完成清单
- [ ] 面板正选/倒选方案 —— 用户尚未确认，本轮不执行

## V2（本轮）
- [ ] 优先修复通用并行计时，覆盖重叠、超出、无主活动、重排与改时长
- [ ] 活动内嵌情境助推：洗漱后小灯/香薰，护肤旁艾灸/按摩/刮痧；去重且不计环境动作时长
- [ ] 常驻「唱诵八大咒」8 分钟；艾灸仪和按摩仪新添加时默认并行
- [ ] 语音录音、浏览器转写、可编辑原文/摘要、追加录音与本地规则提取；隐私费用说明
- [ ] 今晚临时事项：名称、时长、顺序、并行可改，不进入永久活动库
- [ ] 小红花手动点亮、语音/文字新增、编辑删除
- [ ] 积极暗示可编辑库、选 3–5 句朗读、可加入今晚
- [ ] Notion 未授权状态、复制/导出；真实授权与去重等待用户授权配置
- [ ] 私人 Space 链接改为用户本地配置
- [ ] 手机尺寸真实交互回归、数据保留检查；不公开发布

## From handoff v2.5 + prompt v1.0 (waits on Notion authorization / LifeOS Project)
- [ ] Journal processing: phase 1 is a manual one-line trigger in LifeOS Project; automation later.
- [ ] Multi-AI responses (independent view / LifeOS view) saved separately in Notion, linked to the same diary, shown together in the app.
- [ ] Recordings: keep full original audio locally with playback + export first; if Notion upload fails or is too big, keep locally, warn, still sync text.
- [x] Daily book reading: local EPUB/PDF text upload; show the day's portion on opening, one chapter/section split at about 10 pages (PDF without bookmarks falls back to pages); same-day reopening keeps the portion. Backup/restore, browse, delete, original-language on-device speech; upload, reopening, daily advancement and record preservation verified with test books on mobile/desktop. Scans/DRM/images/original layout unsupported; phone voice playback still needs device testing.
- [ ] Notion book source — blocked on real authorization + relay; show disconnected status, never simulate reading.
- [ ] Notion 每位使用者各自授权：创建公共授权客户端，所有问题与说明使用中文，并解释「创建授权客户端」。
- [ ] 根据用户截图详细说明每一步要做什么、为什么需要、会影响什么；用户理解前不继续授权。
