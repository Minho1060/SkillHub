# SkillHub

SkillHub 是一个跨平台 Skills 主仓库，用来集中保存、维护、同步 Codex / Claude 可用的 Skills。

核心原则：

- Skill 原件只保存在 SkillHub。
- 外部下载的 Skill 放进 `external/`。
- 用户自写的 Skill 放进 `custom/`。
- Skill 管理信息统一记录在 `registry/skills.json`。
- 具体项目只通过本机链接使用 Skill，不复制 Skill 内容。
- SkillHub 通过 Git 同步到远端私有仓库，实现多设备同步。
- 搜索、下载、提交、推送前，Agent 必须先询问用户。

## 机制图

![SkillHub 机制](docs/skillhub-mechanism.svg)

## 目录结构

```text
SkillHub/
  AGENTS.md                 # 给 Agent 看的操作协议
  README.md                 # 给使用者看的说明
  external/                 # 外部下载或导入的 Skills
  custom/                   # 用户自写的 Skills
  registry/skills.json      # Skill 索引和管理信息
  docs/                     # 机制图和补充材料
```

每个 Skill 应该是独立目录，并包含 `SKILL.md`：

```text
external/example-skill/
  SKILL.md
  ...

custom/my-skill/
  SKILL.md
  ...
```

## 初始化新设备

在新设备上，clone 这个私有仓库，并设置 `SKILLHUB_HOME`。

Windows PowerShell：

```powershell
git clone <your-private-repo-url> C:\Users\<you>\Desktop\SkillHub
[Environment]::SetEnvironmentVariable("SKILLHUB_HOME", "C:\Users\<you>\Desktop\SkillHub", "User")
```

macOS / Linux：

```bash
git clone <your-private-repo-url> "$HOME/GitHub/SkillHub"
export SKILLHUB_HOME="$HOME/GitHub/SkillHub"
```

建议把 macOS / Linux 的 `export` 写入 shell 配置文件，例如 `~/.zshrc` 或 `~/.bashrc`。

## 全局规则

为了让任意项目里的 Codex / Claude 都知道 SkillHub 机制，需要在全局规则中加入一条入口规则：

```md
## SkillHub 规则

当用户提出安装、创建、更新、同步、下载、链接 Skill 相关请求时：

1. 优先读取环境变量 `SKILLHUB_HOME`。
2. 如果 `SKILLHUB_HOME` 指向有效目录，先读取其中的 `AGENTS.md`。
3. 按 SkillHub 操作手册执行后续流程。
4. 如果未找到 SkillHub，询问用户本机 SkillHub 路径。
```

全局规则只负责找到 SkillHub。具体怎么安装、创建、更新、同步，以本仓库根目录的 `AGENTS.md` 为准。

## 日常使用方法

### 给当前项目安装 Skill

在目标项目里打开 Codex，然后说：

```text
给当前项目安装 xxx skill。
```

Agent 应该先在 SkillHub 的 `registry/skills.json` 中查找，再检查 `external/` 和 `custom/`。

如果找到，它会在当前项目建立本机链接：

```text
<project>/.agents/skills/<skill-name> -> <SkillHub>/external/<skill-name>
<project>/.agents/skills/<skill-name> -> <SkillHub>/custom/<skill-name>
<project>/.claude/skills -> <project>/.agents/skills
```

这些链接默认不提交到目标项目仓库。

### 本地没有这个 Skill

如果 SkillHub 里没有目标 Skill，Agent 必须先询问用户是否允许搜索、下载或从指定来源导入。

确认后，如果来源适用，Agent 可以使用或参考内置 `$skill-installer` 下载外部 Skill，并保存到：

```text
external/<skill-name>/
```

然后 Agent 更新 `registry/skills.json`，再询问是否继续链接到当前项目。

### 创建自己的 Skill

可以直接说：

```text
创建一个 xxx skill。
```

自写 Skill 默认保存到：

```text
custom/<skill-name>/
```

创建时 Agent 应该询问是否使用内置 `$skill-creator`。如果使用，输出位置仍然必须是 SkillHub 的 `custom/`，不能默认创建到 `$CODEX_HOME/skills`。

### 更新外部 Skill

可以说：

```text
更新 xxx skill。
```

外部 Skill 的更新依赖 `registry/skills.json` 中的来源信息。对于 Codex curated、experimental 或 GitHub repo/path 来源，Agent 可以使用或参考内置 `$skill-installer`，但目标目录必须是 SkillHub 的 `external/`。

### 同步到远端仓库

可以说：

```text
同步 SkillHub 到远端仓库。
```

Agent 必须先展示 `git status` 和相关 diff 摘要，并询问用户是否继续。只有确认后，才能 commit 和 push。

## 重要约定

- 不要把 Skill 复制到使用项目，除非用户明确要求。
- 不要把本机链接提交到使用项目仓库。
- 不要在 SkillHub 中保存指向使用项目的链接。
- 不要为了 SkillHub 管理目的向 Skill 目录写入额外 metadata 文件。
- 不要在未经确认时联网搜索、下载、commit 或 push。
- 如果任务目标、路径、来源、写入范围或验收标准不清楚，先询问用户，不要猜。
