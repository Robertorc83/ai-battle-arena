import { app } from "./server";
import { apple } from "./apple";
import { createServer } from "vite";
import express from "express";
import type { ChatMessage } from "@tensorpass/aiconnect";

// Optional macOS-only development host. Never mounted by the production server.
const port = Number(process.env.PORT || 4318);
const origin = "http://127.0.0.1:" + port;
const available = ["baseline", "check", "window"];
let active:
  | {
      id: string;
      model: ReturnType<typeof apple>;
      timer: ReturnType<typeof setTimeout>;
      running: boolean;
    }
  | undefined;
function release(id: string) {
  if (!active || active.id !== id) return;
  clearTimeout(active.timer);
  active.model.stop();
  active = undefined;
}
app.post("/apple", express.json({ limit: "8kb" }), async (req, res) => {
  if (req.get("origin") !== origin || !req.is("application/json"))
    return res.sendStatus(403);
  const { id, variant, reply, close } = req.body;
  if (typeof id !== "string" || id.length !== 36) return res.sendStatus(400);
  if (close) {
    release(id);
    return res.sendStatus(204);
  }
  if (!active && available.includes(variant) && reply === undefined)
    active = {
      id,
      model: apple(variant),
      timer: setTimeout(() => release(id), 5 * 60_000),
      running: false,
    };
  if (!active || id !== active.id || active.running) return res.sendStatus(409);
  const current = active;
  current.running = true;
  try {
    const messages: ChatMessage[] =
      typeof reply === "string"
        ? [
            {
              role: "tool",
              name: "result",
              toolCallId: "latest",
              content: JSON.stringify(JSON.parse(reply)),
            },
          ]
        : [];
    res.set("Content-Type", "application/x-ndjson");
    res.on("close", () => {
      if (!res.writableEnded) release(id);
    });
    const result = await current.model.session.chat({
      messages,
      onText: (delta) => {
        res.write(JSON.stringify({ delta }) + "\n");
      },
    });
    res.end(JSON.stringify({ result }) + "\n");
    if (result.finishReason === "stop") release(id);
  } catch {
    res.end(
      JSON.stringify({
        error:
          "Local generation stopped. Check Apple Intelligence availability.",
      }) + "\n",
    );
    release(id);
  } finally {
    current.running = false;
  }
});
app.use(
  (
    await createServer({
      define: { "import.meta.env.VITE_NATIVE": "true" },
      server: { middlewareMode: true, hmr: false },
    })
  ).middlewares,
);
app.listen(port, "127.0.0.1", () =>
  console.log("On-device Arena at " + origin),
);
