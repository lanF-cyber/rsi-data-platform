"use client";

import { useState } from "react";
import dialogues from "./dialogues.json";
import graphs from "./graphs.json";

type Dialogue = keyof typeof dialogues;
type Arm = keyof typeof graphs;
type Turn = {id: string; user: string; follow_user: string | null; sql: string; columns: string[];
  rows: number; first_rows: unknown[][]; set_match: boolean; followup: string};
type Result = {state: string; ticket: string; mode: string; model_calls: number;
  receipt_checked: boolean; turns: Turn[]; error?: string};

export default function RunDialogue() {
  const [dialogue, setDialogue] = useState<Dialogue>("dev235");
  const [arm, setArm] = useState<Arm>("v3");
  const [mode, setMode] = useState("replay");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState("");

  async function run() {
    setBusy(true);
    setError("");
    setResult(undefined);
    const ticket = crypto.randomUUID().replaceAll("-", "");
    const graph = {id: "cosql-harness", experiment: "versions", ticket, mode, arm,
      dialogue: Number(dialogue.slice(3)), last: dialogues[dialogue].ids.length, ...graphs[arm]};
    try {
      const deadline = Date.now() + 15 * 60_000;
      let operation = "start";
      while (Date.now() < deadline) {
        const response = await fetch("/rsi-skills/api/engine/flow", {method: "POST",
          headers: {"Content-Type": "application/json"}, body: JSON.stringify({
            flowId: "@training.cosql/FLOW_HARNESS", params: {structure: JSON.stringify({...graph, operation})},
          })});
        const body = await response.json();
        if (!response.ok || !body.result) throw Error("RSI 调度失败，请检查后端和 worker。");
        const receipt: Result = JSON.parse(body.data.value.result);
        if (!receipt.receipt_checked || receipt.ticket !== ticket) throw Error("返回的回执与本次运行不符。");
        if (receipt.state === "failed") throw Error(receipt.error || "查询失败。");
        if (receipt.state === "complete") { setResult(receipt); return; }
        operation = "status";
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      throw Error("等待超时，运行编号 " + ticket);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally { setBusy(false); }
  }

  return <section className="rr-run"><h2>运行一段对话</h2>
    <p>原库复跑会重新执行归档 SQL。现场生成从第一问开始，后续问句承接本次交付。</p>
    <fieldset disabled={busy} onChange={() => {setResult(undefined); setError("");}}>
      <label>对话 <select value={dialogue} onChange={e => {
        const next = e.target.value as Dialogue;
        setDialogue(next); if (next === "dev86") setMode("live");
      }}>{Object.entries(dialogues).map(([id, d]) =>
        <option key={id} value={id}>{id} · {d.database} · {d.ids.length} 轮</option>)}</select></label>
      <label>版本 <select value={arm} onChange={e => setArm(e.target.value as Arm)}>
        <option value="contrast">旧版 · SQL 试查与追问</option><option value="v3">v3 · 存值核验与答后补问</option>
      </select></label>
      <label>方式 <select value={mode} onChange={e => setMode(e.target.value)}>
        <option value="replay" disabled={dialogue === "dev86"}>原库复跑</option><option value="live">现场生成（需要模型密钥）</option>
      </select></label><button onClick={run}>{busy ? "运行中…" : "运行整段对话"}</button>
    </fieldset>
    {dialogue === "dev86" && <p>要复跑第 6 轮的三国错答，请打开<a href="/harness/scope">选源画布</a>。</p>}
    {error && <p role="alert">{error}</p>}
    {result && <div aria-live="polite"><p>{result.mode === "live" ? "本次生成" : "本次复跑"} · 模型调用 {result.model_calls} 次 · 运行编号 <code>{result.ticket}</code></p>
      {result.turns.map(t => <details key={t.id} open><summary>{t.id} · {t.set_match ? "整表通过" : "整表失分"} · {t.rows} 行</summary>
        <div className="rr-body"><p>{t.user}</p>{t.follow_user && <p>{t.follow_user}</p>}<pre>{t.sql || t.followup}</pre>
        <table><caption>前 8 行</caption><thead><tr>{t.columns.map((c,i) => <th key={i}>{c}</th>)}</tr></thead>
          <tbody>{t.first_rows.map((row,i) => <tr key={i}>{row.map((v,j) => <td key={j}>{v === null ? "NULL" : String(v)}</td>)}</tr>)}</tbody></table></div>
      </details>)}</div>}
  </section>;
}
