# Glow And Unwind Planner

请创建可实际使用的独立移动端 PWA 单页应用，项目暂定工作名“LifeOS Evening”。非常重要：UI 展示品牌名称暂用“今晚有光”（可以以后随时修改），而不是“夜晚柔听”，用户正在选择正式名称。中文优先，目标用户 Android 新加坡，浅米白、茶绿、月光金，优雅、克制、宽阔、柔软、高级感，不要后台管理页面感。直接全屏 App，不要外层标题/嵌入卡片/说明文章。移动端优先 responsive，有底部安全区。不要重复以前 ChatGPT Page 的不稳定嵌入形式。

使用者真实诉求和验收细节：
1. 一屏直观“搭配今晚”：冥想是自愿选择的北极星，突出温柔光晕/星星，不要锁、必选或强制措辞，默认 30min，可 5/10/20/30/45/60 单选；今晚从容/轻量一点两模式需点击立刻变色，不能删除用户已选活动；轻量默认可将冥想缩至5min。
2. 活动库分组：准备与收尾 洗澡15/洗漱5/IBKR20（15/20/25/30可调，夏令时新加坡21:30开盘，冬令时22:30，用Intl America/New_York准确判定，真实交易日节假日若无法确认注明未验证）；手法类 基础护肤5、面部刮痧5、精油按摩10；仪器类 美容仪10、按摩仪15、艾灸仪30；静谧阅读 纸书10、日记5、练字10、音乐10。手法与仪器两排各3项。美容仪和刮痧最好提示不建议同时使用但不要不必要强制。
3. 项目可多选、取消、拖拽重排，手机拖拽手柄要好用；也能上移下移。可并行标记符合条件的项目，预计结束时间按并行最大时长算。每项目只显示预计完成HH:mm，不显示起止区间，根据设备当前本地时间实时刷新。固定时点IBKR安排合理时间，必要等待明确显示；切换或移除后立刻重算。高优先级冥想与睡眠。
4. 每活动有大尺寸“今晚不做”操作，项目轻盈向右上飘散并有微粒子、淡出+留白的奖励，撤销方便，无小叉、无右滑；这是主动做减法的积极选择，反馈清爽不说教；尊重prefers-reduced-motion。
5. 情境选择 饭后餐桌/尚未洗漱/洗漱之后/已经在床，基于情境、时间、剩余预算、活动组合自适应建议，洗漱后的护肤安排放在舒适角落，用户不喜欢洗手台停留；饭后练字更合适，已躺床阅读容易，工作结束锚点、AI工作停机保存明天第一步。提示融入独立小卡片和小动作，不能长篇大论；冥想优先。
6. 声景默认自然声，白噪声/模拟自然声/sound healing 合成柔和音景三选一，试听可切换。浏览器自动播放限制：尝试启动，失败在用户第一次触碰时解锁，避免虚称自动播放成功。轻柔音量、不吵，支持停止/控制声音的可访问性选项。勿使用受版权保护音乐旋律。
7. 五张阅读灵感卡分别心理与关系、行动与表现、系统与决策、东方哲学、身体OS，段落长度100-180字，可展开，每张明确是依据主题的编辑转述而非原文引用；先内置示例，明确不能宣称实时连接私人书库。风格温柔有洞察，有些可穿插随机或每日更替，文字足够好看。
8. 自动本地保存日内计划、完成勾选、声音选择、昨晚历史及日期，使用localStorage安全地存储，不要默认将私密记录发送第三方或公开；提供导出JSON /复制记录、重置按钮。跨设备同步和ChatGPT历史/Notion联动暂不宣称；显示“返回 LifeOS 对话”链接到 https://chatgpt.com/space/page_5b2a5dc045308191ab887c5fe5cdb82a 作为暂时入口，但链接的是旧Space Page，不是假称同一对话。
9. 视觉: warm editorial premium wellness app, real full viewport background, soft organic shapes, rich touch affordances, understated minimal nav, careful responsive sizing and typography, tasteful soft microinteraction. 首页首屏应立即看到标题、声音、情境、北极星、当前组合，不是必须先看介绍。页面滚动继续看到活动库、提醒、五张阅读卡，所有内容视觉统一。PWA manifest, icons, offline shell/service worker if practical. Performance: no heavy images and audio libraries, code splitting if necessary. Accessibility semantic buttons, contrast, focus, mobile touch.
10. 用户希望起初用GPT账号登录，但第三方网站不等于OpenAI账号OAuth；不要模拟“使用GPT登录”或收集ChatGPT密码。第一版用本地隐私模式，无强制登录；账户授权留后续真实集成。任何生产发布之前先让我们检查实际预览。项目优先完成可运行版本，不仅一个宣传landing page.

请建立完整React/Tailwind应用，实际交互须工作，结束后提供所建内容与待办，不要过度营销。

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/43ad93be-cf4f-4200-8a9e-af131bb5db47).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
