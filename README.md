# ICM Architect for DeepSeek Harness

这是 [RinDig/icm-architect](https://github.com/RinDig/icm-architect) 的非官方 DSH 插件。原版 Skill 可按需调用，也可以在新会话选择 **ICM 项目**预设，把 ICM 作为项目任务的默认做法。保留原版两种模式、五种工作区形式、Walk Test、模板和 Python 辅助工具；不添加工作流引擎、多 Agent 调度或后台服务。

## 安装和使用

**从本地目录安装（已实测）：** 克隆此仓库，或通过 GitHub 下载并解压 ZIP。打开 DSH 的 **插件 → 添加插件**（**Plugins → Add plugin**），粘贴包含 [package.json](package.json) 的目录的绝对路径。安装后保留这个目录，无需构建或安装项目依赖。

**从 GitHub 直接安装：** 在同一个插件安装入口填 `github:ling5717/dsh-icm-architect`。CLI 的 Web profile 也可使用以下命令；如果拉取失败，使用上面的本地目录方式。

```sh
dsh plugin --profile web add github:ling5717/dsh-icm-architect
```

插件已针对 DSH `0.2.2-rc.5` 验证。启用后，在标准预设或其他已启用 Skill 工具的会话输入 `/icm-architect` 加上工作区、任务和写入范围；若 DSH 提示重启，先按提示操作。例如：

- `/icm-architect 把我每周的「收集 → 审核 → 出报告」设计成一个新工作区，写到 weekly-report 子目录。`
- `/icm-architect 只审计当前目录，给我迁移表，不写文件。`
- `/icm-architect 给这个代码仓库做 System map，不移动源码；先给我目录计划。`

如果斜杠命令没带起 Skill，可以直接让 Agent 加载 `icm-architect`。同名项目 Skill 可能优先于此插件；可通过加载结果里的资源目录确认当前用的是哪一份。插件不提供额外文件权限；建工作区或执行迁移仍受当前会话的权限与用户授权约束。停用插件不会删除项目文件。

**English quick start.** Install the bundle in **Plugins → Add plugin**. In a new conversation, choose **ICM 项目 (ICM Project)** to use the method by default for project tasks. Alternatively, use `/icm-architect <task>` in any Skill-enabled conversation. The preset changes neither the default mode nor permissions. A migration requires a recoverable backup and explicit approval of the proposed changes.

## ICM 项目预设

在目标工作区新开一个会话，发送第一条消息前，在输入框上方、工作区选择器旁的**当前模式**里选 **ICM 项目**（`icm-project`）。这个选择只影响本会话；不要为了试用去设置页更改默认预设。已开始的会话不能切换预设。要用新会话接手项目，就选同一工作区并重新选择 **ICM 项目**。就绪后直接描述任务，不用加 `/icm-architect`。

- **新建项目**：在明确授权创建的范围内搭最小的 ICM 工作区，写明每步读什么、产出什么、如何校验。小修和问答不额外搭目录。
- **接着推进**：先读项目入口、阶段说明和本轮产物；只有验收对应本轮输入和输出，才继续后续步骤。失败就修复并重检，或记录阻塞。新会话也能根据文件和验收结果接手。
- **现有项目**：先沿用原结构；明确要求建立组织层时，可以补最小的独立说明（例如 `.icm/`）。只读审计不写文件。移动、替换或移除原文件以重整目录，要另审方案和备份。

首次可试：「把这个新工作区做成每周报告流程，先完成一条合成示例。」接续可说：「继续做当前项目下一步；验收后推进，缺输入就停在哪里告诉我。」

切换预设本身不执行任务；它按你发送的任务范围在会话内推进。验收和写入边界属于 [Agent 预设规则](preset/ICM_PROJECT.md)，不是额外的程序门禁。宿主原有的权限审批仍然有效。

更新后如果新会话中没出现 **ICM 项目**，先按插件管理器提示重启；若仍不可选，在 **设置 → Agent 预设**看加载诊断，或暂时在 **标准** 会话用 `/icm-architect`。停用插件不会影响已写入的项目文件；原 ICM 会话恢复时依赖该预设，须重新启用，或在标准模式新开会话接手文件。

## 上游功能

**Build** 从描述里找出真实流程，用最小的结构建工作区；**Restructure** 先盘点与归类，查引用、大小写冲突和可恢复备份，再提迁移方案。只在确认备份覆盖待改动文件、且具体方案获批准后执行迁移。两种模式都按原版要求做 Walk Test：从入口和少量文件检查能否接手，并检查相关的链接及输入。目录及 Markdown 说明不是强制拦截，迁移计划要人工审阅；外部引用需要所有者确认。

| 工作区形式 | 适合什么 | 上游说明 |
| --- | --- | --- |
| Pipeline | 有固定步骤、每次产出可交付物 | [Pipeline](skills/icm-architect/references/forms.md#1-pipeline--the-production-line) |
| Record library | 反复新建同类记录，跟踪状态 | [Record library](skills/icm-architect/references/forms.md#2-record-library--the-unit-is-a-record) |
| Knowledge bundle | 用互链笔记整理知识；可从转录、访谈、资料提取并回溯引用 | [Knowledge bundle from sources](skills/icm-architect/references/bundle-from-sources.md) |
| Context map | 用资料消费／产生关系梳理团队和业务流程 | [Context map](skills/icm-architect/references/forms.md#4-context-map--the-organization-as-a-graph) |
| System map | 为代码或资料库做现状与改动影响地图，不移动被映射的文件 | [System map](skills/icm-architect/references/system-map.md) |

### 可选脚本

按需把 [scripts/](skills/icm-architect/scripts/) 里的脚本复制到工作区的 `_tools/`，从工作区根目录运行。需要 Python 3.10+，不需要 pip；用 DSH 的 `load_workspace_dependencies` 获得 Python 路径也是可选方案。

```sh
python -I _tools/index.py records
python -I _tools/links.py . --graph graph.jsonl
python -I _tools/viz.py graph.jsonl -o viz.html
python -I _tools/quotes.py . --show-cuts
```

- `index.py` 从普通笔记和记录生成 `_index.md`；`links.py` 检查它支持的相对链接、入口指针和契约输入。检查时确认实际文件数非零；它不验证外链、锚点、wikilink 或本轮产物是否已经生成。
- `viz.py` 可把一个或多个链接图合成 HTML。生成文件包含笔记内容，打开时会从 jsDelivr 加载库；仅用于受信任的内容，不要把包含私有资料的 HTML 随意分享。
- `quotes.py` 检查来源、页码/时间点、部分省略和禁止用语。原版对非英语引文有局限，不能代替逐条核对原文。

## 插件清单投稿

[Awesome DSH Plugin 的投稿文件](submission/data/plugins/ling5717__dsh-icm-architect.yml) 已按 `skill` 分类整理，带中英文简介和 [PNG 市场图标](assets/icon-180.png)。投稿时只需把这一个 YAML 放进上游仓库的 `data/plugins/`；按[收录指南](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md)，不要改上游自动生成的 README。此文件是投稿素材，不表示已被收录。

## 验证与归属

运行 `npm test`（Node 22+、Python 3.10+；可通过 `PYTHON` 环境变量指定 Python 可执行文件）。测试检查 DSH 注册内容与资源路径、完整上游快照，以及四个脚本在隔离样例上的产出和错误结果。用 `npm pack --dry-run` 可查看将被打包的内容。

上游快照固定在 [RinDig/icm-architect@8bc2f56](https://github.com/RinDig/icm-architect/tree/8bc2f5610d3843b3ffa31a142effe6b6337fef3c)，25 个文件原样保存在 [skills/icm-architect/](skills/icm-architect/)，包括原版 [MIT License](skills/icm-architect/LICENSE)。DSH 适配器也按 [MIT](LICENSE) 授权。适配器只在载入时补充 DSH 使用说明，没有改写原版 Skill 或脚本。
