/** Owner-only entry; credentials are sent to server routes, never directly to a browser auth SDK. */
import Link from "next/link";
import { authConfig } from "../../../server/auth/config";
import { LoginForm } from "./login-form";
import "./login.css";
export const dynamic = "force-dynamic";
export default function LoginPage() {
  return (
    <main className="login-page">
      <Link className="identity" href="/">
        黄凌波<span>LINGBO HUANG</span>
      </Link>
      <section className="login-card" aria-labelledby="login-title">
        <p className="eyebrow">站长入口</p>
        <h1 id="login-title">回到自己的书桌。</h1>
        <p className="login-description">仅限站长登录，暂不提供访客注册。</p>
        <LoginForm enabled={authConfig(process.env) !== null} />
      </section>
      <Link className="login-back" href="/">
        返回网站首页
      </Link>
    </main>
  );
}
