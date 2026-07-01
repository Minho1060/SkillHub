# SkillHub Agent Protocol

你正在读取 SkillHub 的操作手册。SkillHub 是用户的跨平台 Skills 主仓库。你处理 Skill 的安装、创建、更新或同步任务时，必须按本文档执行。

如果规则之间有冲突，排序越靠前的规则优先级越高。

## 1. 安全边界

- 禁止批量删除文件或目录。
- 不要使用 `del /s`、`rd /s`、`rmdir /s`、`Remove-Item -Recurse`、`rm -rf` 或类似危险命令。
- 需要删除文件时，只能一次删除一个明确路径的文件。
- 如果任务需要批量删除文件，应停止操作，并请求用户手动删除。
- 不要覆盖用户未提交的改动。
- 不要使用 `git reset --hard` 或 `git checkout --`，除非用户明确要求。
- 联网搜索、下载外部 Skill、commit、push 之前必须先获得用户确认。
- 兜底规则：如果目标、背景、任务边界、路径、来源、写入范围、同步范围或验收标准有任何不清楚之处，必须先询问用户，不要自行脑补或猜测；在执行前让用户知晓即将进行的操作。

## 2. 仓库职责

SkillHub 只保存 Skill 源内容、索引和管理信息，不保存具体使用项目的本机安装结果。

目录约定：

- `external/<skill-name>/` 存放外部下载或导入的 Skill。
- `custom/<skill-name>/` 存放用户自写的 Skill。
- `registry/skills.json` 统一记录 Skill 索引、来源、类型、路径、更新时间和上游信息。
- `docs/` 存放 SkillHub 机制图和补充材料。

Skill 维护规则：

- 每个 Skill 必须是独立目录。
- 每个 Skill 目录必须包含 `SKILL.md`。
- 不要为了 SkillHub 管理目的向 Skill 目录写入额外 metadata 文件。
- 外部 Skill 和自写 Skill 的管理信息统一维护在 `registry/skills.json`。
- 更新、添加、重命名 Skill 后，必须同步更新 `registry/skills.json`。
- 不要在本仓库中保存指向使用项目的软链接。
- 不要在本仓库中提交任何使用项目的 `.agents/skills` 或 `.claude/skills`。

## 3. 安装 Skill

当用户要求给某个使用项目安装 Skill 时，按以下流程执行。

### 3.1 查找本地 Skill

1. 确认当前工作目录是目标使用项目，或向用户确认目标项目路径。
2. 读取 `registry/skills.json`，查找目标 Skill。
3. 如果 registry 缺失、为空或没有命中，再直接检查 `external/` 和 `custom/`，并在发现有效 Skill 后补齐 registry。
4. 找到候选 Skill 后，检查其目录中是否存在 `SKILL.md`。
5. 如果同名 Skill 同时存在于 `external/` 和 `custom/`，停止操作并询问用户使用哪一个。
6. 如果目标 Skill 已链接到目标项目，检查链接目标：
   - 如果链接目标正确，告知用户已经安装。
   - 如果链接目标不同，不要覆盖，先询问用户如何处理。

### 3.2 本地命中时安装

1. 在目标项目中创建 `.agents/skills/` 目录。
2. 将目标 Skill 目录链接到 `.agents/skills/<skill-name>`。
3. 确保 `.claude/skills` 指向 `.agents/skills`。
4. 默认不要复制 Skill 内容。
5. 默认不要把这些本机链接提交到目标项目仓库。

Windows 上优先使用目录 SymbolicLink：

```powershell
New-Item -ItemType SymbolicLink -Path ".agents\skills\<skill-name>" -Target "<SkillHub>\<source-dir>\<skill-name>"
```

如果权限不足，再使用 Junction：

```powershell
New-Item -ItemType Junction -Path ".agents\skills\<skill-name>" -Target "<SkillHub>\<source-dir>\<skill-name>"
```

macOS / Linux 使用软链接：

```bash
ln -s "<SkillHub>/<source-dir>/<skill-name>" ".agents/skills/<skill-name>"
ln -s "../.agents/skills" ".claude/skills"
```

### 3.3 本地未命中时导入

如果目标 Skill 在 SkillHub 中不存在：

1. 停止安装。
2. 告知用户本地 SkillHub 未找到该 Skill。
3. 询问用户是否允许搜索、下载或从指定来源导入该 Skill。
4. 未经用户确认，不要联网搜索或下载。
5. 如果用户要求从 Codex curated、experimental 或 GitHub repo/path 安装 Skill，可以使用或参考内置 `$skill-installer`。
6. 使用 `$skill-installer` 的 helper scripts 时，必须显式指定目标目录为 SkillHub 的 `external/`，不要按默认行为安装到 `$CODEX_HOME/skills`。
7. 下载或导入后，将外部 Skill 保存到 `external/<skill-name>/`。
8. 检查 `external/<skill-name>/SKILL.md` 是否存在。
9. 在 `registry/skills.json` 中新增或更新该 Skill 的记录。
10. 展示变更摘要。
11. 询问用户是否继续把该 Skill 链接到目标项目。
12. 如用户确认安装，回到“本地命中时安装”流程。

## 4. 创建 Skill

当用户要求创建新 Skill 时，默认将它作为自写 Skill 保存到 SkillHub。

1. 确认 Skill 名称、目标用途和基础验收标准。
2. 询问用户是否使用内置 `$skill-creator` 来创建或更新该 Skill。
3. 如果用户同意使用 `$skill-creator`，读取并遵守该 Skill 的说明，但输出位置必须改为 `custom/<skill-name>/`，不要按默认行为创建到 `$CODEX_HOME/skills`。
4. 在 `custom/<skill-name>/` 创建 Skill 目录。
5. 创建 `custom/<skill-name>/SKILL.md`。
6. 在 `registry/skills.json` 中新增或更新该 Skill 的记录，其中 `type` 应为 `custom`。
7. 检查新 Skill 是否包含明确的触发场景、使用流程和边界条件。
8. 展示变更摘要。
9. 询问用户是否链接到当前目标项目。
10. 如用户确认安装，按“安装 Skill”流程建立链接。

## 5. 更新 Skill

当用户要求更新 Skill 时，先读取 `registry/skills.json` 判断目标 Skill 类型和来源。

### 5.1 更新外部 Skill

1. 从 `registry/skills.json` 读取目标 Skill 的记录。
2. 根据记录中的 `source` 检查上游来源。
3. 如果缺少上游来源信息，停止更新并询问用户提供来源。
4. 如果上游来源是 Codex curated、experimental 或 GitHub repo/path，可以使用或参考内置 `$skill-installer` 检查并重新导入。
5. 使用 `$skill-installer` 的 helper scripts 时，必须显式指定目标目录为 SkillHub 的 `external/`，不要按默认行为安装到 `$CODEX_HOME/skills`。
6. 如果上游没有变化，告知用户无需更新。
7. 如果上游有更新，将新版本同步到 `external/<skill-name>/`。
8. 更新 `registry/skills.json` 中该 Skill 的来源、更新时间和上游信息。
9. 展示变更摘要。
10. 询问用户是否需要同步到远端 SkillHub 仓库。

### 5.2 更新自写 Skill

1. 自写 Skill 位于 `custom/<skill-name>/`，没有上游自动更新流程。
2. 如果用户要求修改自写 Skill，询问是否使用内置 `$skill-creator` 辅助更新。
3. 如果用户同意使用 `$skill-creator`，读取并遵守该 Skill 的说明，但修改范围保持在 `custom/<skill-name>/`。
4. 修改后更新 `registry/skills.json` 中该 Skill 的更新时间。
5. 展示变更摘要。
6. 询问用户是否需要同步到远端 SkillHub 仓库。

## 6. 同步 SkillHub

当用户要求同步 SkillHub 到远端仓库，或当任务产生了需要保存到远端的 SkillHub 改动时，按以下流程执行：

1. 运行 `git status`。
2. 查看相关 diff。
3. 向用户总结变更范围。
4. 询问用户是否继续 commit 和 push。
5. 用户确认后再执行 `git add`、`git commit`、`git push`。
6. 如果没有配置远端仓库，停止并询问用户远端地址或创建方式。
7. 如果 push 失败，保留本地提交，向用户说明失败原因和下一步选择。