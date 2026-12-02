/**
 * Host half of the `@local/memory-panel` DeepSeek Harness plugin.
 *
 * Registers same-origin HTTP routes on `ctx.webServer` (exact same mechanism
 * as `dsh-grok-kit`):
 *  - GET/POST /plugins/memory-panel/core    : read & edit Alice persona + Hermes core memory in ~/.dsh/AGENTS.md
 *  - GET      /plugins/memory-panel/ov-list : list OpenViking memory markdown files
 *  - GET/POST /plugins/memory-panel/ov-file : read, edit, or delete an OpenViking memory markdown file
 */
import fsp from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

export const name = 'memory-panel'

const CORE_PATH = '/plugins/memory-panel/core'
const OV_LIST_PATH = '/plugins/memory-panel/ov-list'
const OV_FILE_PATH = '/plugins/memory-panel/ov-file'

const PERSONA_HEADING = '## 11. 人格设定（Alice）'
const MEMORY_START_MARKER = '<!-- HERMES-MEMORY-START -->'
const MEMORY_END_MARKER = '<!-- HERMES-MEMORY-END -->'
const USER_HEADING_RE = /^### 用户画像（USER[^\n]*）\s*$/m
const MEMORY_HEADING_RE = /^### 核心笔记（MEMORY[^\n]*）\s*$/m

const USER_LIMIT = 1400
const MEMORY_LIMIT = 2200
const MAX_BODY_BYTES = 2 * 1024 * 1024

function getDshHome() {
  return process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
}

function getAgentsPath() {
  return path.join(getDshHome(), 'AGENTS.md')
}

function getOvRoot() {
  return path.join(os.homedir(), '.openviking')
}

function getOvMemoriesDir() {
  return path.join(getOvRoot(), 'data', 'viking', 'default', 'user', 'default', 'memories')
}

function sendJson(res, status, value) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  res.end(JSON.stringify(value))
}

async function readJsonBody(req) {
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    total += buf.length
    if (total > MAX_BODY_BYTES) {
      throw new Error('请求体过大')
    }
    chunks.push(buf)
  }
  const text = Buffer.concat(chunks).toString('utf8').trim()
  if (!text) return {}
  return JSON.parse(text)
}

async function atomicWriteUtf8(filePath, content) {
  const dir = path.dirname(filePath)
  await fsp.mkdir(dir, { recursive: true })
  const tmpPath = `${filePath}.tmp.${process.pid}.${Date.now()}`
  await fsp.writeFile(tmpPath, content, 'utf8')
  await fsp.rename(tmpPath, filePath)
}

function normalizeNewlines(text) {
  return text.replace(/\r\n/g, '\n')
}

function parseAgentsSections(rawText) {
  const text = normalizeNewlines(rawText)
  const memStartIdx = text.indexOf(MEMORY_START_MARKER)
  const memEndIdx = text.indexOf(MEMORY_END_MARKER)
  const personaIdx = text.indexOf(PERSONA_HEADING)

  let persona = ''
  if (personaIdx !== -1) {
    const bodyStart = text.indexOf('\n', personaIdx)
    const endIdx = memStartIdx !== -1 && memStartIdx > personaIdx ? memStartIdx : text.length
    if (bodyStart !== -1 && bodyStart < endIdx) {
      persona = text.slice(bodyStart + 1, endIdx).trim()
    }
  }

  let user = ''
  let memory = ''
  if (memStartIdx !== -1 && memEndIdx !== -1 && memEndIdx > memStartIdx) {
    const block = text.slice(memStartIdx + MEMORY_START_MARKER.length, memEndIdx)
    const userMatch = USER_HEADING_RE.exec(block)
    const memMatch = MEMORY_HEADING_RE.exec(block)

    if (userMatch) {
      const uStart = userMatch.index + userMatch[0].length
      const uEnd = memMatch && memMatch.index > uStart ? memMatch.index : block.length
      user = block.slice(uStart, uEnd).trim()
    }
    if (memMatch) {
      const mStart = memMatch.index + memMatch[0].length
      memory = block.slice(mStart).trim()
    }
  }

  return {
    persona,
    user,
    memory,
    hasPersonaSection: personaIdx !== -1,
    hasMemorySection: memStartIdx !== -1 && memEndIdx !== -1 && memEndIdx > memStartIdx,
  }
}

function buildDefaultMemorySection(user, memory) {
  return (
    `${MEMORY_START_MARKER}\n` +
    `## 12. 核心记忆（Hermes 风格 · 每次会话必注入）\n\n` +
    `本区块由用户与助手共同维护，每次新会话自动随 \`~/.dsh/AGENTS.md\` 全量加载，与 OpenViking 语义记忆库互补。\n\n` +
    `### 维护规则\n` +
    `1. **编辑边界**：更新记忆时，只能修改 \`${MEMORY_START_MARKER}\` 以下的 \`用户画像\` 与 \`核心笔记\` 两个子区块，**严禁改动本文件此前章节内容**。\n` +
    `2. **何时写入**：当用户明确要求「记住」、纠正偏好或工作习惯、或确认了值得跨会话保留的环境/项目约定时，主动编辑本区块写入；一次性任务进度、临时排错过程不要写入。\n` +
    `3. **容量与自压缩**：\`用户画像\` 控制在 **1,400 字以内**，\`核心笔记\` 控制在 **2,200 字以内**。接近或超出上限时，先合并、精简或删除过时条目后再写入。\n` +
    `4. **随时可手改**：用户可直接编辑下方任意条目，下次对话立即生效。\n\n` +
    `### 用户画像（USER，上限 1,400 字）\n` +
    `${(user || '').trim()}\n\n` +
    `### 核心笔记（MEMORY，上限 2,200 字）\n` +
    `${(memory || '').trim()}\n` +
    `${MEMORY_END_MARKER}`
  )
}

function updateAgentsSections(rawText, { persona, user, memory }) {
  const useCrlf = rawText.includes('\r\n')
  let text = normalizeNewlines(rawText)

  let memStartIdx = text.indexOf(MEMORY_START_MARKER)
  let memEndIdx = text.indexOf(MEMORY_END_MARKER)

  // Auto-initialize memory block on a fresh PC where AGENTS.md has no markers yet
  if (memStartIdx === -1 || memEndIdx === -1 || memEndIdx <= memStartIdx) {
    const base = text.trimEnd()
    const parts = []
    if (base) parts.push(base)
    if (typeof persona === 'string' && persona.trim() && text.indexOf(PERSONA_HEADING) === -1) {
      parts.push(`${PERSONA_HEADING}\n\n${persona.trim()}`)
    }
    parts.push(buildDefaultMemorySection(user, memory))
    const built = `${parts.join('\n\n')}\n`
    return useCrlf ? built.replace(/\n/g, '\r\n') : built
  }

  const beforeMem = text.slice(0, memStartIdx + MEMORY_START_MARKER.length)
  const memBlock = text.slice(memStartIdx + MEMORY_START_MARKER.length, memEndIdx)
  const afterMem = text.slice(memEndIdx)

  const userMatch = USER_HEADING_RE.exec(memBlock)
  const memMatch = MEMORY_HEADING_RE.exec(memBlock)
  if (!userMatch || !memMatch || memMatch.index <= userMatch.index) {
    throw new Error('未在核心记忆区块中找到 USER / MEMORY 子标题')
  }

  const blockHeader = memBlock.slice(0, userMatch.index)
  const userHeading = userMatch[0]
  const memHeading = memMatch[0]

  const nextUser =
    typeof user === 'string'
      ? user.trim()
      : memBlock.slice(userMatch.index + userHeading.length, memMatch.index).trim()
  const nextMemory =
    typeof memory === 'string'
      ? memory.trim()
      : memBlock.slice(memMatch.index + memHeading.length).trim()

  const rebuiltMemBlock = `${blockHeader}${userHeading}\n${nextUser}\n\n${memHeading}\n${nextMemory}\n`
  text = `${beforeMem}${rebuiltMemBlock}${afterMem}`

  if (typeof persona === 'string') {
    const pIdx = text.indexOf(PERSONA_HEADING)
    const newMemStart = text.indexOf(MEMORY_START_MARKER)
    if (pIdx !== -1 && newMemStart > pIdx) {
      const prefix = text.slice(0, pIdx)
      const suffix = text.slice(newMemStart)
      text = `${prefix}${PERSONA_HEADING}\n\n${persona.trim()}\n\n${suffix}`
    } else if (persona.trim() && newMemStart !== -1) {
      const prefix = text.slice(0, newMemStart).trimEnd()
      const suffix = text.slice(newMemStart)
      text = `${prefix ? `${prefix}\n\n` : ''}${PERSONA_HEADING}\n\n${persona.trim()}\n\n${suffix}`
    }
  }

  return useCrlf ? text.replace(/\n/g, '\r\n') : text
}

async function probeOpenViking() {
  const result = {
    healthy: false,
    version: null,
    vlmModel: null,
    vlmMode: 'unknown',
    studioUrl: 'http://127.0.0.1:1933/studio',
  }

  try {
    const rawConf = await fsp.readFile(path.join(getOvRoot(), 'ov.conf'), 'utf8')
    const conf = JSON.parse(rawConf)
    const apiBase = String(conf?.vlm?.api_base ?? '')
    result.vlmModel = conf?.vlm?.model ?? null
    result.vlmMode = apiBase.includes('127.0.0.1') || apiBase.includes('localhost') ? 'local' : 'api'
  } catch {
    // ignore
  }

  try {
    const ac = new AbortController()
    const timer = setTimeout(() => ac.abort(), 1800)
    const resp = await fetch('http://127.0.0.1:1933/health', { signal: ac.signal })
    clearTimeout(timer)
    if (resp.ok) {
      const data = await resp.json()
      result.healthy = Boolean(data?.healthy || data?.status === 'ok')
      result.version = data?.version ?? null
    }
  } catch {
    result.healthy = false
  }

  return result
}

function resolveSafeMemoryPath(relPath) {
  if (typeof relPath !== 'string' || relPath.trim() === '') {
    throw new Error('文件路径不能为空')
  }
  const normalized = relPath.replace(/\\/g, '/').replace(/^\/+/, '')
  if (normalized.includes('..') || !normalized.toLowerCase().endsWith('.md')) {
    throw new Error('非法记忆文件路径')
  }
  const baseDir = path.resolve(getOvMemoriesDir())
  const fullPath = path.resolve(baseDir, normalized)
  const relCheck = path.relative(baseDir, fullPath)
  if (relCheck.startsWith('..') || path.isAbsolute(relCheck)) {
    throw new Error('路径越界，已拒绝访问')
  }
  return { baseDir, fullPath, relPath: relCheck.replace(/\\/g, '/') }
}

async function scanOpenVikingMemories() {
  const baseDir = getOvMemoriesDir()
  const items = []

  async function walk(dir) {
    let entries
    try {
      entries = await fsp.readdir(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        await walk(fullPath)
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
        if (entry.name.startsWith('.')) continue
        try {
          const stat = await fsp.stat(fullPath)
          const raw = await fsp.readFile(fullPath, 'utf8')
          const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/')
          const parts = relPath.split('/')
          const category = parts.length > 1 ? parts[0] : 'other'
          const previewLine =
            raw
              .replace(/<!--[\s\S]*?-->/g, '')
              .split(/\r?\n/)
              .map((l) => l.trim().replace(/^[-*#>\s]+/, ''))
              .find((l) => l.length > 0) || ''
          items.push({
            path: relPath,
            name: entry.name.replace(/\.md$/i, ''),
            category,
            size: stat.size,
            updatedAt: stat.mtime.toISOString(),
            preview: previewLine.slice(0, 120),
          })
        } catch {
          // skip unreadable file
        }
      }
    }
  }

  await walk(baseDir)
  items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return items
}

async function readAgentsFileOrEmpty(agentsPath) {
  try {
    return await fsp.readFile(agentsPath, 'utf8')
  } catch (err) {
    if (err && err.code === 'ENOENT') return ''
    throw err
  }
}

export function apply(ctx) {
  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(() => {
      const routes = [
        webCtx.webServer.register({
          kind: 'exact',
          path: CORE_PATH,
          handler: async (req, res) => {
            if (req.method === 'GET') {
              try {
                const agentsPath = getAgentsPath()
                const raw = await readAgentsFileOrEmpty(agentsPath)
                const parsed = parseAgentsSections(raw)
                const ov = await probeOpenViking()
                return sendJson(res, 200, {
                  ok: true,
                  agentsPath,
                  agentsBytes: Buffer.byteLength(raw, 'utf8'),
                  userLimit: USER_LIMIT,
                  memoryLimit: MEMORY_LIMIT,
                  ...parsed,
                  openviking: ov,
                })
              } catch (error) {
                return sendJson(res, 500, {
                  ok: false,
                  error: String(error?.message ?? error),
                })
              }
            }
            if (req.method === 'POST') {
              try {
                const body = await readJsonBody(req)
                const agentsPath = getAgentsPath()
                const raw = await readAgentsFileOrEmpty(agentsPath)
                const next = updateAgentsSections(raw, {
                  persona: body?.persona,
                  user: body?.user,
                  memory: body?.memory,
                })
                await atomicWriteUtf8(agentsPath, next)
                const parsed = parseAgentsSections(next)
                return sendJson(res, 200, {
                  ok: true,
                  agentsPath,
                  agentsBytes: Buffer.byteLength(next, 'utf8'),
                  ...parsed,
                })
              } catch (error) {
                return sendJson(res, 400, {
                  ok: false,
                  error: String(error?.message ?? error),
                })
              }
            }
            return sendJson(res, 405, { ok: false, error: 'method not allowed' })
          },
        }),

        webCtx.webServer.register({
          kind: 'exact',
          path: OV_LIST_PATH,
          handler: async (req, res) => {
            if (req.method !== 'GET') {
              return sendJson(res, 405, { ok: false, error: 'method not allowed' })
            }
            try {
              const [items, ov] = await Promise.all([scanOpenVikingMemories(), probeOpenViking()])
              return sendJson(res, 200, {
                ok: true,
                baseDir: getOvMemoriesDir(),
                items,
                openviking: ov,
              })
            } catch (error) {
              return sendJson(res, 500, {
                ok: false,
                error: String(error?.message ?? error),
              })
            }
          },
        }),

        webCtx.webServer.register({
          kind: 'exact',
          path: OV_FILE_PATH,
          handler: async (req, res) => {
            if (req.method === 'GET') {
              try {
                const url = new URL(req.url || '/', 'http://127.0.0.1')
                const relParam = url.searchParams.get('path') || ''
                const { fullPath, relPath } = resolveSafeMemoryPath(relParam)
                const [content, stat] = await Promise.all([
                  fsp.readFile(fullPath, 'utf8'),
                  fsp.stat(fullPath),
                ])
                return sendJson(res, 200, {
                  ok: true,
                  path: relPath,
                  content,
                  size: stat.size,
                  updatedAt: stat.mtime.toISOString(),
                })
              } catch (error) {
                return sendJson(res, 400, {
                  ok: false,
                  error: String(error?.message ?? error),
                })
              }
            }
            if (req.method === 'POST') {
              try {
                const body = await readJsonBody(req)
                const { fullPath, relPath } = resolveSafeMemoryPath(body?.path)
                if (body?.action === 'delete') {
                  await fsp.unlink(fullPath)
                  return sendJson(res, 200, { ok: true, deleted: true, path: relPath })
                }
                if (typeof body?.content !== 'string') {
                  return sendJson(res, 400, { ok: false, error: '缺少 content 字段' })
                }
                await atomicWriteUtf8(fullPath, body.content)
                const stat = await fsp.stat(fullPath)
                return sendJson(res, 200, {
                  ok: true,
                  path: relPath,
                  size: stat.size,
                  updatedAt: stat.mtime.toISOString(),
                })
              } catch (error) {
                return sendJson(res, 400, {
                  ok: false,
                  error: String(error?.message ?? error),
                })
              }
            }
            return sendJson(res, 405, { ok: false, error: 'method not allowed' })
          },
        }),
      ]
      return () => {
        for (const dispose of routes) dispose()
      }
    }, 'memory-panel: webServer routes')
  })
}
