# pi-learn-windows

[![learn：作者的 AI 学习系统（点击看原视频）](assets/thumbnail.png)](https://www.youtube.com/watch?v=kzcI5F4tGiU)

一套 [pi](https://github.com/earendil-works/pi) 教学系统的**工作区配置**，适用于 Windows。

本仓库是一份 `.pi` 目录：教学法写在 skill 里，另有几个扩展和三个子 agent 定义。它能让你把 pi 当成一个"会先摸你的底、再按依赖顺序讲"的私人教师。

---

## 来源与授权（先读这段）

- **上游仓库**：<https://github.com/amosblomqvist/learn>
- **作者**：Amos Blomqvist（YouTube [@EeroAlvar](https://www.youtube.com/@EeroAlvar)，视频 [How I Use AI to Learn Things](https://www.youtube.com/watch?v=kzcI5F4tGiU)）
- **本仓库基线**：上游 `main` 分支 commit `7cfd894`（updated thumbnail）
- 上游 README 原文说明这是作者自用、`shared as-is`（按原样分享），**仓库内没有 LICENSE 文件**，按默认规则即保留所有权利。

因此：

- 本仓库**只做了 Windows 平台适配**，不主张对原始设计的任何版权，也不包含原作者的授权声明。
- 想再分发或商用，请先联系原作者取得许可。
- `assets/thumbnail.png` 是上游视频的缩略图，来源同上。

---

## 这是什么

上游的用法是：把这个仓库当成某个学习目录下的 `.pi`，然后在那个目录里启动 pi。pi 会自动加载项目级配置。

| 路径 | 作用 |
|---|---|
| `skills/teach/` | 教学法本体。核心是两条：先锁定"无条件为真"的地基，再让你觉得知识是"自己也能推出来"的，而不是被宣布的 |
| `skills/visualize/` | 需要配图时，把画图活外包给子 agent，并要求它渲染出来自己看一眼再交 |
| `extensions/quiz.ts` | 可评分的选择题工具。有标准答案，能判对错，错选项是诊断探针 |
| `extensions/ask-user-question.ts` | 无标准答案的问题（偏好、方向）走这个弹窗，和 quiz 分工明确 |
| `extensions/md-log.ts` | 把会话镜像成 Markdown，喂给 Obsidian 渲染公式和 mermaid |
| `extensions/visual-tools/` | 给子 agent 用的画图工具：写 / 改 / 渲染 Mermaid 与 SVG |
| `agents/researcher.md` | 子 agent：它对某个事实没把握时，派这个去查证 |
| `agents/mermaid-maker.md` | 子 agent：结构类图（依赖图、流程、时序、状态机、树） |
| `agents/svg-maker.md` | 子 agent：几何类图（坐标、数轴、向量、函数图像） |

---

## 与上游的差异

**所有 18 个上游文件都保留**，没有删减任何能力。改动只有两类：Windows 兼容性，以及把作者个人环境的值换成本机可用的值。

### 代码改动

| 文件 | 改动 | 原因 |
|---|---|---|
| `extensions/visual-tools/tools/_common.ts` | `PATH` 拼接改用 `path.delimiter`；`EXTRA_PATH` 只在 macOS 生效；`CHROME_CANDIDATES` 增加 Windows 版 Chrome 路径 | 上游用 `:` 拼 PATH，在 Windows 上会把 PATH 拼坏；作者只写了 macOS 的 Chrome 路径 |
| `extensions/visual-tools/tools/mermaid_tools.ts` | 渲染改为 `node <mermaid-cli>/src/cli.js` | `node_modules/.bin/mmdc` 在 Windows 上是 `.cmd`，Node 无法直接 spawn |
| `extensions/visual-tools/package.json` | 删除 `devDependencies`（其中含写死的 macOS `file:` 路径）；把宿主包改为可选 peer | 上游指向作者本机 `~/.nvm/...`，`npm install` 会直接报 `EMISSINGTARGET`；同时避免 npm 7+ 把 `@earendil-works/pi-coding-agent` 从 registry 装成实体副本，那会绕过 pi 的模块映射、产生重复类 |
| `extensions/visual-tools/package-lock.json` | 以上游 lock 为基准，只摘掉 `devDependencies` 和随之失效的 3 个条目 | 其余 196 个包的版本全部保持上游锁定值（上游 199），不重新解析、不升级 |
| `agents/researcher.md` | `tools:` 里 `web_fetch` → `fetch_content`，并删掉 `model:` 行 | 本机 web 工具来自 `pi-web-access`，工具名是 `fetch_content`；`openrouter/z-ai/glm-5.3` 本机不可用 |
| `agents/mermaid-maker.md`、`agents/svg-maker.md` | 删掉 `model:` 行 | `anthropic/claude-sonnet-5` 本机不可用，改为跟随会话模型 |
| `.gitignore` | 新增忽略 `/git/`、`/npm/` | 这两个是 pi 安装包产生的缓存目录，不该入库 |

### 新增文件

| 文件 | 作用 |
|---|---|
| `.pi/settings.json` | 声明依赖 `pi-interactive-subagents`；并用包过滤器在本项目内屏蔽两个全局扩展（见下） |
| `extensions/web-tools-bridge.ts` | 把 `web_search` / `fetch_content` / `source_check` / `get_search_content` 映射到 `pi-web-access` 的入口文件 |

### 为什么需要那两个屏蔽

`pi-interactive-subagents` 和常见的 `pi-subagents` 都注册一个叫 `subagent` 的工具，pi 遇到同名工具会**直接报错退出**。`ask-user-question` 同理，若全局已经装了另一份实现就会撞车。

所以 `settings.json` 里用对象形式的包声明，把冲突的全局包在本项目内关掉，同时让本仓库自带的版本生效：

```json
{
  "packages": [
    "git:github.com/amosblomqvist/pi-interactive-subagents",
    { "source": "npm:pi-subagents", "extensions": [] },
    { "source": "npm:@juicesharp/rpiv-ask-user-question", "extensions": [] }
  ]
}
```

后两条按需保留：如果你本机没装那个全局包，删除对应行即可。

`web-tools-bridge.ts` 存在的原因是：`pi-interactive-subagents` 把子 agent 的工具名硬编码解析到 `~/.pi/agent/extensions/web-search/index.ts`，而本机用的是 `pi-web-access`。没有这个桥，`researcher` 声明的 web 工具在子进程里加载不出来，等于不会上网。

---

## 依赖与环境

先用四条命令自检，全部有输出再往下走：

```powershell
pi --version
node -v
tmux -V
bash --version
```

### 必需

| 依赖 | 版本要求 | 为什么需要 | 缺失时的表现 |
|---|---|---|---|
| [pi](https://github.com/earendil-works/pi) | 最新稳定版 | 本配置的宿主，负责加载 `.pi` 下的 skill / 扩展 / agent | 什么都跑不了 |
| Node.js | ≥ 22.12（锁文件里 `puppeteer 25.3.0` 的下限） | 运行 pi 自身、扩展，以及 Mermaid 渲染 | 渲染图片时抛 engine 错误 |
| `tmux` | 任意版本 | 子 agent 在 tmux 分屏里跑；文件 `pi-extension/subagents/tmux.ts` 会检查 `$TMUX` | `subagent` 直接抛 `tmux is required for subagents` |
| `bash` | 任意版本（Git for Windows 自带即可） | 子 agent 的启动脚本是 `.sh`，由 `bash` 执行 | pane 里报「术语 'bash' 不是 cmdlet」 |
| Chrome | 本机安装即可 | `mermaid-cli` 通过 puppeteer 驱动本机 Chrome 截图 | Mermaid 渲染失败 |
| [pi-interactive-subagents](https://github.com/amosblomqvist/pi-interactive-subagents) | 由 `settings.json` 声明 | 子 agent 实现（`subagent` / `subagents_list` / `subagent_message`） | 没有这三个工具，`researcher` 与两个 maker 都无法调用 |
| 一个提供 web 工具集的扩展 | 任意能提供 `web_search` 与全文抓取工具的扩展；本仓库默认适配 `pi-web-access` | `researcher` 靠 `web_search` / `fetch_content` 查资料；`extensions/web-tools-bridge.ts` 把它映射给子进程 | `researcher` 能启动但不会上网，等于废掉 |

### 可选

| 依赖 | 作用 |
|---|---|
| ImageMagick（`magick`） | `svg-maker` 的渲染回退。装了 `rsvg-convert` 时优先用它 |
| Obsidian | 打开 `md-log` 生成的 `.md`，看 LaTeX 公式和 mermaid 真图 |

### Windows 一次性准备

```powershell
# 1. bash 进 PATH（Git for Windows 自带的那份）
scoop shim add bash "$env:USERPROFILE\scoop\apps\git\current\bin\bash.exe"
# 或手动把 C:\Program Files\Git\bin 加入 PATH

# 2. tmux（Windows 上用 psmux 移植版）
scoop install psmux

# 3. visual-tools 的渲染依赖（跳过 Chromium 下载，复用本机 Chrome）
cd .pi\extensions\visual-tools
$env:PUPPETEER_SKIP_DOWNLOAD='1'
npm install

# 4. 可选：SVG 渲染的 ImageMagick 回退
scoop install imagemagick
```

Chrome 路径不需要配置，代码会自动在这些位置查找：

```
%PROGRAMFILES%\Google\Chrome\Application\chrome.exe
%PROGRAMFILES(X86)%\Google\Chrome\Application\chrome.exe
%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe
```

### 关于 web 工具的来源（容易误会的一点）

上游 `learn` 仓库**本身不包含任何 web 工具**。它只在 `agents/researcher.md` 里声明 `tools: web_search, web_fetch`，然后由 `pi-interactive-subagents` 把这几个名字解析到写死的路径：

```
web_search → ~/.pi/agent/extensions/web-search/index.ts
web_fetch  → ~/.pi/agent/extensions/web-fetch/index.ts
```

这两个扩展来自作者的另一个仓库 [pi-config](https://github.com/amosblomqvist/pi-config)，上游默认假设你全局已经装了它们。

本仓库换成复用 `pi-web-access`（工具名是 `web_search` 和 `fetch_content`），所以多了一步：

- `extensions/web-tools-bridge.ts` 把 `web_search` / `fetch_content` / `source_check` / `get_search_content` 映射到 `pi-web-access` 的入口文件
- `agents/researcher.md` 里的 `web_fetch` 改写为 `fetch_content`（frontmatter 与正文各一处）

能力上没有缺失（`fetch_content` 比原 `web_fetch` 功能更多），只是工具名不同。如果你想改用作者原生的那两个扩展，需要把 `pi-config` 的 `extensions/web-search`、`extensions/web-fetch` 放进来，并在本项目里屏蔽 `pi-web-access`（否则两者都注册 `web_search`，pi 会直接报错）。

### 装完怎么确认能用

| 检查项 | 期望结果 |
|---|---|
| `pi -p -a "list your tools"` | 工具列表里出现 `quiz`、`ask_user_question`、`subagent`、`subagents_list`、`subagent_message` |
| 让 agent 调一次 `subagents_list` | 列出 `researcher`、`mermaid-maker`、`svg-maker` 三个 project agent |
| `bash --version`、`tmux -V` | 都有版本输出 |
| `ls .pi\extensions\visual-tools\node_modules\@mermaid-js` | 目录存在 |

---

## 安装

在你想当学习目录的地方，把本仓库 clone 成 `.pi`：

```powershell
mkdir D:\Learn
git clone https://github.com/z50n6/pi-learn-windows D:\Learn\.pi
cd D:\Learn
tmux new -A -s learn "pi"
```

首次进入会询问是否信任项目，选是，否则 `.pi` 下的 skill 和扩展都不加载。

---

## 使用

启动后：

```
/md-log .\learn.md
```

注意这个命令**不会创建文件**，先用 `New-Item` 建一个空的 `.md`，再把它链上。之后讲解正文、题目块、你的回答都会追加进去，用 Obsidian 打开可渲染公式和 mermaid。

然后直接说：「教我 XXX」。

流程是三段：

1. **摸底**：连续用 quiz 找你的认知边界，一直问到某题答错为止，再在边界附近细问
2. **出方案**：散文说清讲什么、按什么顺序，配一张 mermaid 依赖图，然后**停下等你确认**
3. **逐节点教**：每个节点都走"动机 → 建立 → 连边 → quiz 确认"，确认过关才往上盖

中途可以打断：「跳过摸底」「别提问，陈述式讲」「太浅了」。

teach 的 description 是"任何解释场景都触发"，所以在这个目录里问任何技术问题都会被当成一节课。

---

## 键位速查

### 先记住一条规则：焦点在哪，键就给谁

当底部出现 `↑↓ navigate` / `Enter to select` / `Esc to cancel` 这类提示时，说明有一个面板（quiz、ask-user-question、`/settings`、模型选择器）正在拿着键盘焦点。这时的方向键、PageUp、PageDown 都在操作那个面板，**不会滚动正文**。

按 `Esc` 关掉面板，焦点就还给正文，翻页键立刻恢复。

### 滚动正文（fullscreen 模式）

| 操作 | 按键 |
|---|---|
| 向上 / 向下翻一页 | `PageUp` / `PageDown` |
| 回到开头 / 回到末尾并跟随新输出 | `ctrl+home` / `ctrl+end` |
| 上一条 / 下一条提问 | `ctrl+up` / `ctrl+down` |
| 搜索正文 | `ctrl+f`，`Enter` 下一个，`Esc` 关闭 |
| 展开 / 折叠工具输出 | `ctrl+o` |

`ctrl+home`、`ctrl+end` 不受上面的焦点规则影响，面板开着也能用。

### 答题（quiz 与 ask-user-question）

| 操作 | quiz | ask-user-question |
|---|---|---|
| 上下选 | `↑` `↓` | `↑` `↓` |
| 提交 | `Enter` | `Enter` |
| 多选勾选 | `Space` | `Space` |
| 写备注 | `Tab` 进备注栏 | 同左 |
| 备注栏内换行 | `ctrl+j` | `ctrl+j` |
| 备注栏回到选项 | `Enter` | `Enter` |
| 取消 | `Esc` | `Esc` |

quiz 每题会自动多一个 `I don't know` 选项，选它不算答错，而是告诉 agent 这里确实有空白。

### tmux

| 操作 | 按键 |
|---|---|
| 脱离（pi 继续跑） | `ctrl+b` 然后 `d` |
| 回来 | `tmux attach -t learn` |
| 当前 pane 临时最大化 / 恢复 | `ctrl+b` 然后 `z` |
| 复制模式（只能翻 pi 启动之前的输出） | `ctrl+b` 然后 `[` |

pi 在 fullscreen 模式下使用终端的备用屏幕，正文不在 tmux 的历史缓冲里，所以 `ctrl+b [` 翻不到 pi 的内容，翻正文请用上面的 PageUp / `ctrl+home`。
