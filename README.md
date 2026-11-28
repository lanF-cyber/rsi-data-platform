# CoSQL 多轮查询实验 · RSI 前端

陈嘉龙｜第四周 4.2｜数据 Agent 的多轮指代消解

本项目是课程 RSI 数据平台的前端。用户在同一段对话中连续查询数据库，后续问题可能省略查询对象、沿用上一轮的集合，也可能切换范围。前端把当前提问、可引用的前文和返回字段显示在同一画布上。点击运行后，后端按这份画布执行查询，页面显示本次运行号、实际 SQL 和结果表。[个人后端](https://github.com/lanF-cyber/rsi-data-spring-boot) · [研究报告](https://github.com/lanF-cyber/data-agent-research/tree/main/weeks/week-04/reference-resolution)

## 启动

Windows x64 需 PowerShell 7.4+、Git、Python 3.10+ 和 Node.js 24。将课程提供的 `settings.xml` 和 `0.1.2.zip` 放在同一目录。在前端的上一级目录执行以下命令。准备脚本识别同级的个人前端，缺少时自动克隆。

~~~powershell
git clone https://github.com/lanF-cyber/rsi-data-spring-boot.git
cd rsi-data-spring-boot
./scripts/prepare.ps1 -Materials "D:/course/materials"
./scripts/start.ps1
~~~

替换材料目录后运行。停止本次服务用 `./scripts/start.ps1 -Stop`。[后端环境、模型密钥和命令行复验](https://github.com/lanF-cyber/rsi-data-spring-boot#启动完整平台)

## 评审页面

| 页面 | 输入与操作 | 结果 |
| --- | --- | --- |
| [编号案例](http://127.0.0.1:3000/harness/cases) | 选择 Case 1–14，阅读对话输入、人工调整依据和预期差异，点击运行。前十项沿用课程验收编号。 | 原库复跑重新执行归档 SQL。现场生成用画布和用户输入生成新的 SQL。每题均链接到两个项目的 JSON 和运行结果。[前端画布](public/cases) |
| [全部专项实验](http://127.0.0.1:3000/harness/studies) | 按题号、库名或问题检索 186 个专项问次或对照输入、10 个报表场景，以及本次分析引用的历史题号。 | 一次运行复核该题所有对应条件。选中其中一条可查看实际输入、上一轮结果、SQL 与整表判定。报表场景还支持重新生成操作。[案例索引](public/studies/index.json) |
| [连续对话的版本对照](http://127.0.0.1:3000/harness/versions) | 选择旧版或 v3，从第一问运行同一段对话。 | 逐轮比较范围、字段、返回行数和整表得分。 |
| [历史引用](http://127.0.0.1:3000/harness/scope) | 将“这些国家”连接至上一轮原问的集合，或上一答实际展示的三国。 | 同一份前文下，两种查询范围分别得到 35 行与 4 行官方语言记录。 |
| [数据库存值核验](http://127.0.0.1:3000/harness) | 切换专用查值节点，运行联合航空始发机场查询。 | 检查通用试查、专用查值及实际返回的机场代码。 |

例如，Case 9 的上一问选出两名歌手，本轮询问两人的国籍。两人都是美国国籍，正确的结果表有一列两行。页面同时保留旧查询多返回姓名、一次现场查询错误去重和调整后按人保留两行的记录。[Case 9 结果与 SQL](https://github.com/lanF-cyber/rsi-data-spring-boot/blob/homework/harness/results/case9.json)

页面使用课程 `@horsecoder/visual-core` 读取节点和连线。Next 将请求转发到 Spring 的 RSI Flow 接口，运行号用于轮询同一次任务。准备完成后，可在前端根目录运行 `node node_modules/typescript/bin/tsc -p tsconfig.harness.json` 核对作业页面类型，运行 `node node_modules/next/dist/bin/next build` 构建生产包。[前端基线](https://github.com/ymxiong/rsi-data-platform/tree/29ecb6c0b3abe32a5df2a649b22085377c86fce7) · [视觉框架版本](https://github.com/ymxiong/rsi-data-visual/tree/b80f121c3752f5cb2b566983f0ba664c57c9d13c) · [请求转发](next.config.ts)
