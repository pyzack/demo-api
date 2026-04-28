// server.js — SYD demo sandbox API
import express from "express"
import rateLimit from "express-rate-limit"
import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"

const __dirname = dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT ?? 3001
const DEMO_KEY = "sk_test_demo"

app.use(express.json())
app.use(rateLimit({ windowMs: 60 * 1000, max: 60 }))

app.get("/healthz", (_, res) => res.json({ ok: true }))

function checkAuth(req, res) {
  const auth = req.headers.authorization ?? ""
  const token = auth.replace(/^Bearer\s+/, "")
  if (token !== DEMO_KEY) {
    res.status(401).json({ error: "invalid_api_key" })
    return false
  }
  return true
}

app.post("/v1/mcp/tools/get_batch_status", async (req, res) => {
  if (!checkAuth(req, res)) return

  const { batch_id } = req.body ?? {}
  if (typeof batch_id !== "string" || !batch_id) {
    return res.status(400).json({ error: "missing_batch_id" })
  }

  // Allow only DEMO IDs to keep the sandbox bounded
  if (!/^SYD-DEMO-\d{3}$/.test(batch_id)) {
    return res.status(404).json({ error: "batch_not_found", hint: "Try SYD-DEMO-001 through SYD-DEMO-006." })
  }

  try {
    const path = join(__dirname, "batches", `${batch_id}.json`)
    const raw = await readFile(path, "utf8")
    res.json(JSON.parse(raw))
  } catch {
    res.status(404).json({ error: "batch_not_found" })
  }
})

app.listen(PORT, () => console.log(`[SYD demo-api] listening on :${PORT}`))
