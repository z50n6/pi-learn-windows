# pi-learn-windows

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
| `extensions/visual-tools/package.json` | 删除 `devDependencies` 里写死的 macOS `file:` 路径 | 上游指向作者本机 `~/.nvm/...`，`npm install` 会直接报 `EMISSINGTARGET` |
| `extensions/visual-tools/package-lock.json` | 按上面的 `package.json` 重新生成 | 原 lock 同样含上述路径 |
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

## 依赖

必需：

| 依赖 | 说明 |
|---|---|
| [pi](https://github.com/earendil-works/pi) | 本配置的宿主 |
| [pi-interactive-subagents](https://github.com/amosblomqvist/pi-interactive-subagents) | 子 agent 实现，`settings.json` 已声明，pi 启动时自动安装 |
| `tmux` | 子 agent 在 tmux 分屏里跑。未安装时 `subagent` 会直接抛错 |
| `bash` | 子 agent 的启动脚本是 `.sh`，由 `bash` 执行 |
| Chrome | Mermaid 渲染需要（`mermaid-cli` 用 puppeteer 驱动本机 Chrome） |

Windows 上额外需要的准备：

```powershell
# 1. bash 进入 PATH（git 自带的那份即可）
scoop shim add bash "C:\Users\<你>\scoop\apps\git\current\bin\bash.exe"

# 2. 装 visual-tools 的输出依赖（Chromium 下载可跳过，用本机 Chrome）
cd .pi\extensions\visual-tools
$env:PUPPETEER_SKIP_DOWNLOAD='1'
npm install

# 3. 可选：SVG 渲染优先用 rsvg-convert，没有则回退 ImageMagick 的 magick
scoop install imagemagick
```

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

## 已知限制

- **没验证过的部分**：两个 maker 的完整闭环（子 agent 写图 → 渲染 → 自己看图 → 发布到 `viz/`）只验证了底层渲染命令，端到端流程、tmux 分屏布局（`even-horizontal`）、`/md-log` 写盘、弹窗交互都还没在实际 TUI 里跑过。
- **终端宽度**：pi 内联渲染 mermaid 时，宽度不够会降级成源码并提示 `needs N columns`。tmux 分屏后宽度减半，容易触发。图仍写入 `.md`，Obsidian 里正常渲染。
- **上游跟进**：本仓库是快照，不含上游的 git 历史。要跟进上游更新，需手工对比 <https://github.com/amosblomqvist/learn> 的后续提交。
- **`visual-tools` 依赖较重**：`mermaid-cli` + puppeteer 约 190 个包。如果你只用教学部分（讲解 + quiz + 依赖图），可以删掉 `extensions/visual-tools/`、两个 maker agent 和 `skills/visualize/`，teach 的依赖图是主会话直接写 mermaid 代码块，不依赖它们。
