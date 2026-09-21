/** Honest boot page: no fake article, login or Agent behavior; current visual prototype stays in prototype/. */
import Link from "next/link";
export default function Home() {
  return (
    <main>
      <Link className="identity" href="/">
        黄凌波<span>LINGBO HUANG</span>
      </Link>
      <p className="eyebrow">开发预览 · F00</p>
      <h1>
        一个自己的地方，
        <br />
        <em>从这里开始。</em>
      </h1>
      <p className="intro">
        文字、书籍与动手的实践。
        <br />
        应用基础正在搭建，内容与功能将逐步开放。
      </p>
      <div className="note">
        当前为工程启动页。正式页面将按已确认的最新原型实现。
      </div>
      <footer>阅读 · 作品 · 书籍 · 关于</footer>
    </main>
  );
}
