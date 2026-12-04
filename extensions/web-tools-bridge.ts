/**
 * Bridge for pi-interactive-subagents: its child-session loader resolves an
 * allowlisted tool name to a hardcoded file under ~/.pi/agent/extensions/
 * (web-search/index.ts, web-fetch/index.ts) and only falls back to runtime
 * registration when that file is absent. This machine uses pi-web-access, so
 * map the names researcher.md asks for onto that package's entry instead.
 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent"
import { existsSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"

const WEB_ACCESS = join(homedir(), ".pi/agent/npm/node_modules/pi-web-access/dist/index.js")
const TOOL_NAMES = ["web_search", "fetch_content", "source_check", "get_search_content"]

export default function (pi: ExtensionAPI) {
  pi.on("session_start", async () => {
    const api = (globalThis as any).__pi_interactive_subagents
    if (!api?.registerToolExtension || !existsSync(WEB_ACCESS)) return
    for (const name of TOOL_NAMES) {
      try {
        api.registerToolExtension(name, WEB_ACCESS)
      } catch {
        // already registered under another path; not fatal for the mapping
      }
    }
  })
}
