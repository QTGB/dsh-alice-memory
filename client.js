/**
 * Browser half of `@local/memory-panel`:
 * Registers a "记忆管理 / Memory" section in DeepSeek Harness Settings.
 */
window.__ModuleLoader__.load({
  id: 'dsh-alice-memory',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useCallback, useMemo } = React

    const NS = 'settings.memory-panel'
    const SECTION_ID = 'memory-panel'
    const CSS_ID = '@local/memory-panel/styles.css'

    const CORE_GET_URL = '/plugins/memory-panel/core'
    const CORE_SAVE_URL = '/plugins/memory-panel/core'
    const OV_LIST_URL = '/plugins/memory-panel/ov-list'
    const OV_FILE_GET_URL = '/plugins/memory-panel/ov-file'
    const OV_FILE_SAVE_URL = '/plugins/memory-panel/ov-file'

    const zh = {
      nav: '记忆管理',
    }
    const en = {
      nav: 'Memory',
    }

    const CSS = `
.mp_root {
  display: flex;
  flex-direction: column;
  gap: 14px;
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 13px;
  line-height: 1.5;
  padding-bottom: 16px;
}
.mp_header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}
.mp_tabs {
  display: inline-flex;
  background: var(--dsw-alias-bg-secondary, rgba(0, 0, 0, 0.04));
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.08));
  border-radius: 10px;
  padding: 3px;
  gap: 2px;
}
.mp_tab {
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #656d76);
  padding: 5px 12px;
  border-radius: 7px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.14s ease;
}
.mp_tab[data-active="true"] {
  background: var(--dsw-alias-bg-primary, #fff);
  color: var(--dsw-alias-label-primary, #1f2328);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}
.mp_statusRow {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.mp_pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.09));
  background: var(--dsw-alias-bg-secondary, rgba(0, 0, 0, 0.03));
  color: var(--dsw-alias-label-secondary, #57606a);
}
.mp_dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #9ca3af;
}
.mp_dot[data-ok="true"] {
  background: #16a34a;
}
.mp_card {
  background: var(--dsw-alias-bg-primary, #fff);
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.1));
  border-radius: 12px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.mp_cardHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.mp_cardTitle {
  font-weight: 600;
  font-size: 13.5px;
  color: var(--dsw-alias-label-primary, #1f2328);
}
.mp_hint {
  font-size: 12px;
  color: var(--dsw-alias-label-secondary, #656d76);
}
.mp_counter {
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary, #656d76);
}
.mp_counter[data-warn="true"] {
  color: #d97706;
  font-weight: 600;
}
.mp_counter[data-over="true"] {
  color: #dc2626;
  font-weight: 600;
}
.mp_textarea {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.14));
  border-radius: 8px;
  padding: 9px 10px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--dsw-alias-label-primary, #1f2328);
  background: var(--dsw-alias-bg-secondary, rgba(0, 0, 0, 0.02));
  resize: vertical;
  outline: none;
}
.mp_textarea:focus {
  border-color: var(--dsw-alias-brand-primary, #2563eb);
  background: var(--dsw-alias-bg-primary, #fff);
}
.mp_actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.mp_btnGroup {
  display: flex;
  align-items: center;
  gap: 8px;
}
.mp_btn {
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.14));
  background: var(--dsw-alias-bg-primary, #fff);
  color: var(--dsw-alias-label-primary, #1f2328);
  border-radius: 8px;
  padding: 6px 13px;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.14s ease, opacity 0.14s ease;
}
.mp_btn:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, 0.05));
}
.mp_btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.mp_btnPrimary {
  background: var(--dsw-alias-brand-primary, #d97757);
  border-color: transparent;
  color: #fff;
}
.mp_btnPrimary:hover:not(:disabled) {
  opacity: 0.9;
  background: var(--dsw-alias-brand-primary, #d97757);
}
.mp_btnDanger {
  color: #dc2626;
  border-color: rgba(220, 38, 38, 0.28);
}
.mp_btnDanger:hover:not(:disabled) {
  background: rgba(220, 38, 38, 0.08);
}
.mp_toast {
  font-size: 12.5px;
  padding: 4px 10px;
  border-radius: 8px;
}
.mp_toast[data-kind="ok"] {
  color: #15803d;
  background: rgba(22, 163, 74, 0.1);
}
.mp_toast[data-kind="err"] {
  color: #dc2626;
  background: rgba(220, 38, 38, 0.1);
}
.mp_ovToolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.mp_search {
  flex: 1;
  min-width: 150px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.14));
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 12.5px;
  background: var(--dsw-alias-bg-primary, #fff);
  color: var(--dsw-alias-label-primary, #1f2328);
  outline: none;
}
.mp_filterPill {
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.12));
  background: transparent;
  color: var(--dsw-alias-label-secondary, #57606a);
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 12px;
  cursor: pointer;
}
.mp_filterPill[data-active="true"] {
  background: var(--dsw-alias-label-primary, #1f2328);
  color: var(--dsw-alias-bg-primary, #fff);
  border-color: transparent;
}
.mp_split {
  display: grid;
  grid-template-columns: 230px minmax(0, 1fr);
  gap: 12px;
  min-height: 360px;
}
.mp_list {
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.1));
  border-radius: 10px;
  overflow-y: auto;
  max-height: 420px;
  background: var(--dsw-alias-bg-primary, #fff);
}
.mp_listItem {
  width: 100%;
  text-align: left;
  border: none;
  border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.06));
  background: transparent;
  padding: 9px 10px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.mp_listItem:last-child {
  border-bottom: none;
}
.mp_listItem:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, 0.04));
}
.mp_listItem[data-active="true"] {
  background: var(--dsw-alias-bg-secondary, rgba(0, 0, 0, 0.06));
}
.mp_itemTitle {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary, #1f2328);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mp_itemMeta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary, #656d76);
}
.mp_badge {
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 10.5px;
  background: var(--dsw-alias-bg-secondary, rgba(0, 0, 0, 0.06));
}
.mp_itemPreview {
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary, #656d76);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mp_editorPane {
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.1));
  border-radius: 10px;
  padding: 12px;
  background: var(--dsw-alias-bg-primary, #fff);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.mp_empty {
  color: var(--dsw-alias-label-secondary, #656d76);
  font-size: 12.5px;
  padding: 24px 12px;
  text-align: center;
}
.mp_link {
  color: var(--dsw-alias-brand-primary, #2563eb);
  text-decoration: none;
  font-size: 12px;
}
.mp_link:hover {
  text-decoration: underline;
}
`

    function ensureStyles() {
      if (typeof document === 'undefined') return
      if (document.getElementById(CSS_ID)) return
      const style = document.createElement('style')
      style.id = CSS_ID
      style.textContent = CSS
      document.head.appendChild(style)
    }

    function MemoryNavIcon(props) {
      const size = props?.size ?? 16
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
        h('path', {
          d: 'M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20',
        }),
        h('path', { d: 'M8 7h6' }),
        h('path', { d: 'M8 11h8' }),
      )
    }

    const CATEGORY_LABELS = {
      all: '全部',
      preferences: '偏好',
      events: '事件',
      entities: '实体',
    }

    function formatShortDate(iso) {
      if (!iso) return ''
      try {
        const d = new Date(iso)
        const m = String(d.getMonth() + 1).padStart(2, '0')
        const day = String(d.getDate()).padStart(2, '0')
        const hh = String(d.getHours()).padStart(2, '0')
        const mm = String(d.getMinutes()).padStart(2, '0')
        return `${m}-${day} ${hh}:${mm}`
      } catch {
        return ''
      }
    }

    function MemorySettingsPanel() {
      const [tab, setTab] = useState('core')

      // Core memory state
      const [coreLoading, setCoreLoading] = useState(true)
      const [coreSaving, setCoreSaving] = useState(false)
      const [userText, setUserText] = useState('')
      const [memoryText, setMemoryText] = useState('')
      const [personaText, setPersonaText] = useState('')
      const [userLimit, setUserLimit] = useState(1400)
      const [memoryLimit, setMemoryLimit] = useState(2200)
      const [agentsBytes, setAgentsBytes] = useState(0)
      const [ovInfo, setOvInfo] = useState(null)
      const [coreToast, setCoreToast] = useState(null)
      const [coreDirty, setCoreDirty] = useState(false)

      // OpenViking list/editor state
      const [ovLoading, setOvLoading] = useState(false)
      const [ovItems, setOvItems] = useState([])
      const [ovCategory, setOvCategory] = useState('all')
      const [ovQuery, setOvQuery] = useState('')
      const [selectedPath, setSelectedPath] = useState(null)
      const [fileContent, setFileContent] = useState('')
      const [fileLoading, setFileLoading] = useState(false)
      const [fileSaving, setFileSaving] = useState(false)
      const [fileDirty, setFileDirty] = useState(false)
      const [ovToast, setOvToast] = useState(null)
      const [confirmDelete, setConfirmDelete] = useState(false)

      useEffect(() => {
        ensureStyles()
      }, [])

      const loadCore = useCallback(async () => {
        setCoreLoading(true)
        setCoreToast(null)
        try {
          const resp = await fetch(CORE_GET_URL, {
            method: 'GET',
            credentials: 'same-origin',
            headers: { accept: 'application/json' },
            cache: 'no-store',
          })
          const data = await resp.json()
          if (!resp.ok || !data?.ok) throw new Error(data?.error || `HTTP ${resp.status}`)
          setUserText(data.user || '')
          setMemoryText(data.memory || '')
          setPersonaText(data.persona || '')
          setUserLimit(data.userLimit || 1400)
          setMemoryLimit(data.memoryLimit || 2200)
          setAgentsBytes(data.agentsBytes || 0)
          setOvInfo(data.openviking || null)
          setCoreDirty(false)
        } catch (err) {
          setCoreToast({ kind: 'err', text: `加载失败：${err?.message ?? err}` })
        } finally {
          setCoreLoading(false)
        }
      }, [])

      const loadOvList = useCallback(async () => {
        setOvLoading(true)
        setOvToast(null)
        try {
          const resp = await fetch(OV_LIST_URL, {
            method: 'GET',
            credentials: 'same-origin',
            headers: { accept: 'application/json' },
            cache: 'no-store',
          })
          const data = await resp.json()
          if (!resp.ok || !data?.ok) throw new Error(data?.error || `HTTP ${resp.status}`)
          setOvItems(Array.isArray(data.items) ? data.items : [])
          if (data.openviking) setOvInfo(data.openviking)
        } catch (err) {
          setOvToast({ kind: 'err', text: `加载记忆库失败：${err?.message ?? err}` })
        } finally {
          setOvLoading(false)
        }
      }, [])

      const openOvFile = useCallback(async (relPath) => {
        setSelectedPath(relPath)
        setConfirmDelete(false)
        setFileLoading(true)
        setOvToast(null)
        try {
          const resp = await fetch(`${OV_FILE_GET_URL}?path=${encodeURIComponent(relPath)}`, {
            method: 'GET',
            credentials: 'same-origin',
            headers: { accept: 'application/json' },
            cache: 'no-store',
          })
          const data = await resp.json()
          if (!resp.ok || !data?.ok) throw new Error(data?.error || `HTTP ${resp.status}`)
          setFileContent(data.content || '')
          setFileDirty(false)
        } catch (err) {
          setOvToast({ kind: 'err', text: `读取文件失败：${err?.message ?? err}` })
        } finally {
          setFileLoading(false)
        }
      }, [])

      useEffect(() => {
        void loadCore()
      }, [loadCore])

      useEffect(() => {
        if (tab === 'openviking' && ovItems.length === 0 && !ovLoading) {
          void loadOvList()
        }
      }, [tab, ovItems.length, ovLoading, loadOvList])

      const handleSaveCore = async () => {
        setCoreSaving(true)
        setCoreToast(null)
        try {
          const resp = await fetch(CORE_SAVE_URL, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({
              user: userText,
              memory: memoryText,
              persona: personaText,
            }),
          })
          const data = await resp.json()
          if (!resp.ok || !data?.ok) throw new Error(data?.error || `HTTP ${resp.status}`)
          setAgentsBytes(data.agentsBytes || 0)
          setCoreDirty(false)
          setCoreToast({ kind: 'ok', text: '已保存到 ~/.dsh/AGENTS.md，新开对话立即生效' })
        } catch (err) {
          setCoreToast({ kind: 'err', text: `保存失败：${err?.message ?? err}` })
        } finally {
          setCoreSaving(false)
        }
      }

      const handleSaveOvFile = async () => {
        if (!selectedPath) return
        setFileSaving(true)
        setOvToast(null)
        try {
          const resp = await fetch(OV_FILE_SAVE_URL, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({
              action: 'save',
              path: selectedPath,
              content: fileContent,
            }),
          })
          const data = await resp.json()
          if (!resp.ok || !data?.ok) throw new Error(data?.error || `HTTP ${resp.status}`)
          setFileDirty(false)
          setOvToast({ kind: 'ok', text: `已保存 ${selectedPath}` })
          void loadOvList()
        } catch (err) {
          setOvToast({ kind: 'err', text: `保存失败：${err?.message ?? err}` })
        } finally {
          setFileSaving(false)
        }
      }

      const handleDeleteOvFile = async () => {
        if (!selectedPath) return
        if (!confirmDelete) {
          setConfirmDelete(true)
          return
        }
        setFileSaving(true)
        setOvToast(null)
        try {
          const resp = await fetch(OV_FILE_SAVE_URL, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({ action: 'delete', path: selectedPath }),
          })
          const data = await resp.json()
          if (!resp.ok || !data?.ok) throw new Error(data?.error || `HTTP ${resp.status}`)
          setOvToast({ kind: 'ok', text: `已删除 ${selectedPath}` })
          setSelectedPath(null)
          setFileContent('')
          setFileDirty(false)
          setConfirmDelete(false)
          void loadOvList()
        } catch (err) {
          setOvToast({ kind: 'err', text: `删除失败：${err?.message ?? err}` })
        } finally {
          setFileSaving(false)
        }
      }

      const filteredItems = useMemo(() => {
        const q = ovQuery.trim().toLowerCase()
        return ovItems.filter((item) => {
          if (ovCategory !== 'all' && item.category !== ovCategory) return false
          if (!q) return true
          return (
            item.name.toLowerCase().includes(q) ||
            item.path.toLowerCase().includes(q) ||
            item.preview.toLowerCase().includes(q)
          )
        })
      }, [ovItems, ovCategory, ovQuery])

      const userLen = userText.trim().length
      const memLen = memoryText.trim().length

      return h(
        'div',
        { className: 'mp_root' },
        // Top header: tabs + OpenViking status pill
        h(
          'div',
          { className: 'mp_header' },
          h(
            'div',
            { className: 'mp_tabs' },
            h(
              'button',
              {
                type: 'button',
                className: 'mp_tab',
                'data-active': String(tab === 'core'),
                onClick: () => setTab('core'),
              },
              '核心记忆 & 人格',
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'mp_tab',
                'data-active': String(tab === 'openviking'),
                onClick: () => setTab('openviking'),
              },
              `OpenViking 记忆库${ovItems.length ? ` (${ovItems.length})` : ''}`,
            ),
          ),
          h(
            'div',
            { className: 'mp_statusRow' },
            h(
              'span',
              { className: 'mp_pill' },
              h('span', { className: 'mp_dot', 'data-ok': String(Boolean(ovInfo?.healthy)) }),
              ovInfo?.healthy
                ? `OpenViking 在线${ovInfo.vlmModel ? ` · ${ovInfo.vlmModel}` : ''}`
                : 'OpenViking 离线',
            ),
            ovInfo?.studioUrl &&
              h(
                'a',
                {
                  className: 'mp_link',
                  href: ovInfo.studioUrl,
                  target: '_blank',
                  rel: 'noreferrer',
                },
                '打开 Studio ↗',
              ),
          ),
        ),

        // Top error banner (visible immediately without scrolling)
        tab === 'core' &&
          coreToast &&
          coreToast.kind === 'err' &&
          h('div', { className: 'mp_toast', 'data-kind': 'err' }, coreToast.text),
        tab === 'openviking' &&
          ovToast &&
          ovToast.kind === 'err' &&
          h('div', { className: 'mp_toast', 'data-kind': 'err' }, ovToast.text),

        // Tab 1: Core Memory & Persona
        tab === 'core' &&
          (coreLoading
            ? h('div', { className: 'mp_empty' }, '正在读取 ~/.dsh/AGENTS.md …')
            : h(
                React.Fragment,
                null,
                h(
                  'div',
                  { className: 'mp_card' },
                  h(
                    'div',
                    { className: 'mp_cardHead' },
                    h('span', { className: 'mp_cardTitle' }, '用户画像（USER · 每次会话必注入）'),
                    h(
                      'span',
                      {
                        className: 'mp_counter',
                        'data-warn': String(userLen > userLimit * 0.85 && userLen <= userLimit),
                        'data-over': String(userLen > userLimit),
                      },
                      `${userLen} / ${userLimit} 字`,
                    ),
                  ),
                  h(
                    'textarea',
                    {
                      className: 'mp_textarea',
                      rows: 5,
                      value: userText,
                      onChange: (e) => {
                        setUserText(e.target.value)
                        setCoreDirty(true)
                      },
                      placeholder: '- 你的称呼、偏好、常用工作流…',
                    },
                  ),
                ),

                h(
                  'div',
                  { className: 'mp_card' },
                  h(
                    'div',
                    { className: 'mp_cardHead' },
                    h('span', { className: 'mp_cardTitle' }, '核心笔记（MEMORY · 每次会话必注入）'),
                    h(
                      'span',
                      {
                        className: 'mp_counter',
                        'data-warn': String(memLen > memoryLimit * 0.85 && memLen <= memoryLimit),
                        'data-over': String(memLen > memoryLimit),
                      },
                      `${memLen} / ${memoryLimit} 字`,
                    ),
                  ),
                  h(
                    'textarea',
                    {
                      className: 'mp_textarea',
                      rows: 6,
                      value: memoryText,
                      onChange: (e) => {
                        setMemoryText(e.target.value)
                        setCoreDirty(true)
                      },
                      placeholder: '- 值得跨会话长期记住的项目约定、环境事实…',
                    },
                  ),
                ),

                h(
                  'div',
                  { className: 'mp_card' },
                  h(
                    'div',
                    { className: 'mp_cardHead' },
                    h('span', { className: 'mp_cardTitle' }, 'Alice 人格设定（第 11 节）'),
                    h('span', { className: 'mp_hint' }, '修改后不影响第 1–10 节操作规范'),
                  ),
                  h(
                    'textarea',
                    {
                      className: 'mp_textarea',
                      rows: 6,
                      value: personaText,
                      onChange: (e) => {
                        setPersonaText(e.target.value)
                        setCoreDirty(true)
                      },
                    },
                  ),
                ),

                h(
                  'div',
                  { className: 'mp_actions' },
                  h(
                    'span',
                    { className: 'mp_hint' },
                    agentsBytes
                      ? `AGENTS.md 总大小：${(agentsBytes / 1024).toFixed(1)} KB / 32 KB`
                      : '',
                  ),
                  h(
                    'div',
                    { className: 'mp_btnGroup' },
                    coreToast &&
                      h(
                        'span',
                        { className: 'mp_toast', 'data-kind': coreToast.kind },
                        coreToast.text,
                      ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'mp_btn',
                        disabled: coreSaving,
                        onClick: () => void loadCore(),
                      },
                      '重新加载',
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'mp_btn mp_btnPrimary',
                        disabled: coreSaving || !coreDirty,
                        onClick: () => void handleSaveCore(),
                      },
                      coreSaving ? '保存中…' : '保存更改',
                    ),
                  ),
                ),
              )),

        // Tab 2: OpenViking Memory Files
        tab === 'openviking' &&
          h(
            React.Fragment,
            null,
            h(
              'div',
              { className: 'mp_ovToolbar' },
              ['all', 'preferences', 'events', 'entities'].map((cat) =>
                h(
                  'button',
                  {
                    key: cat,
                    type: 'button',
                    className: 'mp_filterPill',
                    'data-active': String(ovCategory === cat),
                    onClick: () => setOvCategory(cat),
                  },
                  CATEGORY_LABELS[cat],
                ),
              ),
              h('input', {
                type: 'search',
                className: 'mp_search',
                placeholder: '搜索文件名或摘要…',
                value: ovQuery,
                onChange: (e) => setOvQuery(e.target.value),
              }),
              h(
                'button',
                {
                  type: 'button',
                  className: 'mp_btn',
                  disabled: ovLoading,
                  onClick: () => void loadOvList(),
                },
                ovLoading ? '刷新中…' : '刷新',
              ),
            ),

            h(
              'div',
              { className: 'mp_split' },
              h(
                'div',
                { className: 'mp_list' },
                ovLoading && ovItems.length === 0
                  ? h('div', { className: 'mp_empty' }, '正在扫描记忆库…')
                  : filteredItems.length === 0
                    ? h('div', { className: 'mp_empty' }, '没有匹配的记忆文件')
                    : filteredItems.map((item) =>
                        h(
                          'button',
                          {
                            key: item.path,
                            type: 'button',
                            className: 'mp_listItem',
                            'data-active': String(selectedPath === item.path),
                            onClick: () => void openOvFile(item.path),
                          },
                          h('span', { className: 'mp_itemTitle' }, item.name),
                          h(
                            'span',
                            { className: 'mp_itemMeta' },
                            h(
                              'span',
                              { className: 'mp_badge' },
                              CATEGORY_LABELS[item.category] || item.category,
                            ),
                            h('span', null, formatShortDate(item.updatedAt)),
                          ),
                          item.preview &&
                            h('span', { className: 'mp_itemPreview' }, item.preview),
                        ),
                      ),
              ),

              h(
                'div',
                { className: 'mp_editorPane' },
                !selectedPath
                  ? h('div', { className: 'mp_empty' }, '在左侧点击任意记忆文件即可查看或修改')
                  : fileLoading
                    ? h('div', { className: 'mp_empty' }, '读取中…')
                    : h(
                        React.Fragment,
                        null,
                        h(
                          'div',
                          { className: 'mp_cardHead' },
                          h('span', { className: 'mp_cardTitle' }, selectedPath),
                        ),
                        h('textarea', {
                          className: 'mp_textarea',
                          rows: 14,
                          value: fileContent,
                          onChange: (e) => {
                            setFileContent(e.target.value)
                            setFileDirty(true)
                          },
                        }),
                        h(
                          'div',
                          { className: 'mp_actions' },
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'mp_btn mp_btnDanger',
                              disabled: fileSaving,
                              onClick: () => void handleDeleteOvFile(),
                            },
                            confirmDelete ? '确认删除？再点一次' : '删除此条记忆',
                          ),
                          h(
                            'div',
                            { className: 'mp_btnGroup' },
                            ovToast &&
                              h(
                                'span',
                                { className: 'mp_toast', 'data-kind': ovToast.kind },
                                ovToast.text,
                              ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'mp_btn mp_btnPrimary',
                                disabled: fileSaving || !fileDirty,
                                onClick: () => void handleSaveOvFile(),
                              },
                              fileSaving ? '保存中…' : '保存修改',
                            ),
                          ),
                        ),
                      ),
              ),
            ),
          ),
      )
    }

    return {
      name: 'memory-panel-client',
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => {
          try {
            return ctx.locale.register(NS, { zh, en })
          } catch {
            return () => undefined
          }
        }, 'memory-panel: locale')

        const t = ctx.locale.bind(NS)

        ctx.slots.inject('settings.section', () => {
          const existing = ctx.slots
            .entries('settings.section')
            .some((entry) => entry && entry.id === SECTION_ID)
          if (existing) return () => undefined
          return ctx.slots.register(
            {
              name: 'settings.section',
              id: SECTION_ID,
              order: 99,
              label: () => t('nav'),
              inject: () => ({}),
            },
            MemorySettingsPanel,
          )
        })

        ctx.slots.inject('settings.section.icon', () =>
          ctx.slots.register(
            {
              name: 'settings.section.icon',
              id: SECTION_ID,
              inject: () => ({}),
            },
            MemoryNavIcon,
          ),
        )
      },
    }
  },
})
