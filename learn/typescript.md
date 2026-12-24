# TypeScript

## 怎么学与怎么运行

第一次读第 1—6 节，学会写一个同步函数；第二次读第 7—11 节，读懂配置校验；第三次读第 12—15 节，读懂异步与页面。

先按 [F00a 环境准备](F00a.md#2-准备练习环境与版本参照) 安装好项目依赖。在项目根目录执行：

```sh
mkdir -p .local/learn-ts
```

用编辑器创建 `.local/learn-ts/practice.ts`，每次只放当前一个独立示例，保存后执行：

```sh
pnpm exec tsx .local/learn-ts/practice.ts
```

`.local/` 已被 Git 忽略。`pnpm exec` 使用项目安装的工具；`tsx` 能运行这里的 TS 示例。**能运行不等于类型检查通过**：再运行下面的命令才会检查本练习的类型，不生成 JS 文件：

```sh
pnpm exec tsc --noEmit --strict --target ES2022 --module NodeNext --moduleResolution NodeNext --skipLibCheck .local/learn-ts/practice.ts
```

这是单文件练习的显式配置，不会自动套用项目 tsconfig；项目整体检查用 `pnpm typecheck`。React/JSX 小节是项目阅读片段，不放入这个单文件练习运行。下面未标为“项目片段”的完整示例可以独立运行；故意报错的行会注释掉，练习时再取消注释。

## 1. 先分清语言、运行环境与库

| 名称 | 你实际遇到的东西 |
|---|---|
| JavaScript（JS） | 变量、函数、对象、数组、条件、Promise 等基本能力 |
| TypeScript（TS） | 在 JS 上加入类型检查，比如 `value: string` |
| Node.js | 让代码在终端和服务端运行，提供文件、进程等接口 |
| React / JSX | React 组织页面组件；JSX 是 `<body>{children}</body>` 这种页面表达式 |
| Zod、pg、Drizzle、Vitest | 安装的库，各自提供校验、数据库和测试功能 |

`.ts` 写 TS；`.tsx` 还允许 JSX；`.mjs` 是 JS 模块文件，不能直接写 TS 类型标注。`string` 类型标注在运行前被移除，它不会替你检查网络或环境变量中的数据。Zod 的检查代码则会在运行时执行。

## 2. 值、变量、注释与标点

“值”是程序处理的具体数据；“变量”是给值取的名字。

```ts
// 两个斜杠后是注释，不执行。
const title: string = "开发预览";
let count: number = 1;
const ready: boolean = true;
count = count + 1;
console.log(title, count, ready); // 开发预览 2 true
```

逐块读 `const title: string = "开发预览";`：

- `const`：声明一个之后不能重新赋值的名字。
- `title`：我们自己取的名字，后面用它读取这个值。
- `: string`：TS 类型标注，要求右边是字符串，也就是文字。
- `=`：赋值，把右边的值交给左边；不是判断相等。
- 双引号包住字符串；`;` 表示这条语句的结尾。本项目保留分号。

`let` 允许重新赋值。`number` 是数字，`boolean` 只有 `true` / `false`。写 `const title = "开发预览"` 时，TS 通常能自己推断类型，不必每处重复标注。`console.log(...)` 把括号里的参数打印到终端，逗号分隔多个参数。

`/* 多行注释 */` 和 `/** 文档注释 */` 也不执行。项目文件顶部的职责说明属于文档注释。

注意：`const` 不代表对象被冻结：

```ts
const page = { title: "旧标题" };
page.title = "新标题"; // 可以：没有把 page 换成另一个对象。
console.log(page.title); // 新标题
// page = { title: "另一个对象" }; // 不可以：重新给 const 赋值。
```

项目对应：[环境配置](../src/server/core/env.ts) 中的 `const result`、[健康接口](../src/app/api/health/route.ts) 中的字符串。

## 3. 对象、属性、数组与读取

对象把同一件事的数据放在一起；数组按顺序放一组值。

```ts
const page = { title: "关于", visible: true };
const titles: string[] = ["首页", "文字", "关于"];
console.log(page.title); // 关于
console.log(page["visible"]); // true
console.log(titles[0]); // 首页：下标从 0 开始。
console.log(titles.length); // 3
```

`{ title: "关于" }` 中的冒号是“属性名对应属性值”，不是 TS 类型标注。比较：`const title: string` 的冒号位于变量名后，是类型标注。要看它所在的位置。

`string[]` 表示字符串数组。`titles[0]` 读取第一个元素；空数组的第一个元素实际是 `undefined`，不能因为编辑器没报错就认为元素一定存在。本项目目前的 TS 配置没有开启 `noUncheckedIndexedAccess`；代码仍需检查数组是否有对应元素。

属性如果是函数，就可以通过 `对象.方法(参数)` 调用，如 `titles.includes("首页")` 得到 `true`。`length` 是属性，不写括号；`includes` 是方法，要写括号调用。

项目对应：[数据库检查](../scripts/check-db.ts) 中的 `rows[0].id`、`rows.length`。

## 4. 函数：定义、调用、参数与返回

函数是一段可以取名字、反复执行的步骤。定义函数不会立刻执行它。

```ts
function isLong(value: string): boolean {
  return value.length > 3;
}
console.log(isLong("你好")); // false
console.log(isLong("欢迎阅读本站")); // true
```

按顺序读：`function` 定义函数；`isLong` 是名字；括号里的 `value` 是输入参数，要求字符串；括号后的 `: boolean` 表示返回值必须是布尔值。`{ ... }` 是函数体，`return` 把结果交回调用处并结束本次执行。

调用 `isLong("你好")` 时，把 `"你好"` 交给 `value`，计算长度，再把 `false` 交给外层的 `console.log`。参数只在函数对应的作用范围里使用，不是全局变量。

没有显式 `return` 的普通函数返回 `undefined`；TS 常用 `void` 描述不要求返回可使用结果的函数。不要把“打印了结果”和“返回了结果”混淆。

箭头函数是另一种常见写法：

```ts
const isLong = (value: string): boolean => value.length > 3;
console.log(isLong("欢迎阅读本站")); // true
```

`=>` 左边是参数，右边是函数内容。右边只有一个表达式时会自动返回；加 `{}` 后需要自己写 `return`。`() => ({ status: "ok" })` 用小括号包住对象，避免对象的大括号被认成函数体。

项目对应：[环境配置](../src/server/core/env.ts) 的 `validDatabaseUrl`、`refine((value) => { ... })`。

## 5. 条件、逻辑符号与真假

```ts
function describeCount(count: number): string {
  if (count === 0) {
    return "没有内容";
  }
  return count > 0 ? "有内容" : "数量不合法";
}
console.log(describeCount(0)); // 没有内容
console.log(describeCount(2)); // 有内容
```

`if (条件)` 在条件为真时执行后面代码块。`条件 ? A : B` 是三元表达式：真时取 A，否则取 B。本项目有些单行 if 没写大括号，只控制紧随的一条语句；自己添加第二条语句时应补上大括号。

| 符号 | 含义 | 例子 |
|---|---|---|
| `===` / `!==` | 严格相等 / 不等，不主动转换类型 | `1 === 1` 为真 |
| `>` / `<` | 大于 / 小于 | `2 > 1` 为真 |
| `&&` | 左边为假时不再计算右边 | `ready && check()` |
| `||` | 左边为真时不再计算右边 | `missing || invalid` |
| `!` | 取反并得到布尔值 | `!true` 为假 |
| `!!` | 转成布尔值 | `!!"abc"` 为真，`!!""` 为假 |

这里的“假”还包括 `undefined`、`null`、`0`、空字符串和 `NaN` 等；空数组和空对象却都是真。`&&`、`||` 返回选中的操作数，不保证返回布尔值，例如 `"" || "默认标题"` 得到字符串。

项目里的 `!!url.password` 只表示密码字段非空，**不表示已经向数据库验证密码正确**。`local ? ... : ...` 选择本地或云端的 URL 规则。

## 6. 回调、循环与链式调用

回调就是“把函数作为参数交给另一段代码，由它调用”。

```ts
const names = ["首页", "文字"];
const labels = names.map((name) => "栏目：" + name);
console.log(labels.join("、")); // 栏目：首页、栏目：文字
for (const name of names) {
  console.log(name); // 先首页，再文字
}
```

`map` 为每个元素调用一次箭头函数，把每次返回值收集为新数组，不直接改原数组。`join` 把数组元素连接成字符串。`for...of` 依次取出元素执行代码块；不是拿数组下标。

`z.string().url().refine(...)` 是链式调用：先调用 `string()`，对它返回的对象调用 `url()`，再对下一次返回值调用 `refine(...)`。具体每个方法做什么是 Zod 的规则，不是 TS 语法。

[配置测试](../tests/unit/env.test.ts) 里：`it("说明", () => { ... })` 把测试函数交给 Vitest；`expect(() => parseServerEnv({})).toThrow()` 把调用延后，方便测试工具捕获异常。如果直接写 `expect(parseServerEnv({}))`，异常会在 `expect` 获得参数前抛出。

## 7. 展开、解构与同名简写

这些语法让对象代码变短，但初学时要能还原成长写法。

```ts
const original = { title: "旧标题", visible: true };
const changed = { ...original, title: "新标题" };
const { title, visible } = changed;
const result = { title, visible };
console.log(original.title, result.title); // 旧标题 新标题
```

- `{ ...original }` 把原对象的可枚举自有属性展开到新对象。后写的同名属性覆盖先写的，所以 `title` 最终是“新标题”。这只是浅复制，内部嵌套对象仍可能共享。
- `const { title, visible } = changed` 是解构，等价于分别读取 `changed.title`、`changed.visible` 并声明这两个名字。
- `{ title, visible }` 是属性简写，等价于 `{ title: title, visible: visible }`。

项目对应：[配置测试](../tests/unit/env.test.ts) 的 `{ ...valid, APP_ENV: "production" }`；[数据库检查](../scripts/check-db.ts) 的 `const { pool, db } = ...`。

## 8. 联合类型、字面量类型、Record 与泛型

类型描述“允许什么形状”，不是实际数据。

```ts
type Environment = "local" | "preview" | "production";
const current: Environment = "local";
const values: Record<string, string | undefined> = { APP_ENV: current };
console.log(values.APP_ENV); // local
console.log(values.MISSING); // undefined
// const wrong: Environment = "prod"; // 取消注释后，类型检查应失败。
```

`type` 给一个类型取别名；`"local"` 出现在类型位置时表示“只能是这一段文字”。`|` 表示或者，三个字面量组成联合类型。`undefined` 是缺少值时的一种实际值；`string | undefined` 表示读取结果可能是字符串，也可能没有。

`Record<K, V>` 是 TS 提供的泛型类型：尖括号里填“键的类型、值的类型”。这里键为字符串，值为字符串或 undefined；它不保证一定存在 `APP_ENV`。泛型可以先理解为“类型也能接收参数”，不必马上自己设计泛型工具。

项目的 `pool.query<{ elevated: boolean }>(...)` 给 query 提供“每行预期长什么样”的类型参数。它帮助编辑器检查属性使用，**不会检查数据库实际返回的数据**。SQL 写错、数据库变化仍可能破坏这个假设。

对象类型也能直接写：`{ elevated: boolean }` 表示应有一个布尔属性。`Readonly<{ children: React.ReactNode }>` 是把该对象的顶层属性标为只读；它是类型检查约束，不会在运行时冻结对象。

项目对应：[环境配置](../src/server/core/env.ts)、[数据库检查](../scripts/check-db.ts)、[页面布局](../src/app/layout.tsx)。

## 9. 类型缩小、异常与 finally

“类型缩小”是 TS 根据已经执行的判断，排除不可能的情况。

```ts
function requireText(value: string | undefined): string {
  if (!value) {
    throw new Error("缺少文字");
  }
  return value.trim();
}
try {
  console.log(requireText(undefined));
} catch {
  console.log("输入不合法");
} finally {
  console.log("检查结束");
}
```

输出两行：“输入不合法”“检查结束”。`throw` 中止当前正常路径，向外寻找 `catch`；`new Error(...)` 创建一个错误对象。`catch` 接住错误，这里不需要错误变量，省略括号。`finally` 在正常返回或异常离开 try 时都执行，常用来释放资源；强制杀进程等情况不能指望它收尾。

在 `return value.trim()` 处，undefined 和空字符串已经走进抛错分支；能到这里的 value 是字符串，TS 因此允许调用字符串方法。

项目中 `safeParse` 返回“成功结果或失败结果”。检查 `if (!result.success) throw ...` 后，下面才能安全读取 `result.data`；这叫可区分联合的缩小。这里**Zod 在运行时做检查，TS 根据检查结果的类型帮你安全读属性**，两者配合。

注意 `!value` 同时拒绝空字符串；如果空字符串在某个业务中合法，就不能机械照搬。[F00a 配置讲解](F00a.md) 解释本项目为何需要拒绝它。

## 10. 可选链与模板字符串

```ts
const rows: { elevated: boolean }[] = [];
console.log(rows[0]?.elevated); // undefined，不会因第一行不存在而读取失败。
const field = "APP_ENV";
console.log(`Invalid field: ${field}`); // Invalid field: APP_ENV
```

`?.` 是可选链：左边为 `null` 或 `undefined` 时，结果为 undefined；否则继续读取属性。它不检查字段的业务含义，也不吞掉任意异常。

反引号包住模板字符串；`${表达式}` 把表达式的结果插到文字中。项目里 `[...new Set(...)]` 的读法是：先创建 Set 去重，再用 `...` 将其中元素展开成数组。看一个拆开后的例子：

```ts
const fields = ["APP_ENV", "APP_ENV", "DATABASE_URL"];
const unique = new Set(fields);
const list = [...unique];
console.log(list.join(", ")); // APP_ENV, DATABASE_URL
```

`new` 根据类创建一个对象；这里用已有的 `Set` 类，不要求现在学会自己写类。`new URL(value)` 同理创建 URL 对象，但解析失败会抛错，因此项目使用 try/catch。

[表定义](../src/server/core/schema.ts) 的 `sql\`${table.id} = 1\`` 则是**带标签的模板**：前面的 `sql` 函数接收模板片段与插值，生成 SQL 对象；不是普通字符串拼接。其具体参数处理由 Drizzle 决定，不能把任意拼接的字符串都说成安全 SQL。

## 11. import、export 与模块

一个文件可以导出能力，另一个文件导入使用。下面是项目阅读片段：

```ts
import { Pool } from "pg";
import * as schema from "./schema";
export function createDatabase(connectionString: string) {
  // 完整函数见 src/server/core/database.ts；这里仅演示模块语法。
}
```

`{ Pool }` 是按名字导入；`"pg"` 是安装的包名。`"./schema"` 是当前目录里的文件。`* as schema` 把该模块的导出集合到 schema 这个名字下。

`export` 让其他文件能够导入它。`export default` 是默认导出，导入时通常不加大括号。本项目布局用默认导出，因为 Next 按约定读取页面组件。

`import type { Metadata } from "next"` 只导入类型，不引入运行时值。`import "./globals.css"` 不接收变量，表示引入样式，由框架构建工具处理。

`node:fs`、`node:util` 是 Node 内置模块，和第三方包不同。看到 `process.env` 要知道它来自 Node 运行环境，不是 TS 自带的类型魔法。文件放在 `server/` 目录也不自动产生权限隔离，具体边界仍由框架和代码确保。

## 12. Promise、async、await 与清理

数据库操作需要等结果；Promise 表示一个将来成功或失败的结果。

```ts
async function readTitle(): Promise<string> {
  return "首页";
}
async function main() {
  console.log("开始");
  const title = await readTitle();
  console.log(title);
}
main().catch(() => {
  console.error("读取失败");
});
```

输出“开始”“首页”。`async` 让函数始终返回 Promise；即使写 `return "首页"`，调用得到的仍是 Promise。`Promise<string>` 表示未来成功结果应为字符串。`await` 等成功后取出值；失败时像抛出异常，可以由 try/catch 处理。

等待会暂停当前 async 函数的后续执行，把机会让给其他任务；不是让整台电脑停止，也不自动把 CPU 密集计算变成并行。上例没有真实 I/O，是为了先观察返回值和执行顺序。

`main().catch(...)` 处理 Promise 的失败；和第 9 节的 `catch` 代码块写法不同，但都用于错误处理。项目里省略错误详情是为了不输出数据库凭据。

数据库中的项目片段：

```ts
// 阅读片段：pool 来自 createDatabase，不可单独运行。
const client = await pool.connect();
try {
  await client.query("SELECT 1");
} finally {
  client.release();
}
```

先拿到连接才进入 try；成功取得的连接在 finally 归还。`release()` 是同步方法，不写 await；`pool.end()` 返回 Promise，需要等待。方法是否异步由库接口决定，不是凭名字猜。

`await Promise.all([owner.end(), runtime.end()])` 同时等待两个关闭动作；任一个失败，组合 Promise 就失败，但它不会自动取消另外一个动作。事务必须按顺序执行，不能看到 await 就全部改成 Promise.all。

项目对应：[迁移](../scripts/migrate.ts)、[连接工厂](../src/server/core/database.ts)、[集成测试](../tests/integration/database.test.ts)。

## 13. 从简单函数走到 JSX 和 React 布局

JSX 是描述界面的表达式，放在 `.tsx` 文件里。下面是项目布局的阅读片段：

```tsx
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
```

先不看类型，它大致相当于 `function RootLayout(props) { ... }`，通过 `props.children` 取得内部页面。参数位置的 `{ children }` 使用第 7 节的解构。调用方是 Next 框架，不需要我们手动调用 RootLayout。

`: Readonly<{ children: React.ReactNode }>` 修饰整个参数对象：必须有 children 属性，其类型是 React 能渲染的节点。`React.ReactNode` 是类型命名空间里的名字，不是要调用的函数。

`<html>`、`<body>` 是元素；`lang="zh-CN"` 是属性；JSX 里的 `{children}` 表示把 JS 表达式结果放到这里。它和解构的大括号外形相同，用途不同。`return (` 后换行可让多行 JSX 作为一个完整表达式；不要把 return 单独写一行再另起表达式。

组件名用大写，如 `<Link href="/">首页</Link>`；原生元素用小写。`className` 是 JSX 写 CSS 类名的属性。前端显示文字不代表已经有数据库存取；本阶段页面仍是工程启动页。

项目对应：[layout.tsx](../src/app/layout.tsx)、[page.tsx](../src/app/page.tsx)。页面练习在 F00a 做，用 `pnpm dev` 在浏览器检查，不用 tsx 直接执行布局文件。

## 14. 把真实的复杂行拆开读

[env.ts](../src/server/core/env.ts) 用这一段只输出出错字段名：

```ts
// 项目阅读片段；result 是 safeParse 的失败结果。
[...new Set(result.error.issues.map((i) => i.path.join(".")))].join(", ")
```

不要从最左边硬背；从里面往外读：

1. `result.error.issues`：取得错误数组。
2. `.map((i) => ...)`：每个错误交给参数 i。
3. `i.path.join(".")`：把路径片段连接成字段路径字符串。
4. `new Set(...)`：把重复路径去掉。
5. `[...集合]`：转回数组。
6. `.join(", ")`：拼成可读字段列表。

能独立运行的等价拆解示例：

```ts
const issues = [{ path: ["APP_ENV"] }, { path: ["APP_ENV"] }];
const paths = issues.map((issue) => issue.path.join("."));
const uniquePaths = new Set(paths);
const message = [...uniquePaths].join(", ");
console.log(message); // APP_ENV
```

这里没有读取原始配置值，目的是避免错误文字带出秘密。写得短不是必须；自己开发时先写容易解释的多行版本，再考虑是否合并。

## 15. 练习：能改、能解释，再回到功能教材

先合上答案，使用前面的 practice.ts 文件。每题都运行示例和类型检查。

### A. 写一个标题检查函数

要求：输入 `string | undefined`，只有去掉首尾空格后还有文字才返回 true。测试 undefined、空字符串、只有空格、正常标题。

<details><summary>参考解法与结果</summary>

```ts
function hasTitle(value: string | undefined): boolean {
  if (value === undefined) return false;
  return value.trim().length > 0;
}
console.log(hasTitle(undefined), hasTitle(""), hasTitle("  "), hasTitle("首页"));
// false false false true
```

先判断 undefined，才能对字符串调用 trim。只写 `!!value` 会错误地让只有空格的字符串通过。

</details>

### B. 为什么这个箭头函数不返回对象？

```ts
const build = () => { title: "首页" };
console.log(build()); // undefined
```

<details><summary>参考解法与原因</summary>

改为 `const build = () => ({ title: "首页" });`，或 `const build = () => { return { title: "首页" }; };`。原来的大括号是函数体，`title:` 被当成 JS 标签语句，并未返回对象。这类代码可能可以执行，但违背意图。

</details>

### C. 修改配置但保留原对象

给定 `const original = { title: "旧", visible: true }`，创建一个标题为“新”的对象，确认原对象标题仍是“旧”。

<details><summary>参考解法与原因</summary>

`const changed = { ...original, title: "新" };`。打印两个标题应为“旧 新”。如果把 `...original` 写在末尾，就会把新标题覆盖回旧标题。

</details>

### D. TS 能替你确认数据库返回值吗？

如果写 `pool.query<{ elevated: boolean }>(...)`，而 SQL 返回一个字符串，类型标注会在运行时把字符串变成 boolean 吗？

<details><summary>参考答案</summary>

不会。这是类型参数，不是转换或运行时校验。必须让 SQL 与类型对应；对不可信输入要做实际检查。不能用类型断言或泛型“消除红线”后就当作边界可靠。

</details>

## 后续功能怎样增补

每次实现新功能，我先列出实际新增的语法。已有知识链接到本页固定章节；新知识在这里添加“最小例子 → 符号拆解 → 执行结果 → 项目用法 → 常见错误 → 练习”。功能教材标明先读哪些章节，源码关键语法注释链接到对应章节。不会只列一个语法名就要求你会，也不提前堆与代码无关的高级概念。

| 首次功能 | 已覆盖的知识 | 在哪里实际使用 |
|---|---|---|
| F00a | 值/对象/数组、函数/回调、条件/循环、展开/解构、模块 | 配置、脚本、测试 |
| F00a | 联合类型、Record/泛型、类型缩小、Readonly | 配置、数据库查询、布局 |
| F00a | 异常、模板字符串/标签、Set、可选链、异步/Promise | 迁移、数据库检查、schema |
| F00a | JSX、组件参数与 children | 页面与布局 |

学习入口见 [learn/README.md](README.md)。语法教材是理解代码的辅助，不取代功能的方案、SQL 权限、工具配置与验收教学，也不意味着你已理解或已批准 F00a。

本版验证（2026-09-22）：16 个独立 TS 示例实际执行成功，输出与文中一致；strict 类型检查通过。标注为项目阅读片段的代码不算独立运行示例；故意错误的注释行没有纳入通过结论。

## 16. F00b 新语法：缺省值、正则、事件与进程

本节首次用于 [部署准备](F00b.md)，接在已有内容后持续保留。示例没有网络请求。

### 16.1 `??` 与 `||` 的不同

```ts
function choose(value: string | undefined) {
  return value ?? "8080";
}
console.log(choose(undefined)); // 8080
console.log(choose("")); // 空字符串，不会换成默认值。
function chooseOr(value: string | undefined) {
  return value || "8080";
}
console.log(chooseOr("")); // 8080
```

`??` 叫空值合并，只处理 null 或 undefined；`||` 会把所有假值当作选择右边的条件。部署里空字符串属于明确但错误的输入，不能悄悄当成用户没设置 PORT，所以选 `??`。项目中的 `code ?? 1` 同理：保留成功退出码 0，只对缺失值给 1。

### 16.2 正则是文字格式规则

```ts
const pattern = /^[1-9][0-9]{0,4}$/;
console.log(pattern.test("8080")); // true
console.log(pattern.test("1e3")); // false
console.log(pattern.test("65536")); // true：格式对，不等于数值范围对。
```

两侧 `/` 表示正则表达式；`^` 是开头，`$` 是结尾；`[1-9]` 是一位非零数字；`[0-9]{0,4}` 是后面零到四位数字。`test(文字)` 返回是否匹配。最后还要 `Number(rawPort) > 65535` 检查范围。

`Number` 把文字转数字；`String` 把值转文字。它们是 JS 内置转换，不是 TS 的 `number` / `string` 类型标注。转换不代表校验完整，因此先检查格式。

### 16.3 事件回调：监听、触发、移除

下面可在前面介绍的 practice.ts 中独立执行：

```ts
import { EventEmitter } from "node:events";
const events = new EventEmitter();
const report = () => console.log("收到停止事件");
events.on("stop", report);
events.emit("stop"); // 打印一次。
events.off("stop", report);
events.emit("stop"); // 不再打印。
```

这是 Node 的事件 API，不是 TS 新语法。`on` 登记函数，`emit` 触发事件，`off` 移除同一个函数引用。重新写一个看起来相同的箭头函数也是另一个函数，不能用它移除原监听器。`once` 则只监听一次。

项目中的 `process.on("SIGTERM", terminate)` 接收操作系统停止信号；`child.on("exit", ...)` 接收子进程退出事件。进程不是线程，也不是 Promise：需要事件通知它什么时候退出。停止信号也不保证程序一定正常收尾，所以平台需要最终终止机制。

### 16.4 把完成事件变成 Promise

```ts
const finished = new Promise<number>((resolve) => {
  resolve(0);
});
async function main() {
  const code = await finished;
  console.log(code); // 0
}
main();
```

`new Promise<number>` 创建一个未来产生数字的结果；传进去的函数立即执行，参数 resolve 是“把结果设为成功”的函数。实际进程测试中不会立刻 resolve，而是在 exit 事件到来时调用；error 事件调用第二个参数 reject 来表示失败。

`Promise.race([A, B])` 得到最先落定的结果，可能成功也可能失败。它不会取消较慢的任务，更不会自动杀子进程。测试把退出事件与超时放在一起，还必须另写清理逻辑。

### 16.5 本轮测试脚本里的其他读法

| 写法 | 解释与项目用途 |
|---|---|
| `import { setTimeout as delay }` | 导入时改本地名字，避免与普通 setTimeout 混淆；这里导入的是 Node 返回 Promise 的计时器 |
| `delete env.MIGRATION_DATABASE_URL` | 删除对象属性；不删除环境文件。本轮从测试环境对象去掉继承的迁移凭据 |
| `for (let attempt = 0; attempt < 100; attempt += 1)` | 先设为 0；每轮前检查小于 100；每轮后加 1。和 for...of 取元素不同 |
| `break` | 退出当前循环；这里就绪后停止等待，不退出整个脚本 |
| `chunk.toString()` | 把日志数据块转换为文字，用于判断是否就绪 |
| `await mkdir(path, { recursive: true })` | Node 文件 API，允许补齐缺失父目录，不是 TS 语法 |
| `AbortSignal.timeout(3000)` | 给 fetch 一个超时取消信号；此为运行时 API，不是 await 自带功能 |

**练习：**如果 `PORT=""`，用 `||` 和 `??` 的版本各得到什么？如果子进程退出码为 0，为什么不能用 `code || 1`？

<details><summary>答案</summary>

`"" || "8080"` 得到默认端口，而 `"" ?? "8080"` 保留空字符串让校验拒绝。`0 || 1` 会把成功改成失败；`0 ?? 1` 保留 0。因此缺失值与合法假值必须区分。

</details>

## 17. F01a 新语法：接口、未知数据、时间和测试替身

本节配合 [F01a 会话教材](F01a.md)，保留此前所有章节。下面完整 TS 小例子可以分别放进 `.local/learn-ts/practice.ts`，用 `node --import tsx .local/learn-ts/practice.ts` 运行，再按前文单文件命令类型检查。

### 17.1 `interface` 规定对象需要具备哪些能力

```ts
interface TitleStore {
  read(): Promise<string | null>;
}
const store: TitleStore = {
  async read() { return "首页"; },
};
async function main() {
  console.log(await store.read()); // 首页
}
main();
```

`interface` 声明一种对象类型；TitleStore 是名字。`read()` 是方法签名，冒号后面是返回类型。`Promise<string | null>` 表示将来得到字符串或 null。接口不执行 read，也不自动建数据库；const store 里的函数才是真正实现。

`Promise<void>` 表示异步操作结束时没有需要使用的返回结果，仍可能抛错。项目 SessionStore 用接口约定 insert/find/revoke，不要求业务函数知道底层用 Map 还是 PostgreSQL。

### 17.2 `unknown`：先检查，才能使用

```ts
function titleLength(value: unknown): number {
  if (typeof value !== "string") return 0;
  return value.length;
}
console.log(titleLength("首页"), titleLength(null), titleLength(123)); // 2 0 0
```

unknown 表示目前不知道类型；不能直接读取 value.length。`typeof value` 在运行时得到类型文字，判断之后 TS 将这一分支内的 value 缩小为 string。不要用 any 绕过检查；any 会让许多危险操作直接通过类型检查。

项目中的 verifyIdentity 返回 unknown，是因为外部服务的数据必须实际校验；store.find 返回 unknown，是因为 SQL 返回形状也不凭泛型保证。z.safeParse 就是实际检查的一种方式。

### 17.3 两种 `typeof` 与 `z.infer`

```ts
import { z } from "zod";
const schema = z.object({ title: z.string() });
type Page = z.infer<typeof schema>;
const page: Page = { title: "文字" };
console.log(typeof page, page.title); // object 文字
```

`typeof page` 出现在运行表达式中，返回 "object" 等文字；`typeof schema` 出现在类型位置，取得变量 schema 的 TS 类型，不执行打印。`z.infer<...>` 从 Zod 模型类型推导校验成功后的数据类型，避免模型和手写类型各维护一份。

`const page: Page` 仍只做静态检查；外部输入必须另调用 schema.safeParse，不能因为写了 Page 就省略运行时检查。项目里的 SessionRecord 由 recordSchema 推导。

导入列表里的 `import { hashToken, type SessionRecord } from "..."` 同时导入一个运行时函数和一个只用于类型检查的名字；`type` 修饰后者，构建时不会把类型当作运行时值。

### 17.4 `?`、`null` 与闭包

```ts
function createClock(options: { now?: () => Date }) {
  const read = options.now ?? (() => new Date("2026-09-22T00:00:00Z"));
  return { getTime() { return read().getTime(); } };
}
console.log(createClock({}).getTime()); // 1790035200000
```

`now?` 表示属性可以不提供；`() => Date` 表示“无参数、返回 Date 的函数”。这和三元表达式 `条件 ? A : B`、可选链 `?.` 不同，要看位置。

这里返回对象里的 getTime 还能使用外层 read，即使 createClock 已经执行完；这种函数保留外层变量访问能力的现象叫闭包。会话服务通过闭包保存配置、存储与时钟依赖。

`null` 是明确表示“没有”的值；`undefined` 常表示未提供。本项目 revokedAt 必须是 Date 或 null，不能省略。Zod 的 `.nullable()` 允许 null；它与允许省略字段的 `.optional()` 不同。

### 17.5 Date 是时间点，毫秒不是秒

```ts
const start = new Date("2026-09-22T00:00:00Z");
const end = new Date(start.getTime() + 60 * 60 * 1000);
console.log(end.toISOString()); // 2026-09-22T01:00:00.000Z
console.log(end.getTime() - start.getTime()); // 3600000
console.log(Number.isNaN(new Date("invalid").getTime())); // true
```

字符串末尾 Z 表示 UTC；Date 内部表示时间点，不把“北京时间”存成另一个不同时间点。getTime 返回从 Unix 起点算起的毫秒数，所以一小时是 60 分 × 60 秒 × 1000 毫秒。

`new Date("invalid")` 不一定抛错，而是产生 Invalid Date；其 getTime 为 NaN。项目用 `z.date()` 拒绝无效日期，不能只判断 `value instanceof Date` 就认为日期有效。

### 17.6 Map：按键保存测试记录

```ts
const rows = new Map<string, { title: string }>();
rows.set("first", { title: "首页" });
console.log(rows.get("first")?.title); // 首页
console.log(rows.get("missing") ?? null); // null
```

Map 的尖括号分别声明键和值的类型；set 写入或覆盖，get 读取，没有对应键时返回 undefined。它保存在当前进程内存里，重启会消失。本项目只有单元测试用 Map；真正会话必须在数据库持久化。

### 17.7 Buffer 与摘要：这是 Node API，不是 TS 类型变换

```ts
import { createHash, timingSafeEqual } from "node:crypto";
const digest = createHash("sha256").update("teaching-only").digest("hex");
const bytes = Buffer.from(digest, "hex");
console.log(digest.length, bytes.length); // 64 32
console.log(timingSafeEqual(bytes, Buffer.from(digest, "hex"))); // true
```

Buffer 装的是字节；十六进制字符串每两个字符编码一个字节。`Buffer.from(..., "hex")` 是解码，`digest("hex")` 是把摘要编码成文字。timingSafeEqual 的两个 Buffer 必须长度相同，否则会抛错；所以项目先检查格式。

这个例子只演示 API。`"teaching-only"` 是可预测的文字，不是安全令牌生成方式。实际会话先用 randomBytes 生成随机原值，再算摘要；不要照搬为密码存储方案。

### 17.8 测试中的 `vi.fn` 和 `vi.mocked`

`vi.fn<(proof: unknown) => Promise<unknown>>()` 创建一个带明确函数签名的测试替身。泛型里的 `=>` 描述类型，传给 mockResolvedValue 的对象才是运行时数据。

`vi.mocked(store.find)` 帮 TS 将已经是 mock 的方法按 mock API 使用；它不会在运行时自动替换真实方法。测试中 store.find 本来就用 vi.fn 创建，才可以调用 mockRejectedValueOnce 等方法。

`expect(...).rejects.toThrow(...)` 断言 Promise 拒绝；必须 await，让测试等到失败结果。否则测试可能过早结束。`beforeEach` 每项测试前执行；mockReset 清除历史设置与调用，再设本项默认行为。

**练习：**接口声明一个 `read(): Promise<string>`，却实现 `read() { return "首页"; }`，为什么类型检查失败？

<details><summary>答案</summary>

普通函数返回字符串，接口要求 Promise。改为 `async read() { return "首页"; }`，或者显式返回 Promise.resolve("首页")。不能用类型断言把普通字符串变成 Promise；类型断言不会改变运行行为。

</details>

本节验证（2026-09-22）：7 个完整示例均实际执行，输出与注释一致，并通过 strict 类型检查。项目片段和练习中的错误写法不计入成功例子。

## 18. F01b 新语法：HTTP、流与 React 状态

配合 [F01b 教材](F01b.md)。先在小例子中理解，再读请求处理和表单代码；浏览器 JSX 片段不能当作 Node 脚本运行。

### 18.1 自定义 Error 类与 `instanceof`

```ts
class RequestError extends Error {
  constructor(public readonly status: number, public readonly code: string) {
    super(code);
  }
}
const error = new RequestError(413, "TOO_LARGE");
console.log(error instanceof Error, error.status, error.message); // true 413 TOO_LARGE
```

class 定义对象的构造方式；extends Error 表示继承 Error；constructor 是 new 时调用的构造函数；super(code) 调用父类构造函数，设置 message。

参数前的 `public readonly` 是 TS 参数属性简写：同时声明并赋值这个对象属性，公开可读、类型检查时不可重新赋值。它不在运行时冻结对象。`instanceof` 在运行时检查对象是否来自对应构造链；本项目用它区分受控错误和不应回显的原始错误。

### 18.2 `as const` 与只读元组

```ts
const entries = [["session", true], ["csrf", false]] as const;
for (const [name, httpOnly] of entries) {
  console.log(name, httpOnly); // session true，然后 csrf false
}
```

元组是每个位置有明确含义的数组；这里第一个位置是名字，第二个是布尔值。as const 保留字面量与只读结构，让 TS 知道位置对应的类型；不在运行时复制或冻结数组。

本项目 Cookie 列表含“名字、值、是否 HttpOnly”。如果当作普通混合数组，TS 可能把各位置都视为 string 或 boolean 的联合；明确元组后，解构使用更清楚。它不是对外部数据的运行时校验。

### 18.3 Request、Response 与 JSON

```ts
async function main() {
  const request = new Request("https://example.com/api/demo", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title: "首页" }),
  });
  console.log(request.method, request.headers.get("content-type")); // POST application/json
  console.log((await request.json()).title); // 首页
  const response = Response.json({ ok: true }, { status: 200 });
  console.log(response.status); // 200
}
main();
```

这里创建对象而没有 fetch，因此没有发送网络请求。JSON.stringify 将对象转成 JSON 文字；request.json 读取并解析正文，返回 Promise。解析成功仅证明 JSON 格式合法，不证明字段满足业务要求。

Request/Response/Headers 是运行时 Web API，不是 TS 语法。本课实际凭据接口使用受限流读取，不直接照搬示例的 request.json，因为还要控制字节数和等待时间。

### 18.4 流、解构读取和 `while (true)`

```ts
async function main() {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode("你"));
      controller.close();
    },
  });
  const reader = stream.getReader();
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
  }
  console.log(size); // 3
}
main();
```

ReadableStream 把数据分块提供；Uint8Array 是字节数组；enqueue 放入一块数据，close 表示不再有新数据。TextEncoder 将字符串编码成 UTF-8 字节。

reader.read 返回 `{value, done}`；done 为真后 break 退出循环。`while (true)` 不是要求永远执行，而是靠循环内部的 break/异常结束。本项目还有超时，否则恶意来源可能永远不 close。

`Promise<never>` 在超时分支表示这个 Promise 不会成功产生值，只会拒绝；不代表代码不会执行。计时器句柄写 `ReturnType<typeof setTimeout>`，是让 TS 取得 setTimeout 函数返回值的类型，适应 Node 与浏览器类型差异。

### 18.5 Promise 清理与 `void`

```ts
async function main() {
  await Promise.resolve("结果")
    .then((value) => console.log(value))
    .finally(() => console.log("收尾"));
}
void main(); // 输出“结果”“收尾”
```

then 处理成功结果，catch 处理失败，finally 无论成功失败都收尾。它们会返回新的 Promise；finally 不应被理解成“自动忽略异常”。

表达式前的 void 表示不使用返回值，**不会自动处理 Promise 拒绝**。本项目 `void reader.cancel().catch(...)` 明确接住取消错误，不能简化成 void 就以为没有未处理异常。

AbortController 用于主动取消；AbortSignal.timeout 提供截止信号；AbortSignal.any 合并“页面卸载取消”和“等待超时”两种条件。取消客户端等待不能撤销服务器已经完成的数据库写入，页面因此要求刷新确认状态而不盲目重试。

### 18.6 React state：数据变了，让界面重新画

项目阅读片段（放在 .tsx 组件里，不是独立 Node 程序）：

```tsx
const [busy, setBusy] = useState(false);
return <button disabled={busy} onClick={() => setBusy(true)}>
  {busy ? "正在处理…" : "登录"}
</button>;
```

useState(false) 提供当前值和更新函数；数组解构把它们分别叫 busy 与 setBusy。调用更新函数让 React安排下一次渲染，不是直接改 DOM，也不保证本行之后 busy 马上变成 true。

onClick 接收函数，而不是函数执行结果；`onClick={send()}` 会在渲染时执行，通常不是你要的。JSX 里的 disabled 接受布尔值，花括号内用 JS 表达式。

`"use client"` 是 Next 的模块边界标记，使组件可以用状态、事件和浏览器 API；它不等于“所有数据都可以交给客户端”。页面只传 enabled，不传服务端凭据。

### 18.7 ref 与 effect：保存句柄、启动与停止副作用

项目阅读片段：

```tsx
const pending = useRef(false);
useEffect(() => {
  const active = new AbortController();
  // 在这里启动受控请求，实际项目还有超时与错误分支。
  return () => active.abort();
}, []);
```

ref 的 `.current` 可在函数调用之间保存值；修改它不会触发重新渲染。因此 pending.current 可立即阻止重复提交，而 busy state 负责更新界面。

useEffect 在渲染提交后执行副作用；返回的函数是清理逻辑，组件卸载或依赖变化重新运行前会调用。依赖数组 `[]` 表示没有变化依赖，`[enabled]` 则在 enabled 改变时重跑；开发环境的严格模式可能额外执行启动/清理，代码必须能正确收尾。

不要把旧组件请求结果写进新状态：本项目检查取消信号与 mounted ref，卸载时取消正在等待的请求。ref 不是线程锁；服务端并发仍由数据库处理。

### 18.8 表单事件、FormData 与类型位置

项目阅读片段：

```tsx
function submit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  const form = event.currentTarget;
  const values = new FormData(form);
  const email = String(values.get("email") ?? "");
  form.reset();
  // 完整项目会把 email 与密码交给受控请求；这里省略请求逻辑。
}
```

FormEvent<HTMLFormElement> 是 React 提供的事件类型，泛型告诉 TS currentTarget 是表单。preventDefault 阻止浏览器默认整页提交，由我们的 fetch 接管。currentTarget 是监听器绑定的表单，不必等于触发事件的内部按钮。

FormData 按控件 name 收集值；get 可能返回字符串、文件或 null，所以要处理结果，再由服务端 Zod 校验。form.reset 重置输入，不能保证系统内存中所有密码副本被抹除。

`Record<string, string>[]` 表示“由字符串键值对象组成的数组”。本轮测试将不同请求头组合显式标注为这个类型，避免 TS 推断成许多带可选 undefined 属性的联合，和 Request 的 headers 类型冲突。

**练习：**按钮 disabled 和 pending ref 是否足以防止用户刷身份服务调用？

<details><summary>答案</summary>

不够。它们只控制当前页面的交互；用户可以直接发送 HTTP 请求。可信限制必须在服务端、在身份服务调用前执行，并由共享数据库原子计数。

</details>

本节验证（2026-09-22）：5个完整TS示例实际运行并通过strict类型检查；JSX为项目阅读片段，随应用构建与浏览器交互验证，不是独立Node示例。

## 19. P01 原型中的 JavaScript 与浏览器 API

本节配合 [P01](P01.md)。本轮文件是 `.mjs`，写的是 JavaScript 模块，没有 TS 类型或 JSX。浏览器提供 DOM（页面元素对象）、事件和媒体查询；Node 可运行纯函数，却没有 `document`。旧章节继续保留。

先复习第 2–7 节的变量、对象、函数、条件、循环与展开；第 10 节的可选链/模板字符串；第 11 节的模块。新出现的 `%` 是**取余**，`===` 比较值与类型，`? :` 在两个结果中选择一个。下面可在浏览器控制台或 `node` 交互环境运行：

```js
const count = 3;
const next = (2 + 1 + count) % count;
const previous = (0 - 1 + count) % count;
console.log(next, previous); // 0 2
function offset(index, active) {
  let value = (index - active + count) % count;
  if (value > count / 2) value -= count;
  return value;
}
console.log([0, 1, 2].map(index => offset(index, 0))); // [0, 1, -1]
```

三个位置从 0 开始编号。加上数量让 -1 先变成2；再取余把3变成0。`value -= count` 等于 `value = value - count`。最后一张移到左边，所以真实示例初始在中央，两张占位在两侧。项目位置：`book-display.mjs` 的 `coverPose()` 与 `select()`。这段公式服务固定三张原型；正式更多数量要额外验证，不要把它当无限数量布局承诺。

### 从页面取值和更新页面

在原型书籍页打开浏览器控制台，执行以下**只读**示例：

```js
const shelf = document.querySelector('[data-book-display]');
console.log(shelf.dataset.active); // 初次进入通常为字符串 "0"；历史恢复时可能不同
console.log(Number(shelf.dataset.active)); // 转成数字
const covers = [...shelf.querySelectorAll('.shelf-item')];
console.log(covers.length); // 3
```

`querySelector` 找第一个匹配元素，找不到返回 `null`；`.shelf-item` 找 class，`[data-book-display]` 找属性。`querySelectorAll` 返回元素集合，`[...]` 展开为数组，才能方便调用 `map` 等方法。HTML 的 `data-active="0"` 对应 `dataset.active`，属性是字符串，计算前需转换。

更新动作分别是 `el.classList.toggle('is-active', true)`（加/删 class）、`el.style.setProperty('--nudge', '16px')`（写 CSS 自定义属性）、`el.setAttribute('aria-pressed', 'true')`（给辅助技术状态）、`el.textContent = '2 / 3'`（替换纯文字）。它们是 DOM API，不是 TypeScript 类型能力。项目的 `markActive()` 用这些 API 让同一个 `active` 同步控制视觉、文字与可访问状态。

### 监听、清理、可选值

```js
const controller = new AbortController();
const options = { signal: controller.signal };
let countClicks = 0;
function countClick() { countClicks += 1; console.log(countClicks); }
document.addEventListener('click', countClick, options);
// 此时点击页面会打印 1、2……；做完练习一定执行下一行。
controller.abort();
```

`addEventListener` 让浏览器在动作发生时调用函数。`AbortController` 把这一组监听登记在同一份 signal 上；`abort()` 撤销监听，避免离开页面后旧逻辑继续运行。函数名不加括号表示“交给浏览器以后调用”；`countClick()` 则是“立刻调用”。本项目路由替换 DOM 前执行 `homeCleanup()`，它最终调用 `abort()` 和 `cancelAnimationFrame()`。

`remembered?.active` 表示 remembered 不存在时返回 undefined，避免直接读取属性出错；`{ scroll = true } = {}` 是参数解构与缺省值，允许 `select(1)` 和 `select(1, {scroll:false})` 两种调用。`{...options, passive:true}` 复制原 options 再补一项，表示滚动监听不会阻止默认滚动。

### 浏览器测量与动效偏好

- `matchMedia('(prefers-reduced-motion: reduce)').matches` 得到布尔值；CSS 也必须写同样的媒体规则，才能连阴影变换和过渡一起停止。
- `scrollLeft` 是容器横向位置；`clientWidth` 是可视宽，`scrollWidth` 是全部内容宽；`offsetLeft/offsetWidth` 测量布局位置/宽度。这里用相对定位的 track 作为定位父元素，避免算到整页坐标。
- `scrollTo({left, behavior:'smooth'})` 滚动**这个容器**，减少动效用 `instant`。不要替换为可能连页面一起移动的 `scrollIntoView()`。
- `requestAnimationFrame(callback)` 将更新安排在浏览器下一帧；返回编号可供 `cancelAnimationFrame(id)` 取消。本项目仅合并滚动事件，没有每帧永久跑的书架动画。

常见错误：在 Node 里读 document 会报未定义；把 dataset 的 "2" 与1直接相加得到 "21"；只停止 JS 但保留 CSS transition 仍会动；离页忘记清理导致监听累积。

练习：不用改网站，在第一段例子里算 `offset(1,2)`，再把 `count` 改为1观察唯一位置。参考结果：-1；唯一位置 offset(0,0) 为0。单本原型的控件/文案并未因此自动适配，逻辑公式与完整产品是两层验收。

## 20. P02：数组检索、展开与事件冒泡

本轮是 JavaScript，新增用法主要是数组组合和 DOM 行为，不是 TS 类型或 React。先复习第6节回调与第19节浏览器API，再跟做 [P02](P02.md)。

下面整段可粘到 Node 或浏览器控制台运行：

```js
const query = ' Agent   工具 ';
const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
console.log(terms); // ['agent', '工具']
const rows = [
  { title: 'Agent 工具', text: '权限检查' },
  { title: '阅读', text: '一本公开书稿' }
];
const found = rows.filter(row => terms.every(term =>
  `${row.title} ${row.text}`.toLowerCase().includes(term)
));
console.log(found.length); // 1
const score = terms.reduce((total, term) =>
  total + (rows[0].title.toLowerCase().includes(term) ? 3 : 0), 0);
console.log(score); // 6
const chapters = [{ sections: ['引言', '正文'] }, { sections: ['练习'] }];
console.log(chapters.flatMap(chapter => chapter.sections)); // ['引言', '正文', '练习']
console.log(chapters.at(-1).sections[0]); // '练习'
```

- `/\s+/` 是正则：一个或多个空白；split 以它为分隔拆字符串，filter(Boolean) 去掉空字符串。不是中文分词。
- every 要求每一个词都满足条件；includes 判断是否包含。这里统一转小写才让 Agent 与 agent 相同。
- reduce 的第二个参数0是初始总分；回调返回下一轮累计值。`条件 ? 3 : 0` 是条件表达式：标题含这个词加3，否则加0。
- flatMap 先 map，再拍平一层。适合“每本书有几个章节→全部章节”；不会自动拍平任意深度。
- at(-1) 读最后一项；空数组返回 undefined。项目高亮逻辑随后用 `|| sections[0]` 处理尚无标题越过阅读线的情况。

项目位置：reading-tools.mjs 的 searchEntries/highlight，以及 personal.js 的 readingEntries。sort 的比较函数返回负数表示a在前，正数表示b在前；本项目在新建的数组上排序，避免修改原始内容顺序。

### HTML 与浏览器负责的部分

`<details><summary>展开参考思路</summary><p>参考答案</p></details>` 是原生可折叠区域；open 属性存在时展开，没有时折叠。它不是 JS 函数，不需要自己写点击处理器。P02 的练习区使用这一结构。

`event.preventDefault()` 取消当前动作的默认行为，例如链接跳转或表单刷新；`event.stopPropagation()` 阻止事件继续冒泡到父级监听。两者不相同。本项目搜索结果既有自己的go逻辑，外层又有通用内部链接处理器，所以结果点击需要两者，避免重复导航。

`dialog.showModal()` 是浏览器API；`close()` 关弹窗，`cancel` 通常对应Esc。元素的 `isConnected` 告诉我们它是否仍在文档里，防止把焦点交回被路由删除的按钮。这些不是TS语言特性。

练习：将第一条 rows.title 改成“工具”，但在 text 加上“Agent 权限检查”，found.length 和标题得分分别多少？参考：1和3。因为匹配看标题+正文，而得分只看标题。


## 21. P03中的 HTML属性与 dataset

本节只补充本轮真实使用的 HTML/DOM 知识，没有新增 TypeScript 类型。模板字符串、函数调用、赋值与字符串先读第1/4/10节；CSS 的变量、选择器和媒体查询在 [P03](P03.md) 分步讲解。

### 一个能直接执行的小例子

打开本地原型，在浏览器开发者工具的 Console 执行（不是在 Node 终端）：

```js
{
  const preview = document.createElement('main');
  const page = 'books';
  preview.dataset.page = page;
  console.log(preview.getAttribute('data-page'));
  console.log(preview.outerHTML);
}
```

预期两行输出：

```text
books
<main data-page="books"></main>
```

外面的 `{}` 建立一个独立作用域，便于重复练习；`const` 声明变量；`document` 是浏览器提供的页面对象；`createElement('main')` 创建尚未放入页面的元素。`preview.dataset` 是浏览器把 HTML `data-*` 属性映射成的对象，`page` 对应 `data-page`。赋值右边的 `page` 是字符串变量，左边的 `.page` 是属性名。`getAttribute` 读取属性，`outerHTML` 返回这个元素连同标签的字符串表示。

真实位置：`prototype/dist/personal.js` 的 `render()` 在路由解析后执行 `main.dataset.page = page`，例如书籍列表为 `books`、书章为 `book`。这只是 DOM 标记，不是路由状态管理、数据库字段或授权判断；浏览器中的属性可被访客修改，不能拿它决定写权限。

### HTML中的属性与 CSS 选择器

`<figure class="hero-still">`：`figure` 是标签名，`class` 是属性，双引号包住属性值。CSS 的 `.hero-still` 匹配这个类；`[data-page="books"]` 匹配对应数据属性。点号是 CSS 类选择器的语法，与 JS 中访问对象属性的点号不是同一种语言规则。

`<img src="media/editorial-still-life.jpg" alt="AI 生成的静物示意">`：`src` 指向相对文件地址，`alt` 是替代文字；图片不是 HTML 背景。`<figcaption>` 为图像提供可见说明。图片存在不代表其内容是真实个人经历，描述必须与来源一致。

### 常见错误与练习

- 在 Node 执行上例提示 `document is not defined`：换到浏览器 Console；Node 没有网页 DOM。
- 写成 `preview.dataset.page = books`：没有引号的 books 会被当成变量名；它若未声明就报错。
- 把 `data-page` 放在 CSS 里当 `.data-page`：点号选的是 class，不是属性；用 `[data-page="books"]`。
- 把数字赋给 dataset 后期待它仍是数字：HTML 属性值是字符串，需要时显式转换并校验。

练习：把 page 改为 `article`，并添加 `preview.dataset.previewMode = 'demo'`。参考结果为 `<main data-page="article" data-preview-mode="demo"></main>`，驼峰属性名映射为带连字符的 HTML 属性。元素尚未 append 到页面，所以练习不会修改当前网站界面。
