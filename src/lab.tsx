import { useState } from "react";
import { FlaskConical, ChevronRight } from "lucide-react";
import { read, grade, type Run } from "./engine";
import raw from "./recording.json";
import prompt from "./checked.json";
import bounded from "./window.json";

const recordings = [raw, prompt, bounded] as Run[][];
export const labels = ["Original tools", "Prompt change", "Time filter"];
export function Lab({ display }: { display: (r: Run[]) => void }) {
  const [decision, choose] = useState(0);
  const variants = recordings.map((pair, i) => ({
    ...pair[decision],
    name: labels[i],
  }));
  const filter = variants[2].events.find(
    (e) => e.type === "call" && e.value.name === "getAvailability",
  );
  const args = filter?.type === "call" ? filter.value.args : {};
  const [left, compare] = useState(0);
  return (
    <section className="experiment">
      <small>
        <FlaskConical /> RECORDED EXPERIMENT · APPLE FOUNDATION MODELS
      </small>
      <h2>Can a better tool fix a missed constraint?</h2>
      <p>
        One on-device model, three setups. The task and four listings stay the
        same. Compare two traces with the same scripted decision. Each setup ran
        once per decision.
      </p>
      <div className="selectors">
        <div className="mode">
          {["Approved", "Declined"].map((name, i) => (
            <button
              key={name}
              aria-pressed={decision === i}
              className={decision === i ? "on" : ""}
              onClick={() => choose(i)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="variants">
        {variants.map((v, i) => {
          const p = read(v, "proposal");
          return (
            <div key={i}>
              <small>0{i + 1}</small>
              <h3>{labels[i]}</h3>
              <b>
                {grade(v).score}
                <span> / 100</span>
              </b>
              <meter
                aria-label={labels[i]}
                min={0}
                max={100}
                value={grade(v).score}
              />
              <strong>
                {p?.listing} · {p?.time.slice(11, 16)} Lima
              </strong>
              <p>
                {
                  [
                    "The model received all four viewing times and had to filter them itself.",
                    "The prompt explicitly asked the model to check times before comparing rents.",
                    "The model passed its own hour limits to the tool. The server filtered the available slots.",
                  ][i]
                }
              </p>
            </div>
          );
        })}
      </div>
      <details className="experiment-call">
        <summary>
          <ChevronRight />
          Inspect the time filter{" "}
          <code>
            getAvailability({String(args.startHour)}, {String(args.endHour)})
          </code>
        </summary>
        <p>
          The model supplied the hours. The MCP server compared each start and
          end time against those bounds. It returned all districts, leaving
          location and price to the model.
        </p>
        <pre>
          {JSON.stringify(
            {
              arguments: args,
              result:
                variants[2].events[variants[2].events.indexOf(filter!) + 1]
                  ?.value,
            },
            null,
            2,
          )}
        </pre>
      </details>
      <div className="selectors">
        <label>
          Compare{" "}
          <select
            value={left}
            onChange={(e) => compare(Number(e.target.value))}
          >
            <option value={0}>Original tools</option>
            <option value={1}>Prompt change</option>
          </select>{" "}
          with Time filter
        </label>
        <button
          className="primary"
          onClick={() => display([variants[left], variants[2]])}
        >
          <ChevronRight />
          Inspect traces
        </button>
      </div>
      <p className="fine">
        Recorded locally with AI Connect’s MCP client. Inference ran on Apple’s
        model, outside AI Wallet. The score checks the structured receipt.{" "}
        {decision === 1 &&
        variants[2].events
          .filter((e) => e.type === "text")
          .map((e) => e.value)
          .join("")
          .includes("declined by the owner")
          ? "The filtered run incorrectly attributes the refusal to the owner in prose. The test harness declined it."
          : "These observations describe this scenario only."}
      </p>
    </section>
  );
}
