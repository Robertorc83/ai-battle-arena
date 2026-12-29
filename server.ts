import express from "express";
import { Lane, tools } from "./catalog";
import { pathToFileURL } from "node:url";
export const app = express();
const lanes = new Map<string, Lane>();
app.disable("x-powered-by");
app.use((_, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
  });
  next();
});
app.use(
  "/api",
  (req, res, next) => {
    const origin = req.get("origin");
    if (
      origin &&
      (!URL.canParse(origin) || new URL(origin).host !== req.get("host"))
    )
      return res.sendStatus(403);
    res.set("Cache-Control", "no-store");
    next();
  },
  express.json({ limit: "16kb" }),
);
app.post("/api/lane", (req, res) => {
  if (lanes.size >= 1000 || !req.is("application/json"))
    return res.sendStatus(429);
  const id = crypto.randomUUID(),
    lane = new Lane();
  lanes.set(id, lane);
  setTimeout(() => lanes.delete(id), 30 * 60_000).unref();
  res.json({ id, key: lane.key });
});
app.post("/api/:id/:action", (req, res) => {
  const lane = lanes.get(req.params.id),
    action = req.params.action;
  if (!lane) return res.sendStatus(404);
  const body = req.body ?? {};
  if (action !== "mcp") {
    if (req.get("x-key") !== lane.key) return res.sendStatus(403);
    try {
      if (action === "proposal") return res.json(lane.propose(body));
      if (action === "decision") return res.json(lane.decide(body));
      if (action === "state")
        return res.json({ booking: lane.booking ?? null });
      return res.sendStatus(404);
    } catch {
      return res.status(409).json({ error: "Invalid or repeated request" });
    }
  }
  const { method, id, params } = body;
  if (id === undefined) return res.sendStatus(202);
  const reply = (result: unknown) => res.json({ jsonrpc: "2.0", id, result });
  switch (method) {
    case "initialize":
      return reply({
        protocolVersion: "2025-11-25",
        capabilities: { tools: {} },
        serverInfo: { name: "showings", version: "1.0.0" },
      });
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools });
    case "tools/call": {
      const out = lane.call(
        String(params?.name),
        params?.arguments,
        req.get("x-request-id"),
      );
      return reply({
        content: [{ type: "text", text: JSON.stringify(out) }],
        isError: "error" in out,
      });
    }
    default:
      return res.json({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: "Method not found" },
      });
  }
});
app.use("/api", (_, res) => res.sendStatus(405));
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (process.argv.includes("--prod")) app.use(express.static("dist"));
  else
    app.use(
      (
        await import("vite").then((v) =>
          v.createServer({ server: { middlewareMode: true, hmr: false } }),
        )
      ).middlewares,
    );
  app.listen(
    Number(process.env.PORT || 4317),
    process.env.HOST || "127.0.0.1",
    () => console.log("Arena ready"),
  );
}
