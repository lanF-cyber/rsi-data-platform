"use client";

import { useEffect, useRef, useState } from "react";
import VisualDiagram from "@horsecoder/visual-core";
import type { VisualDiagramHandle, VisualElementProps } from "@horsecoder/visual-core/types";
import "../harness.css";
import "./cases.css";

export type CaseView = {
  id: string;
  elements: {id: string; name: string; type: string; color: string; x: number; y: number; select: boolean; locked: boolean}[];
  links: {id: string; name: string; type: string; fromElementId: string; toElementId: string; points: {x: number; y: number}[]}[];
  caseInfo: {
    number: number; questionId: string; title: string; database: string; reason: string; resultSummary: string;
    questions: {id: string; user: string; follow?: string}[];
    publishedReference: boolean[]; publishedInputUnchanged: boolean;
  };
};
type Table = {sql: string; columns: string[]; rows: number; first_rows: unknown[][]; set_match: boolean};
type Receipt = Table & {case: string; mode: string; ticket: string; state: string; database: string;
  receipt_checked: boolean; model_calls: number; error?: string; turns?: Table[]};

const backend = "https://github.com/lanF-cyber/rsi-data-spring-boot/blob/homework/";
function Node({element}: VisualElementProps) {
  return <div className="case-node"><span>{element.state.id}</span><strong>{element.state.name}</strong></div>;
}
export const config = {
  elementConfig: {components: {step: {component: Node, minSize: {width: 178, height: 56}}}},
  linkConfig: {components: {edge: {hasArrow: true, showName: false}}},
  toolbarConfig: [],
  globalConfig: {gridSize: 10},
};

function Runner({item}: {item: CaseView}) {
  const editor = useRef<VisualDiagramHandle>(null);
  const [mode, setMode] = useState("replay");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Receipt>();
  const [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  const info = item.caseInfo;
  useEffect(() => {
    editor.current?.setView(item);
    return () => active.current?.abort();
  }, [item]);

  async function run() {
    const graph = editor.current?.getView();
    if (!graph || graph.id !== item.id || !graph.elements.length) { setError("请等待画布加载。"); return; }
    const controller = new AbortController();
    active.current = controller;
    const ticket = crypto.randomUUID().replaceAll("-", "");
    setBusy(true); setResult(undefined); setError("");
    try {
      const deadline = Date.now() + 15 * 60_000;
      let operation = "start";
      while (Date.now() < deadline) {
        const response = await fetch("/rsi-skills/api/engine/flow", {method: "POST", signal: controller.signal,
          headers: {"Content-Type": "application/json"}, body: JSON.stringify({
            flowId: "@training.cosql/FLOW_CASE" + info.number,
            params: {caseInput: JSON.stringify({...graph, ticket, mode, operation})},
          })});
        const envelope = await response.json();
        if (!response.ok || envelope.result !== true) throw Error("课程流程调用失败，请检查后端服务和案例画布。");
        const r: Receipt = JSON.parse(envelope.data.value.result);
        if (!r.receipt_checked || r.ticket !== ticket || r.mode !== mode) throw Error("回执与本次运行不符。");
        if (r.state === "failed") throw Error(r.error || "运行失败。");
        if (r.state === "complete") {
          if (r.case !== info.questionId || r.database !== info.database) throw Error("回执的问次或原库不符。");
          setResult(r); return;
        }
        operation = "status";
        await new Promise(resolve => setTimeout(resolve, 650));
      }
      throw Error("等待超时，运行编号 " + ticket);
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : String(e));
    } finally { if (!controller.signal.aborted) setBusy(false); }
  }
  const table = result?.turns?.at(-1) ?? result;
  return <article>
    <h2>Case {info.number} · {info.title}</h2>
    <p>问次 <code>{info.questionId}</code> · 数据库 <code>{info.database}</code></p>
    <div className="case-layout">
      <section><h3>对话输入</h3>
        <ol>{info.questions.map(q => <li key={q.id}>{q.id === info.questionId ? <strong>{q.user}</strong> : q.user}
          {q.follow && <p>用户补充　{q.follow}</p>}</li>)}</ol>
        <h3>查询差异与调整依据</h3><p>{info.reason}</p>
        <h3>原库对照结果</h3><p>{info.resultSummary}</p>
        <p className="case-sources">
          <a href={"/cases/" + item.id + ".json"}>前端画布 JSON</a>
          <a href={backend + "core-flow/src/main/resources/flow/Cases/" + item.id + ".json"}>后端流程 JSON</a>
          <a href={backend + "harness/results/" + item.id + ".json"}>逐题运行结果</a>
        </p>
      </section>
      <section><h3>人工调整后的画布</h3>
        <div className="case-diagram"><VisualDiagram ref={editor} canvasConfig={config} /></div>
        <ul>{item.links.filter(link => link.name).map(link => <li key={link.id}>
          {item.elements.find(node => node.id === link.fromElementId)?.name} · <q>{link.name}</q>
        </li>)}</ul>
        <div className="case-controls"><label>运行方式 <select value={mode} disabled={busy} onChange={e => {
          setMode(e.target.value); setResult(undefined); setError("");
        }}><option value="replay">在原库复跑归档 SQL</option><option value="live">现场生成（需要模型密钥）</option></select></label>
        <button disabled={busy} onClick={run}>{busy ? "运行中…" : "运行 Case " + info.number}</button></div>
      </section>
    </div>
    {error && <p role="alert">{error}</p>}
    {result && table && <section aria-live="polite" className="case-result">
      <h3>{table.set_match ? "整表通过" : "整表失分"} · {table.rows} 行</h3>
      <p>{result.mode === "live" ? "本次生成" : "本次复跑"} · 模型调用 {result.model_calls} 次 · <code>{result.ticket}</code></p>
      <pre>{table.sql}</pre><table><caption>前 8 行</caption>
      <thead><tr>{table.columns.map((name, i) => <th key={i}>{name}</th>)}</tr></thead>
      <tbody>{table.first_rows.map((row, i) => <tr key={i}>{row.map((value, j) => <td key={j}>{value === null ? "NULL" : String(value)}</td>)}</tr>)}</tbody></table>
    </section>}
  </article>;
}

export default function Cases({cases}: {cases: CaseView[]}) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const n = Number(new URLSearchParams(window.location.search).get("case"));
    const pos = cases.findIndex(c => c.caseInfo.number === n);
    if (pos >= 0) setIndex(pos);
  }, [cases]);
  return <main className="case-page"><nav><a href="/harness">CoSQL 实验台</a> · <a href="/harness/studies">全部专项实验</a></nav>
    <h1>多轮数据库查询的修复对照</h1>
    <p>用户连续用英语查询同一数据库，系统根据当前问题和前文生成 SQL。每个编号对应对话中的一个具体问题。
      加粗的是本轮输入，画布标出查询生成时采用的原话。运行后可查看实际 SQL，并核对返回的整张表。</p>
    <label>选择案例 <select value={index} onChange={e => {
      const next = Number(e.target.value); setIndex(next);
      window.history.replaceState(null, "", "?case=" + cases[next].caseInfo.number);
    }}>{cases.map((c, i) => <option value={i} key={c.id}>Case {c.caseInfo.number} · {c.caseInfo.title}</option>)}</select></label>
    <Runner key={cases[index].id} item={cases[index]} />
  </main>;
}
