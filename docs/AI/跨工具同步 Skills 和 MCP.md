# 跨工具同步 Skills 和 MCP

同一个项目里，经常会用到不止一个 AI 编程工具。比如先在 Cursor 里写代码，切到 Codex 审查改动，再打开 Claude Code 继续处理。有时任务做了一半，当前工具的 Token 额度不够，或已经达到用量上限，只能换一个还有额度的工具接着做。

同一个 Git 仓库可以直接打开，平时积累的 Skills、项目规则（Rules）和 MCP 配置却分散在各工具的目录里。即使是同一个 MCP 服务，Cursor 和 Claude Code 用 JSON 配置，Codex 用 TOML，几个客户端读取的位置也不一样。

配置一多，麻烦就出在日常维护上。更新一次代码审查 Skill，或换一个文档查询服务的地址，都得想起来去几个地方改。漏改一处，切换工具时还可能继续用到旧版本。CC Switch 可以把 Codex 和 Claude Code 的 Skills 和 MCP 集中起来，改完后同步到已启用的客户端，省去两边重复维护的工作。

下面以 macOS 上的用户级配置为例。CC Switch v4.0.56 没有 Cursor 的同步开关，Cursor 可以从共享目录读取 Skill，并在自己的配置里接入同一个 MCP 服务。项目规则则按各工具的约定放在仓库里。[CC Switch 功能对照](https://github.com/farion1231/cc-switch/blob/v4.0.56/README_ZH.md)

## 用 CC Switch 同步 Skill

一个 Skill 通常是一个目录，至少包含 `SKILL.md`，也可以附带脚本、模板和参考资料。同步时保留整个目录。希望三边通用的 Skill，可以先用 `name`、`description` 和 Markdown 正文编写，把依赖某个客户端专有工具的步骤留在各自的配置里。[Codex Skills 文档](https://developers.openai.com/codex/skills/) · [Claude Code Skills 文档](https://code.claude.com/docs/en/skills)

1. 在 CC Switch 打开 **Skills**，通过「发现技能」安装，或选择「添加 Skill → 导入本机已有」。导入会建立一份由 CC Switch 管理的副本。后续修改这份主副本。
2. 在「已安装」表格里，找到对应 Skill，打开 **Claude Code** 和 **Codex** 两列的开关。如果同名 Skill 已经分别存在于两个工具里，先比对内容，确定要保留的版本。
3. 如果 Cursor 能从用户目录 `~/.agents/skills/` 发现 Skill，在 CC Switch 的「存储与同步」中将主副本移到「通用目录」。能直接读取该目录的客户端可能仍会发现已在 CC Switch 里关闭的 Skill。

[CC Switch Skills 手册](https://github.com/farion1231/cc-switch/blob/v4.0.56/docs/user-manual/zh/3-extensions/3.3-skills.md) · [Cursor Skills 文档](https://cursor.com/docs/skills)

如果 Cursor 没有从通用目录发现 Skill，可以保留 CC Switch 默认的主副本位置 `~/.cc-switch/skills/`，将需要的目录复制到 Cursor 的 `~/.cursor/skills/`。例如，下面把 `summarize-changes` 同步给 Cursor，更新后可以再执行一次：

```bash
mkdir -p "$HOME/.cursor/skills/summarize-changes"
rsync -a "$HOME/.cc-switch/skills/summarize-changes/" \
  "$HOME/.cursor/skills/summarize-changes/"
```

若主副本已经移到通用目录，将命令的来源路径改为 `$HOME/.agents/skills/summarize-changes/`。复制会覆盖 Cursor 里同名的文件，并保留来源中已经删除的文件。日常编辑集中在主副本，删除或改名时也记得清理 Cursor 里的旧文件。

## 用 CC Switch 同步 MCP

1. 在 CC Switch 打开 **MCP**。已有服务可以点「从应用导入」，新服务可以点「添加 MCP」。导入读取受支持客户端的用户级配置。若服务原本只配在 Cursor 中，可以把这一条的连接参数录入 CC Switch。
2. 检查服务名称、传输方式和认证配置，再打开 **Claude Code** 和 **Codex** 的开关。CC Switch 会分别写入 `~/.claude.json` 的 `mcpServers` 和 `~/.codex/config.toml` 的 `[mcp_servers.<名称>]`。以后在 CC Switch 修改已纳管的条目，已启用的客户端会收到更新。
3. 在服务这一行的菜单里选择「复制为 JSON」，将对应条目合并进 Cursor 的 `~/.cursor/mcp.json`。保留原有服务器，更新同名条目。以后服务地址、启动参数或认证配置有变化，记得同步更新 Cursor 这份配置。

[CC Switch MCP 手册](https://github.com/farion1231/cc-switch/blob/v4.0.56/docs/user-manual/zh/3-extensions/3.1-mcp.md) · [Codex MCP 文档](https://developers.openai.com/codex/mcp/) · [Cursor MCP 文档](https://cursor.com/docs/mcp)

以 Streamable HTTP 服务为例，Cursor 的配置如下。把示例地址换成服务文档提供的 MCP 端点：

```json
{
  "mcpServers": {
    "project-docs": {
      "url": "https://mcp.example.com/mcp"
    }
  }
}
```

如果服务要求 OAuth，在各客户端按提示完成授权。如果用的是本地 stdio 服务，检查每个客户端所在环境能否找到配置中的启动命令和依赖。像 `npx` 这样的命令在终端里可用，桌面应用仍可能因为环境变量不同而找不到它。

## 只给一个项目使用时

| 工具 | 仓库根目录下的 Skill 路径 | 仓库根目录下的 MCP 配置 |
| --- | --- | --- |
| Cursor | `.cursor/skills/<名称>/SKILL.md` | `.cursor/mcp.json` |
| Codex | `.agents/skills/<名称>/SKILL.md` | `.codex/config.toml`，需要信任该项目 |
| Claude Code | `.claude/skills/<名称>/SKILL.md` | `.mcp.json`，首次使用时按提示批准 |

团队共用的内容可以放进仓库。Skill 可以维护一份源文件，再生成各客户端所需的目录。项目 MCP 配置可以提交服务名称、地址和启动参数，真实密钥留在各自的本地环境或认证流程里。CC Switch 的 MCP 导入只读取用户级配置，项目配置应在仓库内维护。[Claude Code MCP 文档](https://code.claude.com/docs/en/mcp) · [CC Switch MCP 手册](https://github.com/farion1231/cc-switch/blob/v4.0.56/docs/user-manual/zh/3-extensions/3.1-mcp.md)

## 切换后怎么检查

配好后，可以在同一个仓库里分别打开三个工具的新会话，让 `summarize-changes` 概括当前 Git 改动，再用 `project-docs` 搜索一篇已知的项目文档。

Skill 找不到时，先检查目录层级和 `SKILL.md` 的名称，再排查同名副本。MCP 出现在工具列表里但调用失败时，检查当前客户端的授权、服务地址和启动环境。Codex CLI 可用 `codex mcp list` 检查已配置的服务，Claude Code 会话里可用 `/mcp` 查看连接状态。
