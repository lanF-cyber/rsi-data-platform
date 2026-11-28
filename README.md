# RSI 数据平台前端 · CoSQL 多轮查询

陈嘉龙，第四周 4.2。同一句“这些国家的官方语言是什么”，沿用上次展示的三国会查出 4 行，回到上轮所问的北美集合则得到 35 行。页面保留这两种选择的连线和原库结果。[个人后端](https://github.com/lanF-cyber/rsi-data-spring-boot) · [研究报告与 14 道逐题对照](https://github.com/lanF-cyber/data-agent-research/tree/main/weeks/week-04/reference-resolution)

## Case 1–10 验收

十道题各有一份课程画布 JSON，包含提问所需的前文、节点和标注原话的连线。按下文启动后打开 [Case 1–10](http://127.0.0.1:3000/harness/cases)，选择编号并点击“运行 Case”。右侧画布提交给对应的 Spring 流程，页面显示本次运行号、SQL、行数和整表判定。默认用原库复跑，配置后端模型密钥后也可现场生成。[十份前端画布](public/cases) · [逐题结果、原因与后端流程](https://github.com/lanF-cyber/rsi-data-spring-boot/blob/homework/harness/cases.md)

## 启动

Windows x64 需 PowerShell 7.4+、Git、Python 3.10+ 和 Node.js 24。将课程提供的 `settings.xml`、`0.1.2.zip` 放在同一目录。在前端仓库的上一级目录执行以下命令，让前后端并排存放。

~~~powershell
git clone https://github.com/lanF-cyber/rsi-data-spring-boot.git
cd rsi-data-spring-boot
./scripts/prepare.ps1 -Materials "D:/course/materials"
./scripts/start.ps1
~~~

准备脚本会识别已有个人前端，缺少时自动克隆，按课程版本构建 `@horsecoder/visual-core`，并构建课程后端。停止本次启动的服务用 `./scripts/start.ps1 -Stop`。[模型密钥设置、端口与日志](https://github.com/lanF-cyber/rsi-data-spring-boot#启动完整平台)

## 从两道题看画布

1. 在[版本对照](http://127.0.0.1:3000/harness/versions)选 `dev235`、v3 和“原库复跑”。第一问按出发机场 AHD 得到 10 个航班号，续问“这些航班号属于哪些航司”得到 8 家。切到旧版可以看到同样两问都交了空表。每轮展示用户原话、执行 SQL、完整行数和表预览。
2. 在[多轮选源](http://127.0.0.1:3000/harness/scope)选“第 6 轮 · 这些国家的官方语言”，第 5 轮交付保留三国错答。“完整历史加范围提醒”复跑得到 4 行，“手工选择历史”把 `these countries` 接到第 5 轮原问的北美集合，得到 35 行。点击“查看完整交付表”可查每一行。若改问“刚才列出的三个国家”，选择“展示的行”后得到 4 行。
3. 在[存值核验](http://127.0.0.1:3000/harness)切换 `lookup_value` 节点，查看“联合航空有哪些始发机场”实际执行的试查与交付。

原库复跑会给出新的运行号，模型调用数为零。配置后端模型密钥后，可在版本页选“现场生成”从一段空对话重新回答；选源页则固定前文，只改生成节点能读到的历史。页面显示本次 SQL 与整表判定。

## 项目结构

| 入口 | 实现 |
| --- | --- |
| 十个编号案例 | 课程画布加载独立的 Case JSON，运行时读取当前画布，向同一编号的 Spring 流程提交节点和连线。[页面](app/harness/cases/cases.tsx) · [案例 JSON](public/cases) |
| 课程首页与存值画布 | 首页保留课程入口，`/harness` 使用课程视觉组件展示节点和连线。[画布](app/harness/page.tsx) · [工作流](app/harness/workflow.json) |
| 人工选源 | 选问句、上轮交付、引用方式、原话片段和目标字段，提交 `@training.cosql/FLOW_HARNESS` 并轮询同一运行号。[交互](app/harness/scope/canvas.tsx) · [Spring 请求](app/harness/scope/flow.ts) |
| 版本对照 | 运行旧版或 v3 的整段对话，按题展开历史修复、预期以及失败项。[运行面板](app/harness/versions/run-dialogue.tsx) · [逐题页面](app/harness/versions/page.tsx) |

前端基于课程 `dev_main`，两个 API 前缀通过 Next 转发到同一 Spring 服务。画布使用课程发布的视觉框架版本。[前端基线](https://github.com/ymxiong/rsi-data-platform/tree/29ecb6c0b3abe32a5df2a649b22085377c86fce7) · [visual-core 源码版本](https://github.com/ymxiong/rsi-data-visual/tree/b80f121c3752f5cb2b566983f0ba664c57c9d13c) · [请求转发](next.config.ts)

准备完成后，可在前端根目录执行 `node node_modules/typescript/bin/tsc -p tsconfig.harness.json` 检查四个作业页面的类型，执行 `node node_modules/next/dist/bin/next build` 构建生产包。
