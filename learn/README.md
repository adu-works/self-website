# 跟着项目学会独立开发

这里放按功能组织的教材，不再写开发 log。目标是你能亲手实现、解释取舍、修改并自测，然后给我 review。

## 现在从这里开始

先读 **[从零读懂本项目的 TypeScript](typescript.md)**：从变量、标点、函数和对象开始，不要求已有 JavaScript 基础。

再按 **[F00a：亲手搭起网站的运行基础](F00a.md)** 跟做功能。

这课以代码提交 `2de925c` 为参照，从需求拆解开始，带你按顺序写工具配置、配置测试与校验、Next 页面、PostgreSQL 初始化、迁移与权限、连接和检查、真实测试与排错。每一步有文件、原因、语法、命令和检查点，最后有独立练习及参考解法。

| 教材 | 当前状态 | 读完应能做到 |
|---|---|---|
| [TS 零基础](typescript.md) · 教学版 1.0 | 持续随功能增补 | 看懂基础语法，运行、修改小例子，再阅读项目代码 |
| [F00a](F00a.md) · 教学版 1.1 | 2026-09-22 获准进入 F00b；教材保留 | 独立搭起应用与数据库基础，并解释权限、事务、配置和测试的边界 |

## 我们怎样一起学

1. 我实现一个可验收功能并自检，同时交付 `learn/<功能编号>.md`，不会等你批准后才教。
2. 每个功能列出语法预习章节；首次出现的新语法同步补入 [语法教材](typescript.md)，包含最小例子、符号解释、结果与练习。你按“需求 → 方案 → 文件写作顺序 → 语法与原因 → 验证 → 独立练习”学习；讲解有跳步就指出具体章节，我补讲或重写。
3. 你理解后再结合 [评审证据](../docs/reviews/F00a.md) 提问或评审。教材写完不代表你已学会；测试通过不代表本人通过。
4. 通过后将批准版本记入同一份教材和 PLAN，再推进依赖它的下一功能。

旧日志由你删除，不再恢复或创建同类流水文档。功能状态只看 [PLAN](../docs/PLAN.md)。

## 怎样查到本课的代码

```sh
# 在项目根目录查看已提交的实现；这些命令不修改工作区
git show --stat 2de925c
git show 2de925c -- src/server/core/env.ts
git show 2de925c:src/server/core/env.ts

# 查看当前未提交的修改；它们不等于上面的已提交实现
git status --short
git diff
```

`git show <提交> -- <文件>` 看那次改动；`git show <提交>:<文件>` 看该版本完整文件；长输出按 `q` 退出。暂存时指定本次文件，不用 `git add .` 混入你正在删除或修改的其他内容。

## Git 账号小抄

从项目根目录操作。提交署名和 GitHub 推送身份是两件事：

```sh
git config user.name adu-works
git config user.email adu-works@users.noreply.github.com
gh auth status
gh auth switch --hostname github.com --user adu-works
gh auth setup-git
git remote -v
git status
git add <你要提交的文件>
git commit -m "说明本次改动"
git push origin main
```

上述账号切换适用于已经通过 GitHub CLI 登录两个账号，并由它提供 HTTPS 凭据的环境；它会影响之后使用 gh 的身份。没登录时先运行 `gh auth login --hostname github.com --git-protocol https`。操作结束若要切回，运行 `gh auth switch --hostname github.com --user Lingbo-Huang`。不要把 token 写进仓库、命令示例或远程地址。

## 下一部分

[F00b：部署准备](F00b.md) 先完成本地可验证的部署入口；云端实测待资源。先读语法教材第 16 节。已有教材一律保留并持续修订，不因进入下一功能而删除。

## 当前功能：会话与权限基础

先读 [TypeScript 第 17 节](typescript.md#17-f01a-新语法接口未知数据时间和测试替身)，再跟做 [F01a](F01a.md)（教学版 1.0，实现 `25a2cb6`）。当前为待理解与评审，不是完整登录交付。F00a、F00b 及全部语法章节保留，可随时回看。

## 当前功能：浏览器登录流程

先读 [语法第18节](typescript.md#18-f01b-新语法http流与react状态)，再跟做 [F01b](F01b.md)（教学版1.0，实现 `3800bdc`）。本地实现待评审，真实云端验收未完成；认证默认关闭。已有各阶段教材继续保留。
