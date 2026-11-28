"use client";

import { useEffect, useRef, useState } from "react";
import VisualDiagram from "@horsecoder/visual-core";
import type { VisualDiagramHandle } from "@horsecoder/visual-core/types";
import { config, type CaseView } from "../cases/cases";
import "../cases/cases.css";

export type Entry = {key: string; title: string; database: string; category: string; count: number};
type Question = {id: string; user: string; follow?: string};
type Study = Entry & {flow: string; questions: Question[]; series: string[]; analysis?: string; numberedCase?: number};
type View = Pick<CaseView, "id" | "elements" | "links"> & {study: Study};
type Table = {columns: string[]; rows: number; first_rows: unknown[][]};
type Delivery = Table & {series: string; condition: string; sql: string; questions: Question[]; note: string;
  action: string; analysis: string; match: boolean | null; historical_match: boolean | null;
  prior_answer?: {rows: number; preview: unknown[][]; sql: string}};
type Receipt = Table & {state: string; case: string; database: string; ticket: string; mode: string; verified: boolean;
  receipt_checked: boolean; error?: string; model_calls: number; deliveries?: Delivery[];
  matched: number; graded: number; action?: string; clarification?: string; set_match: boolean; sql?: string};

const backend = "https://github.com/lanF-cyber/rsi-data-spring-boot/blob/homework/";
const actions: Record<string, string> = {
  add_column: "新增报表列", select_columns: "选择已有列", show_details: "展开明细", clarify: "请求澄清",
  new_query: "执行新查询", ask_user: "请求澄清", submit_answer: "执行 SQL", acknowledge: "确认消息", no_sql: "未提交 SQL",
};

function Questions({questions}: {questions: Question[]}) {
  return <ol>{questions.map((q, i) => <li key={i}>{i === questions.length - 1 ? <strong>{q.user}</strong> : q.user}
    {q.follow && <p>用户补充　{q.follow}</p>}</li>)}</ol>;
}

function Preview({table}: {table: Table}) {
  if (!table.columns.length) return null;
  return <div className="study-table"><table><caption>结果预览 · 共 {table.rows} 行</caption>
    <thead><tr>{table.columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead><tbody>
    {table.first_rows.map((row, i) => <tr key={i}>{row.map((v, j) =>
      <td key={j}>{v === null ? "NULL" : typeof v === "object" ? JSON.stringify(v) : String(v)}</td>)}</tr>)}</tbody></table></div>;
}

function Result({receipt}: {receipt: Receipt}) {
  const [index, setIndex] = useState(0);
  const runs = receipt.deliveries;
  const current = runs?.[index];
  return <section className="case-result" aria-live="polite">
    <h3>{runs ? "原库复验完成" : receipt.set_match ? "报表操作符合预期" : "报表操作与预期有差异"}</h3>
    <p>运行号 <code>{receipt.ticket}</code> · 模型调用 {receipt.model_calls} 次</p>
    {runs && current ? <>
      <p>已复验 {runs.length} 条记录，其中 {receipt.matched} 条与参考整表一致，{receipt.graded - receipt.matched} 条存在差异，
        {runs.length - receipt.graded} 条仅核对历史交付。</p>
      <label>查看运行条件 <select value={index} onChange={e => setIndex(Number(e.target.value))}>{runs.map((r, i) =>
        <option key={i} value={i}>{r.series} · {r.condition}</option>)}</select></label>
      <h3>本次条件下的输入与结果</h3><Questions questions={current.questions} />
      {current.prior_answer && <details><summary>上一轮实际返回 {current.prior_answer.rows} 行</summary>
        <pre>{current.prior_answer.sql}</pre><code>{JSON.stringify(current.prior_answer.preview)}</code></details>}
      <p>{current.analysis}</p>
      {current.sql && <pre>{current.sql}</pre>}
      {!current.sql && <p>{actions[current.action] ?? current.action}　{current.note}</p>}
      <Preview table={current} />
    </> : <>
      <p>{actions[receipt.action ?? ""] ?? receipt.action}{receipt.clarification ? "　" + receipt.clarification : ""}</p>
      {receipt.sql && <><h3>取数 SQL</h3><pre>{receipt.sql}</pre></>}
      <Preview table={receipt} />
    </>}
  </section>;
}

function StudyRunner({view}: {view: View}) {
  const info = view.study;
  const report = info.category === "报表续问";
  const editor = useRef<VisualDiagramHandle>(null);
  const active = useRef<AbortController | null>(null);
  const [mode, setMode] = useState("replay");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<Receipt>();
  useEffect(() => {
    editor.current?.setView(view);
    return () => active.current?.abort();
  }, [view]);

  async function run() {
    const graph = editor.current?.getView();
    if (!graph || graph.id !== view.id || !graph.elements.length) { setError("画布尚未载入。"); return; }
    const controller = new AbortController();
    active.current = controller;
    const ticket = crypto.randomUUID().replaceAll("-", "");
    const deadline = Date.now() + 15 * 60_000;
    let operation = "start";
    setBusy(true); setReceipt(undefined); setError("");
    try {
      while (Date.now() < deadline) {
        const response = await fetch("/rsi-skills/api/engine/flow", {method: "POST", signal: controller.signal,
          headers: {"Content-Type": "application/json"}, body: JSON.stringify({flowId: info.flow,
            params: {caseInput: JSON.stringify({...graph, mode, ticket, operation})}})});
        const envelope = await response.json();
        if (!response.ok || envelope.result !== true) throw Error("课程流程调用失败，请检查 Spring 服务。");
        const current: Receipt = JSON.parse(envelope.data.value.result);
        if (!current.receipt_checked || current.ticket !== ticket || current.mode !== mode) throw Error("运行号或模式不符。");
        if (current.state === "failed") throw Error(current.error ?? "实验运行失败。");
        if (current.state === "complete") {
          if (!current.verified || current.case !== info.key || current.database !== info.database) throw Error("回执与所选实验不符。");
          setReceipt(current); return;
        }
        operation = "status";
        await new Promise(resolve => setTimeout(resolve, 350));
      }
      throw Error("运行超时，运行号 " + ticket);
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : String(e));
    } finally { if (!controller.signal.aborted) setBusy(false); }
  }
  return <article>
    <h2>{info.title}</h2><p><code>{info.key}</code> · 原库 <code>{info.database}</code> · {info.category}</p>
    <div className="case-layout"><section><h3>对话输入</h3><Questions questions={info.questions} />
      {info.analysis && <><h3>操作依据</h3><p>{info.analysis}</p></>}
      <h3>实验条件</h3><p>{info.series.join("、")}</p>
      {info.numberedCase && <p><a href={"/harness/cases?case=" + info.numberedCase}>Case {info.numberedCase} 的人工调整与现场生成</a></p>}
      <p className="case-sources"><a href={"/studies/" + info.key + ".json"}>前端画布 JSON</a>
        <a href={backend + "core-flow/src/main/resources/flow/Studies/flow-" + info.key + ".json"}>后端流程 JSON</a>
        <a href={backend + "harness/results/studies/" + info.key + ".json"}>运行结果</a>
        <a href={backend + (report ? "harness/fixtures/report-followup.json" : "harness/studies/" + info.key + ".json")}>输入与判据</a></p></section>
      <section><h3>课程执行流程</h3><div className="case-diagram"><VisualDiagram ref={editor} canvasConfig={config} /></div>
        <div className="case-controls">{report ? <label>运行方式 <select value={mode} disabled={busy}
          onChange={e => {setMode(e.target.value); setReceipt(undefined);}}>
          <option value="replay">按已记录的报表操作运行</option><option value="live">现场生成操作（需模型密钥）</option></select></label> :
          <p>逐条执行本题的历史 SQL，核对结果表。澄清请求保留原动作。</p>}
          <button onClick={run} disabled={busy}>{busy ? "运行中…" : "运行所选实验"}</button></div></section></div>
    {error && <p role="alert">{error}</p>}{receipt && <Result key={receipt.ticket} receipt={receipt}/>}
  </article>;
}

export default function Studies({index}: {index: Entry[]}) {
  const [category, setCategory] = useState("专项问次");
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState(index[0].key);
  const [view, setView] = useState<View>();
  const [error, setError] = useState("");
  const categories = [...new Set(index.map(v => v.category))];
  const term = filter.trim().toLowerCase();
  const matches = index.filter(v => (category === "全部" || category === v.category) &&
    (v.key + " " + v.database + " " + v.title).toLowerCase().includes(term));
  const key = matches.find(v => v.key === selected)?.key ?? matches[0]?.key;
  useEffect(() => {
    const requested = new URLSearchParams(location.search).get("id");
    const item = index.find(v => v.key === requested);
    if (item) { setCategory(item.category); setSelected(item.key); }
  }, [index]);
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    setError("");
    fetch("/studies/" + key + ".json", {signal: controller.signal})
      .then(async response => {if (!response.ok) throw Error("无法读取案例文件。"); return response.json();})
      .then(item => {if (!controller.signal.aborted) setView(item);})
      .catch(e => {if (!controller.signal.aborted) setError(String(e));});
    return () => controller.abort();
  }, [key]);
  return <main className="case-page"><nav><a href="/harness">CoSQL 实验台</a> · <a href="/harness/cases">编号修复案例</a></nav>
    <h1>4.2 专项实验记录</h1>
    <p>本实验研究连续提问中的查询范围、输出字段和报表行数。相同题号下可以比较不同策略、前文或重复运行。
      本次直接测试的 {index.filter(v => v.category === "专项问次").length} 个提问或对照输入和
      {index.filter(v => v.category === "报表续问").length} 个报表场景，可分别从下方选择。历史记录保留其原始实验条件。</p>
    <div className="case-controls"><label>记录范围 <select value={category} onChange={e => setCategory(e.target.value)}>
      <option>全部</option>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
      <label>检索 <input type="search" value={filter} onChange={e => setFilter(e.target.value)} placeholder="题号、库名或问题" /></label>
      <label>选择案例 <select value={key ?? ""} onChange={e => {
        setSelected(e.target.value); window.history.replaceState(null, "", "?id=" + encodeURIComponent(e.target.value));
      }}>{matches.map(v => <option key={v.key} value={v.key}>{v.key} · {v.title}</option>)}</select></label></div>
    {error && <p role="alert">{error}</p>}{!key && <p>没有匹配的记录。</p>}
    {key && view?.study.key === key && <StudyRunner key={key} view={view} />}
  </main>;
}
