# SkillHub

跨平台 AI Agent Skills 轻量级中央仓库，面向 Codex、Claude Code、Gemini CLI、Antigravity、dsh（DeepSeek Harness）、WorkBuddy / CodeBuddy 统一保存、维护与按需挂载 Skills。

**核心原则**：原件只存 SkillHub（`external/` 放上游原版，`custom/` 放自写与本地魔改）· 元数据集中记在 `registry/skills.json` · 业务项目仅建本机软链接且不复制 · 通过私有 Git 仓库多设备同步 · 完整执行协议与安全边界见 [AGENTS.md](AGENTS.md)。

![SkillHub 机制](docs/skillhub-mechanism.svg)

## 目录结构

```text
SkillHub/
  AGENTS.md                 # Agent 操作协议与安全边界（唯一行为准绳）
  README.md                 # 人类快速上手说明
  external/                 # 与上游同步的外部 Skills
  custom/                   # 用户自写 Skills 与本地魔改 Skills
  registry/skills.json      # Skill 索引、来源、魔改溯源与组合包（bundles）
  scripts/doctor.py         # 仓库一致性与项目挂载体检脚本（零依赖）
  docs/                     # 机制图与补充材料
```

## 初始化新设备

1. 克隆私有仓库并设置环境变量 `SKILLHUB_HOME`：

```powershell
# Windows PowerShell
git clone <your-private-repo-url> C:\Users\<you>\Desktop\Projects\SkillHub
[Environment]::SetEnvironmentVariable("SKILLHUB_HOME", "C:\Users\<you>\Desktop\Projects\SkillHub", "User")
```

```bash
# macOS / Linux（建议写入 ~/.zshrc 或 ~/.bashrc）
git clone <your-private-repo-url> "$HOME/GitHub/SkillHub"
export SKILLHUB_HOME="$HOME/GitHub/SkillHub"
```

2. 在你使用的各 Harness 全局规则（如 Codex/dsh 的 `AGENTS.md`、Claude 的 `~/.claude/CLAUDE.md`、Gemini CLI 的 `~/.gemini/GEMINI.md`、Antigravity 的 `~/.gemini/config/`、WorkBuddy 全局规则）中加入极简入口：

```md
## SkillHub 规则
当用户提出安装、卸载、创建、更新、魔改、体检或同步 Skill 请求时：
1. 优先读取环境变量 `SKILLHUB_HOME`，并先阅读其中的 `AGENTS.md`。
2. 严格按 `AGENTS.md` 执行；未找到时询问用户本机 SkillHub 路径。
```

## 日常用法速查

在任意目标项目里直接向 Agent 发出指令即可（安装后会自动把本机链接写入目标项目 `.git/info/exclude` 防误提交）：

| 场景 | 示例指令 / 命令 | 行为摘要 |
| :--- | :--- | :--- |
| 安装单个 / 组合包 | `给当前项目安装 xxx skill` / `安装 <bundle> 组合包` | 建 `.agents/skills/<name>` 软链 + 按需桥接 `.claude/skills` / `.workbuddy/skills` |
| 卸载（安全拆链） | `从当前项目卸载 xxx skill` | 校验为软链后非递归拆链，不影响原件 |
| 导入外部 Skill | 本地未命中时确认导入 | 获确认后导入 `external/` 并登记索引与上游 commit |
| 创建 / 魔改 Skill | `创建 xxx skill` / `把外部 xxx 魔改转 custom` | 写入 `custom/`，魔改保留 `forked_from` 溯源 |
| 更新 Skill | `更新 xxx skill` | 外部比对上游同步，自写直接维护 `custom/` |
| 仓库 / 项目体检 | `python scripts/doctor.py [--project <path>]` | 查索引漂移、frontmatter、断链与 git exclude |
| 同步远端 | `同步 SkillHub 到远端仓库` | 先自检并展示 status/diff，确认后再 commit & push |
