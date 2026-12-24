# 黄凌波 · 文字、作品与独立实践

以原型 v2.7.1 和文档 v3.6 开始正式开发；最新视觉修订 v2.10.0 已被用户否定，正在重选 Dribbble 参考（[本轮 UI 教材](learn/P03.md) · [阅读教材](learn/P02.md) · [书架教材](learn/P01.md)）。当前 F01b 本地登录流程已交付、待用户理解与评审；认证默认关闭，真实云端登录与 F00b 试点待资源，内容页面和 AI 尚未实现。

只需要从下面四个入口看文档：

- [PRD：网站做什么](docs/PRD.md)
- [模块设计：每个功能怎么用、怎么实现](docs/modules/)
- [功能实现方案：语言、架构与开发方法](docs/IMPLEMENTATION.md)
- [进度规划：下一步与需要你决定的事](docs/PLAN.md)

[当前原型](prototype/README.md) · [Sites 预览](https://mars-fieldnotes.hlb424559864.chatgpt.site) · [学习文档](learn/README.md) · [GitHub 公开仓库](https://github.com/adu-works/self-website)

原型只有 `prototype/` 一份。默认直接进入主站；火星已退出主站展示与首版范围，旧实验文件与入口已删除。文章、商品、AI 和订单为示例，不收集真实 Key 或付款资料。历史版本和旧方案在 Git 历史中，不保留重复目录。

## 正式应用开发与检查

本机已验证 Node 24.14.0、pnpm 11.16.0、PostgreSQL 14.18（`initdb`、`pg_ctl` 在 PATH）。首次运行：

```sh
pnpm install --frozen-lockfile
pnpm db:local
pnpm db:migrate
pnpm db:check
pnpm dev
```

打开 http://127.0.0.1:3000/ 。当前是明确标记的工程启动页，最终内容界面按原型在 F04 实现。`db:local` 仅使用项目 `.local/` 数据和 55439 端口，自动生成被 Git 忽略的本地凭据，不修改系统数据库服务。`pnpm db:stop` 停止数据库并保留数据。

检查：`pnpm check`、`pnpm test:integration`、`pnpm build`。生产预览运行 `pnpm start` 后，另一个终端执行 `pnpm test:smoke`。先读 [F00a 跟做教材](learn/F00a.md)，学会实现后再看 [评审证据](docs/reviews/F00a.md)。云端部署试点尚未执行。

## 原型本地预览

在项目根目录运行：

```sh
python3 -m http.server 4788 --bind 127.0.0.1 --directory prototype/dist
```

打开 http://localhost:4788/ ，用 Ctrl+C 停止。原型逻辑检查：

```sh
cd prototype
node --test *.test.mjs
```

项目根目录是唯一 Git 工作仓库。[账号切换与推送说明](learn/README.md)。

部署准备的跟做、运行条件与限制见 [F00b 教材](learn/F00b.md)。`pnpm test:deploy` 在构建后验证本地部署进程，不证明云端连通。

当前学习入口：[F01a：会话与权限基础](learn/F01a.md)，先读语法教材第 17 节。没有公开登录接口；测试通过不等于真实认证已接入。

站长页面为 `/admin/login`。默认显示认证未配置；当前教材为 [F01b：浏览器登录流程](learn/F01b.md)，配套语法第18节。
