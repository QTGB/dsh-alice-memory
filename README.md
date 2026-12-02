# dsh-alice-memory

DeepSeek Harness Desktop 的**记忆管理**设置页插件：在「设置 → 记忆管理」中直接可视化查看、编辑与维护：

1. **Hermes 风格核心记忆（每次会话必注入）**
   - 直接读写 `~/.dsh/AGENTS.md` 中的 **用户画像（USER，上限 1,400 字）**、**核心笔记（MEMORY，上限 2,200 字）** 与 **人格设定（第 11 节）**。
   - 实时字数统计、超限提醒、原子写入，只修改记忆/人格区块，不破坏 `AGENTS.md` 前置操作规范。
   - 新电脑首次保存时若 `~/.dsh/AGENTS.md` 不存在或尚无标记区块，会自动初始化。
2. **本地 OpenViking 记忆库管理**（可选，装了 OpenViking 时自动启用）
   - 实时显示本地 OpenViking（`http://127.0.0.1:1933`）在线状态与当前提取模型，并附带一键跳转 Studio 链接。
   - 按 `偏好 / 事件 / 实体` 分类筛选、关键词搜索，直接编辑或删除 `~/.openviking/data/viking/default/user/default/memories/` 下的 Markdown 记忆文件。

---

## 安装方式（DeepSeek Harness Desktop）

### 方式一：在客户端「插件」页安装（推荐）
1. 打开 DeepSeek Harness Desktop → 左侧 **插件** → **添加插件**。
2. 输入以下包地址并安装：
   ```
   github:QTGB/dsh-alice-memory
   ```
3. 完全退出客户端（右键系统托盘退出），重新打开后即可在 **设置 → 记忆管理** 中使用。

### 方式二：手动配置 `desktop/package.json`
编辑 `~/.dsh/profiles/desktop/package.json`：

- 在 `dsh.profile.bundles` 数组中加入：
  ```json
  "dsh-alice-memory"
  ```
- 在 `dependencies` 中加入：
  ```json
  "dsh-alice-memory": "github:QTGB/dsh-alice-memory"
  ```
  （如果是本地克隆开发，可用 `"link:D:/AI/plugins/memory-panel"` 并在 `node_modules/` 下创建同名目录联接。）

保存后重启 DeepSeek Harness 即可。

---

## 目录说明

- `entry.js`：后端路由（基于 `ctx.webServer.register` 挂载 `/plugins/memory-panel/*`）
- `client.js`：前端设置页（注册 `settings.section` 与 `settings.section.icon`）
- `cordis.patch.yml`：DSH 插件 bundle 注入声明
- `locale/zh.json`、`locale/en.json`：插件名称与描述本地化

## 隐私与安全

- 本插件**不包含任何 API Key、凭据或个人记忆内容**，所有读写仅针对本机 `~/.dsh/AGENTS.md` 与 `~/.openviking/data/.../memories/`。
- 文件读写路由内置路径越界校验，仅允许操作 OpenViking `memories/` 目录内的 `.md` 文件。

## License

MIT
