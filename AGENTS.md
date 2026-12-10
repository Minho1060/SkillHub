# SkillHub Agent Protocol

SkillHub 是用户的跨平台 Skills 主仓库，用于集中保存、维护和分发面向多款 Harness（Codex、Claude Code、Gemini CLI、Antigravity、dsh、WorkBuddy/CodeBuddy）的 Skills。规则冲突时，排序靠前者优先。

## 1. 安全边界

- **禁止批量/递归删除**：禁用 `del /s`、`rd /s`、`rmdir /s`、`Remove-Item -Recurse`、`rm -rf`。删除单文件时只能一次删一个明确路径；若需批量删除，停止并请用户手动处理。
- **安全拆链**：拆除目录链接前，必须先确认路径是 SymbolicLink/Junction 而非实体目录，且只能用**非递归**拆链命令，严禁误删 SkillHub 原件。
- **保护现场**：不覆盖未提交改动；未经明确要求不用 `git reset --hard` / `git checkout --`。
- **强确认闸门**：联网搜索、下载外部 Skill、`git commit`、`git push` 前必须先获用户确认。
- **兜底原则**：目标、路径、来源、范围或验收标准有任何不清楚之处，先问用户，不脑补；执行前告知将做的操作。

## 2. 仓库约定与通用收尾

- `external/<name>/`：与上游同步的外部 Skill（不在其中长期维护本地魔改）。
- `custom/<name>/`：用户自写 Skill，以及从外部转入的本地魔改 Skill。
- `registry/skills.json`：唯一索引（含来源、魔改溯源 `forked_from`、组合包 `bundles`）。
- `scripts/doctor.py`：仓库自检与项目挂载体检脚本；`docs/`：机制图与说明。

维护规则：
- 每个 Skill 为独立目录（推荐 `kebab-case`），必须含 `SKILL.md` 及合法 YAML frontmatter（至少 `name`、`description`，且 `name` 与目录名一致）。
- 不向 Skill 目录写入 SkillHub 私有 metadata；不在本仓库保存指向业务项目的链接或提交 `.agents/skills`、`.claude/skills`、`.workbuddy/skills`、`.codebuddy/skills`。
- 自写 Skill 保持跨平台中性措辞（用 `"the agent"` 或任务场景，不写死单一客户端名）。
- **通用收尾**：凡新增、更新、重命名或迁移 Skill 后，必须同步更新 `registry/skills.json`（条目与顶层 `updated_at`），运行 `python scripts/doctor.py` 自检，并向用户展示变更摘要。

## 3. 安装 Skill（单个或组合包）

### 3.1 查找与校验

1. 确认目标使用项目路径。
2. 查 `registry/skills.json`（若是 `bundles` 组合包名称，先展开并向用户列出将安装的 Skill）；若未命中再扫描 `external/` 与 `custom/` 并在有效时补齐索引。
3. 确认存在 `SKILL.md`；若同名同时存在于 `external/` 与 `custom/`，停止并询问用户。
4. 若目标项目已有同名路径：目标一致则告知已安装；目标不同或是实体目录副本，停止并询问，不覆盖。

### 3.2 多 Harness 适配矩阵

目标项目统一以 `.agents/skills/` 为主挂载点：

| Harness | 项目级路径 | 挂载方式 |
| :--- | :--- | :--- |
| Codex / Antigravity / Gemini CLI / dsh | `.agents/skills/` | 原生识别，直接链接到 `.agents/skills/<name>` |
| Claude Code | `.claude/skills/` | 默认桥接 `.claude/skills -> .agents/skills` |
| WorkBuddy / CodeBuddy | `.workbuddy/skills/` 或 `.codebuddy/skills/` | 按项目实际使用按需桥接（不确定先问用户） |

> **Windows 双层软链降级**：若 Claude Code / WorkBuddy 等在 Windows 下无法扫描双层链接（`.xxx/skills -> .agents/skills -> SkillHub`），改为**单层直连**（建实体目录 `.xxx/skills/`，再把 `.xxx/skills/<name>` 直接链接到 SkillHub 原目录）。

### 3.3 本地命中时安装

1. 创建 `.agents/skills/`，将 Skill 链接到 `.agents/skills/<name>`，并按 3.2 建立所需桥接链接；**默认不复制内容**。
2. **防误提交标准步骤**：若目标项目存在 `.git/info/`，以幂等方式向 `.git/info/exclude` 追加受管忽略项（不改 `.gitignore`，不删原有内容）；非 Git 仓库则跳过并提醒勿手动分发链接：

```gitignore
# SkillHub local links
.agents/skills/
.claude/skills
.workbuddy/skills
.codebuddy/skills
```

3. 运行 `python "<SkillHub>/scripts/doctor.py" --project "<target-project>"` 验证无断链。

链接命令参考：
- Windows 优先 SymbolicLink，权限不足降级 Junction（Junction 目标需绝对路径）：
  ```powershell
  New-Item -ItemType SymbolicLink -Path ".agents\skills\<name>" -Target "<SkillHub>\<type>\<name>"
  New-Item -ItemType SymbolicLink -Path ".claude\skills" -Target ".agents\skills"
  # 降级 Junction：
  New-Item -ItemType Junction -Path ".agents\skills\<name>" -Target "<SkillHub>\<type>\<name>"
  New-Item -ItemType Junction -Path ".claude\skills" -Target "<target-project>\.agents\skills"
  ```
- macOS / Linux：
  ```bash
  ln -s "<SkillHub>/<type>/<name>" ".agents/skills/<name>"
  ln -s "../.agents/skills" ".claude/skills"
  ```

### 3.4 本地未命中时导入

1. 停止安装，告知本地未找到，询问用户是否允许搜索、下载或从指定来源导入。
2. 获确认后导入到 `external/<name>/`：
   - 环境支持 `$skill-installer` 且来源适用时，可参考使用但**必须显式指定目标为 `external/`**（禁写 `$CODEX_HOME/skills`）。
   - 其他环境通用导入：`git clone --depth 1`（或 sparse-checkout）到临时目录，读取上游 commit hash 后拷贝目标目录到 `external/<name>/`（不留 `.git`）。
3. 校验 `SKILL.md`，登记到 `registry/skills.json`（含 `source`、日期、`last_upstream_commit`），执行**通用收尾**，再询问是否按 3.3 链接到目标项目。

## 4. 创建 Skill

1. 确认名称、用途、触发场景与验收标准；若环境支持 `$skill-creator`，先问用户是否使用（输出必须改为 `custom/<name>/`，禁写 `$CODEX_HOME/skills`）。
2. 在 `custom/<name>/` 创建目录及跨平台中性的 `SKILL.md`。
3. 登记为 `type: "custom"`、`source.kind: "local-author"`，执行**通用收尾**，再询问是否链接到目标项目。

## 5. 更新与本地魔改

先查 `registry/skills.json` 判断类型与来源：

- **5.1 更新外部 Skill**：确认 `source` 完整（缺失则询问）→ 获用户许可后联网检查（有 `$skill-installer` 指定输出 `external/`，否则用 Git 比对 `last_upstream_commit`）→ 无变化仅按需刷新 `last_checked_at`；有更新则同步到 `external/<name>/`，更新 `last_upstream_commit` 与时间，执行**通用收尾**并询问是否同步远端。
- **5.2 更新自写 Skill**：在 `custom/<name>/` 修改（有 `$skill-creator` 可先询问），保持 `SKILL.md` 与 registry 的 `description` 一致，执行**通用收尾**并询问是否同步远端。
- **5.3 外部 Skill 本地魔改（转入 `custom/`）**：不在 `external/` 长期维护本地改动。
  1. 向用户确认方案：同名迁移到 `custom/<name>/`（需移除旧 `external/<name>/`），或另起新名 `custom/<new-name>/` 保留原版。
  2. 复制到 `custom/<target>/` 并实施改动；若需移除含多文件的旧 `external/` 目录，按安全边界停止自动删除并列出路径请用户手动删除。
  3. 在 `registry/skills.json` 中改为 `type: "custom"`、`path: "custom/<target>"`、`source.kind: "local-author"`，并在 `forked_from` 保留原上游 `repo`/`url`/`path`/`ref`/`commit`/`forked_at`。
  4. 执行**通用收尾**，并提醒用户把原有指向 `external/<name>` 的项目链接重新指向 `custom/<target>`。

## 6. 卸载与体检

- **安全卸载（拆链）**：先确认路径确为 SymbolicLink/Junction（若是实体目录则停止询问），再用非递归命令拆除：
  - Windows：`[System.IO.Directory]::Delete(".agents\skills\<name>")` 或 `cmd /c rmdir ".agents\skills\<name>"`
  - macOS / Linux：`unlink ".agents/skills/<name>"`
- **体检命令**：
  - 仓库自检：`python "<SkillHub>/scripts/doctor.py"`
  - 项目挂载体检：`python "<SkillHub>/scripts/doctor.py" --project "<target-project>"`

## 7. 同步 SkillHub

1. 运行 `python scripts/doctor.py` 确认无错误。
2. 运行 `git status` 并查看 diff，向用户总结变更范围，确认后再执行 `git add`、`git commit`、`git push`。
3. 未配远端则先询问；push 失败保留本地提交并说明原因。
