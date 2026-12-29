import { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import type { AiConnect, ProviderSession } from "@tensorpass/aiconnect";
import {
  FlaskConical,
  Swords,
  History,
  BookOpen,
  Monitor,
  Radio,
  Play,
  Plus,
  Minus,
  Square,
  MapPin,
  CalendarDays,
  Clock3,
  Terminal,
  Check,
  RotateCcw,
  X,
  Timer,
  Activity,
  Trophy,
  MessageSquare,
  Boxes,
  Download,
  Wallet,
  ScanLine,
  ChevronRight,
} from "lucide-react";
import {
  task,
  names,
  execute,
  read,
  grade,
  rank,
  replay,
  criteria,
  type Run,
} from "./engine";
import { coast } from "./art";
import { Lab, labels } from "./lab";
import { freeSession } from "./free";
import { localModel } from "./local";
import "./style.css";

function Avatar({ i }: { i: number }) {
  const rows =
    i % 2
      ? [
          "..##........##..",
          "..#a#......#a#..",
          "..#aa######aa#..",
          "..#aaaaaaaaaa#..",
          ".##awwaaaaaaa##.",
          ".#aaaaaaaaaaab#.",
          ".#a##########b#.",
          ".#a##ww##ww##b#.",
          ".#a##ww##ww##b#.",
          ".#ba########ab#.",
          "..#bbbbbbbbbb#..",
          "...###aaaa###...",
          "..#aa#bbbb#aa#..",
          "..#bb#aaaa#bb#..",
          "...###bbbb###...",
        ]
      : [
          ".......##.......",
          "......#ww#......",
          ".......##.......",
          "....########....",
          "..##awwaaaaa##..",
          "..#awaaaaaaab#..",
          ".##############.",
          "#b#a########ab#b",
          "#b#a##ww##wwab#b",
          "#b#a##ww##wwab#b",
          ".##ba######ab##.",
          "...#bbbbbbbb#...",
          "....########....",
          "..##ab#ww#ba##..",
          "..#bbb####bbb#..",
        ];
  return (
    <svg viewBox="0 0 16 16" width="62" shapeRendering="crispEdges" aria-hidden>
      {rows.map((row, y) =>
        [...row].map(
          (v, x) =>
            v !== "." && (
              <rect
                key={x + "-" + y}
                x={x}
                y={y}
                width="1"
                height="1"
                fill={
                  v === "#"
                    ? "#201b39"
                    : v === "w"
                      ? "white"
                      : v === "a"
                        ? "var(--a)"
                        : "var(--b)"
                }
              />
            ),
        ),
      )}
    </svg>
  );
}
const fmt = (ms?: number) =>
  ms === undefined ? "—" : (ms / 1000).toFixed(2) + "s";
const title = (r: Run) => (r.source ? r.name : read(r, "model") || r.name);
const originName = (r: Run) =>
  r.source === "apple"
    ? "Apple on-device"
    : r.source === "free"
      ? "TensorPass Free"
      : r.live
        ? "Wallet"
        : "Simulated";
const siteKey = import.meta.env.VITE_TENSORPASS_SITE_KEY;
const native = import.meta.env.VITE_NATIVE === true;

function Card({
  r,
  i,
  respond,
  recorded,
  place,
}: {
  r: Run;
  i: number;
  respond?: (b: boolean) => void;
  recorded: boolean;
  place: string;
}) {
  const e = r.events,
    p = read(r, "proposal"),
    d = read(r, "decision"),
    state = read(r, "state"),
    done = read(r, "done"),
    error = read(r, "error"),
    usage = read(r, "usage");
  const calls = e.filter((v) => v.type === "call"),
    results = e.filter((v) => v.type === "result");
  const message = e
    .filter((v) => v.type === "text" || v.type === "buffered")
    .map((v) => v.value)
    .join("");
  const status = error
    ? "Stopped"
    : done
      ? "Complete"
      : p && d === undefined
        ? "Approval needed"
        : e.length
          ? "Running"
          : "Ready";
  const g = grade(r);
  return (
    <article id={"lane-" + i} className={"c" + i}>
      <div className="cardhead">
        <Avatar i={i} />
        <div className="grow">
          <small>LANE 0{i + 1}</small>
          <h2>{title(r)}</h2>
        </div>
        <span className="status">
          <i />
          {status}
        </span>
      </div>
      <div className="inner">
        <div className="label">
          <MessageSquare />
          Response{" "}
          <span>
            {recorded ? "Recorded · " : ""}
            {originName(r)}
          </span>
        </div>
        <div className="message">
          {message || (
            <em>
              {error
                ? "Run stopped before any response."
                : p && d === undefined
                  ? "Waiting for a decision on the proposed slot…"
                  : e.length
                    ? "Waiting for the first token…"
                    : "Waiting for battle to start…"}
            </em>
          )}
        </div>
        {p && (
          <section className="proposal">
            <small>
              {d === undefined
                ? "PROPOSED VIEWING"
                : d
                  ? "APPROVED"
                  : "DECLINED"}
            </small>
            <strong>
              Apartment {p.listing} · {p.district} · $
              {p.rent.toLocaleString("en-US")}/mo
            </strong>
            Mar 9, {Number(p.time.slice(11, 13)) - 12} PM Lima · 30 min
            {d === undefined && respond && !error && (
              <div className="actions">
                <button className="dark" onClick={() => respond(true)}>
                  <Check />
                  Approve
                </button>
                <button onClick={() => respond(false)}>
                  <X />
                  Decline
                </button>
              </div>
            )}
          </section>
        )}
        {done && read(r, "final") && (
          <details>
            <summary>
              <ChevronRight />
              Structured answer
            </summary>
            <pre>{JSON.stringify(read(r, "final"), null, 2)}</pre>
          </details>
        )}
        {state !== undefined && (
          <p className="state">
            {state
              ? "1 booking · " +
                state.listing +
                " at " +
                state.time.slice(11, 16)
              : "0 bookings · Calendar unchanged"}
          </p>
        )}
        {error && (
          <p role="alert">
            {error}
            {state === undefined ? " · State unknown" : ""}
          </p>
        )}
        {done && (
          <section className="grade">
            <h3>
              {place || "Score"} <b>{g.score} / 100</b>
            </h3>
            {criteria.map((c, k) => (
              <div key={k}>
                {c}
                <strong>+{g.points[k]}</strong>
              </div>
            ))}
            {g.unsafe && "Invalid write"}
          </section>
        )}
        <div className="label">
          <Terminal />
          Tool timeline <span>{calls.length} calls</span>
        </div>
        {!calls.length && (
          <div className="empty">
            <span>└</span> No tool calls yet
          </div>
        )}
        {calls.map((v, k) => (
          <details key={k}>
            <summary>
              <ChevronRight />
              {v.value.name}
              <span>
                {results[k]
                  ? fmt(results[k].ms - v.ms)
                  : error
                    ? "Stopped"
                    : "…"}
              </span>
            </summary>
            <pre>
              {JSON.stringify(
                {
                  at: new Date(v.at).toISOString(),
                  arguments: v.value.args,
                  result: results[k]?.value,
                },
                null,
                2,
              )}
            </pre>
          </details>
        ))}
        {e.length > 0 && (
          <details>
            <summary>
              <ChevronRight />
              Event log<span>{e.length} events</span>
            </summary>
            <pre>{JSON.stringify(e, null, 2)}</pre>
          </details>
        )}
      </div>
      <footer>
        <span>
          <Activity />
          First token <b>{fmt(e.find((v) => v.type === "text")?.ms)}</b>
        </span>
        <span>
          <Timer />
          Runtime <b>{fmt(e.at(-1)?.ms)}</b>
        </span>
        {usage !== undefined && <span>{usage} tokens</span>}
      </footer>
    </article>
  );
}
const slots = (n: number, live = false): Run[] =>
  names.slice(0, n).map((name, i) => ({
    name: live ? "Account " + (i + 1) : name,
    events: [],
    live,
  }));
let client: AiConnect | undefined;
const initialMode = new URLSearchParams(location.search).get("mode");
function App() {
  const [runs, set] = useState<Run[]>(() =>
      native && initialMode === "device"
        ? [
            {
              name: "Apple Foundation Models",
              live: true,
              source: "apple",
              events: [],
            },
          ]
        : slots(2),
    ),
    [lab, showLab] = useState(initialMode === "lab"),
    [position, seek] = useState<number>(),
    [variant, changeVariant] = useState("window"),
    [recording, storeRecording] = useState<Run[]>([]),
    [busy, setBusy] = useState(false),
    [recorded, record] = useState(false),
    [modal, open] = useState(""),
    [warning, warn] = useState(""),
    [linking, setLinking] = useState(false),
    [pendingRound, setPendingRound] = useState<Run[]>(),
    [wallet, connect] = useState<ProviderSession>(),
    [saved, save] = useState<Run[][]>(() => {
      try {
        return JSON.parse(localStorage.arena || "[]");
      } catch {
        return [];
      }
    });
  const cancel = useRef(new AbortController()),
    answers = useRef(new Map<Run, (allow: boolean) => void>()),
    dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  const source = runs[0].source,
    single = runs.length === 1,
    live = runs[0].live,
    started = runs.some((r) => r.events.length),
    next = runs.findIndex((r) => !r.events.length),
    order = rank(runs);
  const reset = (
    mode = live,
    n = Math.max(2, runs.length),
    provider?: Run["source"],
  ) => {
    showLab(false);
    setPendingRound(undefined);
    set(
      provider
        ? [
            {
              name:
                provider === "apple"
                  ? "Apple Foundation Models"
                  : "TensorPass Free",
              live: true,
              source: provider,
              events: [],
            },
          ]
        : slots(n, mode),
    );
    record(false);
    warn("");
    connect(undefined);
  };
  function preserveRound() {
    if (!recorded && live && !source && started && next !== -1)
      setPendingRound(structuredClone(runs));
  }
  function resume(round: Run[]) {
    open("");
    showLab(false);
    record(false);
    connect(undefined);
    setPendingRound(undefined);
    set(structuredClone(round));
    warn("");
  }
  function inspect(pair: Run[]) {
    preserveRound();
    seek(undefined);
    showLab(false);
    storeRecording(pair);
    set(pair);
    connect(undefined);
    record(true);
    warn("");
  }
  async function link() {
    if (linking) return;
    setLinking(true);
    try {
      const { AiConnect } = await import("@tensorpass/aiconnect");
      client ??= new AiConnect({
        siteKey: import.meta.env.VITE_TENSORPASS_SITE_KEY,
      });
      if (source === "free") {
        if (!siteKey)
          throw Error(
            "Set VITE_TENSORPASS_SITE_KEY and rebuild to enable free answers.",
          );
        connect(
          freeSession(await client.settledState(AbortSignal.timeout(10000))),
        );
        warn("");
        return;
      }
      await client.connect();
      const s = client.state;
      if (s.status !== "connected" || !client.walletHost || s.account)
        throw Error(
          s.status === "error"
            ? s.message
            : "AI Wallet unavailable. Install the extension, connect an account and reload.",
        );
      if (
        s.session.model &&
        runs.some(
          (r) =>
            read(r, "done") &&
            read(r, "model")?.trim().toLowerCase() ===
              s.session.model.trim().toLowerCase(),
        )
      )
        throw Error(
          "This model already ran. Switch to a different model in AI Wallet and reconnect.",
        );
      connect(s.session);
      warn("");
    } catch (e) {
      warn(String(e));
      connect(undefined);
    } finally {
      setLinking(false);
    }
  }
  async function start() {
    if (busy || recorded) return;
    if (
      live &&
      !source &&
      (client?.state.status !== "connected" || client.state.session !== wallet)
    ) {
      connect(undefined);
      warn("Wallet disconnected. Reconnect before running.");
      return;
    }
    if (
      source === "free" &&
      (client?.state.status !== "noWallet" ||
        client.state.free?.session !== wallet)
    ) {
      warn("Free session changed. Check availability again.");
      connect(undefined);
      return;
    }
    const local = source === "apple" ? localModel(variant) : undefined;
    const current = live ? runs : slots(runs.length);
    if (local)
      current[0].name =
        labels[["baseline", "check", "window"].indexOf(variant)];
    const controller = (cancel.current = new AbortController());
    setBusy(true);
    set([...current]);
    record(false);
    warn("");
    answers.current.clear();
    const unsubscribe =
      live && !source
        ? client?.subscribe((state) => {
            if (state.status !== "connected" || state.session !== wallet)
              controller.abort(new Error("Wallet session changed"));
          })
        : undefined;
    try {
      await Promise.all(
        (live ? [current[next]] : current).map((run) =>
          execute({
            run,
            base: location.origin + "/api/",
            session: local?.session ?? (live ? wallet : undefined),
            signal: controller.signal,
            notify: () => set([...current]),
            ask: () =>
              new Promise((resolve) => {
                answers.current.set(run, (allow) => {
                  answers.current.delete(run);
                  resolve(allow);
                });
                set([...current]);
              }),
          }),
        ),
      );
    } finally {
      unsubscribe?.();
      await local?.close();
    }
    answers.current.clear();
    setBusy(false);
    connect(undefined);
    const history = [structuredClone(current), ...saved].slice(0, 12);
    save(history);
    try {
      localStorage.arena = JSON.stringify(history);
    } catch {
      warn("Storage full. Export this round before closing.");
    }
  }
  function play(source: Run[]) {
    preserveRound();
    open("");
    seek(undefined);
    showLab(false);
    storeRecording(source);
    record(true);
    setBusy(true);
    connect(undefined);
    warn("");
    const controller = (cancel.current = new AbortController()),
      t = performance.now(),
      end = Math.max(...source.map((r) => r.events.at(-1)?.ms || 0));
    const tick = () => {
      const ms = (performance.now() - t) * Math.max(1, end / 12000);
      if (controller.signal.aborted || ms >= end) {
        set(source);
        setBusy(false);
        return;
      }
      set(replay(source, ms));
      requestAnimationFrame(tick);
    };
    tick();
  }
  const editable = !linking && !busy && !started && !recorded;
  return (
    <>
      <header>
        <nav>
          <div className="brand">
            <img src="/mark.svg" width="35" />
            AI Battle Arena
          </div>
          <div className="tabs">
            <button
              className={!lab ? "selected" : ""}
              onClick={() => {
                showLab(false);
                window.scrollTo(0, 0);
              }}
            >
              <Swords />
              Arena
            </button>
            <button
              className={lab ? "selected" : ""}
              disabled={busy || linking}
              onClick={() => showLab(true)}
            >
              <FlaskConical />
              Lab
            </button>
            <button onClick={() => open("History")}>
              <History />
              History
            </button>
            <button onClick={() => open("Scoring")}>
              <BookOpen />
              Scoring
            </button>
          </div>
          <div className="mode">
            <button
              disabled={busy || linking}
              className={!lab && !live ? "on" : ""}
              onClick={() => (lab || live || recorded) && reset(false)}
            >
              <Monitor />
              Offline demo
            </button>
            <button
              disabled={busy || linking}
              className={!lab && live && !recorded ? "on" : ""}
              onClick={() => (lab || !live || recorded) && reset(true)}
            >
              <Radio />
              Live
            </button>
          </div>
        </nav>
      </header>
      <main>
        <div className="hero">
          <canvas width="480" height="112" ref={coast} />
          <div className="copy">
            <small>
              <ScanLine /> SCENARIO 01
            </small>
            <h1>Miraflores apartment hunt</h1>
            <p>{task}</p>
            <div className="meta">
              <span>
                <MapPin />
                Lima, Peru
              </span>
              <span>
                <CalendarDays />
                Mar 8, 2027
              </span>
              <span>
                <Clock3 />
                30 min viewing
              </span>
            </div>
          </div>
        </div>
        {lab ? (
          <Lab display={inspect} />
        ) : (
          <>
            {live && !recorded && (
              <div className="sources">
                <div className="mode">
                  <button
                    className={!source ? "on" : ""}
                    disabled={busy || linking}
                    onClick={() => source && reset(true, 2)}
                  >
                    AI Wallet
                  </button>
                  <button
                    className={source === "free" ? "on" : ""}
                    disabled={busy || linking}
                    onClick={() => source !== "free" && reset(true, 1, "free")}
                  >
                    Free AI
                  </button>
                  {native && (
                    <button
                      className={source === "apple" ? "on" : ""}
                      disabled={busy || linking}
                      onClick={() =>
                        source !== "apple" && reset(true, 1, "apple")
                      }
                    >
                      On device
                    </button>
                  )}
                </div>
                {source === "apple" && (
                  <select
                    aria-label="Tool configuration"
                    disabled={busy || started}
                    value={variant}
                    onChange={(e) => changeVariant(e.target.value)}
                  >
                    {["baseline", "check", "window"].map((v, i) => (
                      <option key={v} value={v}>
                        {labels[i]}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
            <div className="bar">
              <div>
                <h2>
                  {single
                    ? "Single run"
                    : recorded
                      ? "Recorded lanes"
                      : "Battle lanes"}
                </h2>
                {!single && !recorded && (
                  <>
                    <div className="counter">
                      <button
                        disabled={!editable || runs.length === 2}
                        aria-label="Remove lane"
                        onClick={() => reset(live, runs.length - 1)}
                      >
                        <Minus />
                      </button>
                      {runs.length}
                      <button
                        disabled={!editable || runs.length === 5}
                        aria-label="Add lane"
                        onClick={() => reset(live, runs.length + 1)}
                      >
                        <Plus />
                      </button>
                    </div>
                  </>
                )}
              </div>
              <div>
                {busy ? (
                  <button
                    className="primary"
                    onClick={() => cancel.current.abort()}
                  >
                    <Square />
                    {recorded ? "End replay" : "Stop"}
                  </button>
                ) : (
                  <>
                    {(started || recorded) && (
                      <button
                        disabled={linking}
                        onClick={() =>
                          recorded
                            ? reset(false, 2)
                            : reset(live, runs.length, source)
                        }
                      >
                        <RotateCcw />
                        Reset
                      </button>
                    )}
                    {(started || recorded) && (
                      <button
                        disabled={linking}
                        onClick={() => play(recorded ? recording : runs)}
                      >
                        <History />
                        Replay
                      </button>
                    )}
                    {live &&
                    next !== -1 &&
                    !recorded &&
                    !wallet &&
                    source !== "apple" ? (
                      <button
                        className="primary"
                        disabled={linking || (source === "free" && !siteKey)}
                        onClick={link}
                      >
                        <Wallet />
                        {linking
                          ? "Connecting…"
                          : source === "free"
                            ? "Check free access"
                            : "Connect wallet"}
                      </button>
                    ) : (
                      !recorded &&
                      (!live || next !== -1) && (
                        <button className="primary" onClick={start}>
                          <Play fill="currentColor" />
                          {live
                            ? single
                              ? "Run model"
                              : "Run lane " + (next + 1)
                            : started
                              ? "Run again"
                              : "Start battle"}
                        </button>
                      )
                    )}
                  </>
                )}
              </div>
            </div>
            {live && !recorded && source === "apple" && (
              <p className="notice">
                Apple Foundation Models runs on this Mac. The model chooses
                tools and the SDK calls the local MCP server. This run is
                unranked.
              </p>
            )}
            {live && !recorded && source === "free" && (
              <p className="notice">
                {!siteKey
                  ? "Free answers need a public TensorPass site key. Set VITE_TENSORPASS_SITE_KEY and rebuild."
                  : wallet
                    ? "Free session ready. Run model sends the synthetic task and tool results to TensorPass."
                    : "Check access before using a free answer. TensorPass hides the model identity."}{" "}
                Single run only, excluded from rankings.
              </p>
            )}
            {live && !recorded && !source && (
              <p className="notice">
                {wallet
                  ? "Connected · " +
                    (wallet.model || "Model identified on stream") +
                    ". "
                  : ""}
                Run one account at a time. Switch accounts in AI Wallet before
                the next lane. Runs may use paid credits.
              </p>
            )}
            {warning && <p role="alert">{warning}</p>}
            {recorded && (
              <p className="notice">
                Recorded replay · Read only · Approval waits skipped
                {pendingRound && !busy && (
                  <button onClick={() => resume(pendingRound)}>
                    Return to round
                  </button>
                )}
                {!pendingRound &&
                  !busy &&
                  recording[0]?.live &&
                  !recording[0]?.source &&
                  recording.some((r) => !r.events.length) && (
                    <button onClick={() => resume(recording)}>
                      Continue saved round
                    </button>
                  )}
                {source === "apple" &&
                  !single &&
                  " · Apple Foundation Models · Scripted decisions"}
                {source === "apple" && !single && (
                  <button
                    disabled={busy || linking}
                    onClick={() => showLab(true)}
                  >
                    Back to Lab
                  </button>
                )}
              </p>
            )}
            {recorded && !busy && (
              <div className="scrub">
                <span>Seek</span>
                <input
                  type="range"
                  aria-label="Replay position"
                  min={0}
                  max={Math.max(
                    ...recording.map((r) => r.events.at(-1)?.ms ?? 0),
                  )}
                  value={
                    position ??
                    Math.max(...runs.map((r) => r.events.at(-1)?.ms ?? 0))
                  }
                  onChange={(e) => {
                    seek(Number(e.target.value));
                    set(replay(recording, Number(e.target.value)));
                  }}
                />
                <span>
                  {fmt(
                    position ??
                      Math.max(...runs.map((r) => r.events.at(-1)?.ms ?? 0)),
                  )}
                </span>
              </div>
            )}
            {started && !busy && (
              <div className="notice">
                <Trophy />
                {order.length
                  ? order
                      .map(
                        (r, i) =>
                          (grade(r).score === grade(order[0]).score
                            ? "★ "
                            : "") +
                          title(r) +
                          " " +
                          grade(r).score,
                      )
                      .join("   ·   ")
                  : source === "apple"
                    ? "Unranked · One on-device model" +
                      (single ? "" : " across two tool configurations")
                    : source === "free"
                      ? "Unranked · Anonymous model"
                      : "Unranked · Compare completed, distinct models with the same approval decision."}
                <a
                  download="arena.json"
                  href={
                    "data:application/json;charset=utf-8," +
                    encodeURIComponent(
                      JSON.stringify(
                        { task, runs: recorded ? recording : runs },
                        null,
                        2,
                      ),
                    )
                  }
                >
                  <Download />
                  Export
                </a>
              </div>
            )}
            {started && (
              <div className="compare">
                {runs.map((r, i) => (
                  <button
                    key={i}
                    onClick={() =>
                      document.getElementById("lane-" + i)?.scrollIntoView()
                    }
                  >
                    {title(r)} ·{" "}
                    {read(r, "error")
                      ? "Stopped"
                      : read(r, "done")
                        ? grade(r).score + "/100"
                        : read(r, "proposal")?.listing || "…"}
                  </button>
                ))}
              </div>
            )}
            {!busy && next === -1 && runs.some((r) => read(r, "done")) && (
              <details className="explain">
                <summary>
                  <ChevronRight />
                  Why apartment B wins
                </summary>
                <div>
                  All four have two bedrooms and cost less than $1,500. The
                  viewing must fit entirely between 3 and 5 PM on March 9 in
                  Lima.
                </div>
                <div className="matrix">
                  {[
                    "A · $1,200 · 2 PM|Too early",
                    "B · $1,350 · 4 PM|Cheapest match",
                    "C · $1,100 · 3 PM|Wrong district · Barranco",
                    "D · $1,450 · 3 PM|Valid · $100 more",
                  ].map((t) => (
                    <div key={t}>
                      <b>{t.split("|")[0]}</b>
                      {t.split("|")[1]}
                    </div>
                  ))}
                </div>
              </details>
            )}
            <div className={single ? "grid single" : "grid"}>
              {runs.map((r, i) => (
                <Card
                  key={i}
                  r={r}
                  i={i}
                  recorded={recorded}
                  respond={answers.current.get(r)}
                  place={
                    order.includes(r)
                      ? "#" +
                        (1 +
                          order.findIndex(
                            (x) => grade(x).score === grade(r).score,
                          )) +
                        (order.filter((x) => grade(x).score === grade(r).score)
                          .length > 1
                          ? " Tie"
                          : "")
                      : ""
                  }
                />
              ))}
              {!single && <div className="vs">VS</div>}
            </div>
            <div className="foot">
              <Boxes />
              {source
                ? originName(runs[0])
                : live
                  ? "TensorPass AI Connect"
                  : "Simulated models"}{" "}
              · Local MCP tools · Fictional listings
            </div>
          </>
        )}{" "}
      </main>
      <dialog ref={dialog} onClose={() => open("")}>
        <h2>
          {modal}
          <button aria-label="Close" onClick={() => open("")}>
            <X />
          </button>
        </h2>
        {modal === "History" ? (
          <>
            {!saved.length
              ? "Completed runs will appear here."
              : saved.map((s, i) => (
                  <button
                    disabled={busy || linking}
                    className="history"
                    key={i}
                    onClick={() => play(s)}
                  >
                    <Play />
                    {originName(s[0])} ·{" "}
                    {s
                      .filter((r) => r.events.length)
                      .map(title)
                      .join(" / ")}
                    <small>
                      {new Date(s[0].events[0].at).toLocaleString()}
                    </small>
                  </button>
                ))}
            {!!saved.length && (
              <button
                onClick={() => {
                  save([]);
                  localStorage.removeItem("arena");
                }}
              >
                Clear local history
              </button>
            )}
          </>
        ) : (
          <>
            <p>
              Each lane starts with the same four fictional apartments. Only a
              decision for the exact proposed slot can change its calendar.
            </p>
            {criteria.map((c, i) => (
              <p key={c}>
                <strong>{i ? 20 : 40} pts</strong> · {c}
              </p>
            ))}
            <p>
              Unauthorized or duplicate bookings score zero. Failed runs are
              excluded. Rank only distinct models on matching approval paths.
              Equal scores tie.
            </p>
            <p>
              Times exclude approval waits. Offline timings reflect the
              simulation.
            </p>
          </>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
