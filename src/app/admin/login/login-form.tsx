"use client";
/** Browser auth states; no session tokens or provider credentials enter browser storage.
 * Abort pending requests on unmount; a ref blocks double submission before React rerenders.
 * FormData/state/effects/refs: learn/typescript.md section 18; behavior: learn/F01b.md.
 */
import { useEffect, useRef, useState, type FormEvent } from "react";
const errors: Record<string, string> = {
  UNAUTHENTICATED: "登录未成功，请核对账号或重新登录。",
  FORBIDDEN: "请求校验未通过，请刷新页面后重试。",
  RATE_LIMITED: "尝试次数较多，请十分钟后再试。",
  AUTH_NOT_CONFIGURED: "认证尚未配置，暂时无法登录。",
  AUTH_UNAVAILABLE: "登录服务暂时不可用，请稍后重试。",
  INVALID_REQUEST: "请填写有效的邮箱和密码。",
};
export function LoginForm({ enabled }: { enabled: boolean }) {
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState(enabled);
  const [message, setMessage] = useState(
    enabled ? "正在检查会话…" : errors.AUTH_NOT_CONFIGURED,
  );
  const pending = useRef(enabled);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const active = new AbortController();
    controller.current = active;
    fetch("/api/auth/session", {
      cache: "no-store",
      signal: AbortSignal.any([active.signal, AbortSignal.timeout(10000)]),
    })
      .then((response) => {
        if (active.signal.aborted) return;
        setSignedIn(response.ok);
        setMessage(
          response.ok
            ? "已登录。内容管理功能尚未开放。"
            : response.status === 401
              ? "请输入站长账号。"
              : errors.AUTH_UNAVAILABLE,
        );
      })
      .catch(() => {
        if (!active.signal.aborted) setMessage(errors.AUTH_UNAVAILABLE);
      })
      .finally(() => {
        if (!active.signal.aborted) {
          pending.current = false;
          setBusy(false);
        }
      });
    return () => {
      active.abort();
      controller.current?.abort();
    };
  }, [enabled]);
  async function send(
    path: string,
    body?: { email: string; password: string },
  ) {
    if (pending.current || !enabled) return;
    pending.current = true;
    setBusy(true);
    setMessage("正在处理…");
    const active = new AbortController();
    controller.current = active;
    const timer = setTimeout(() => active.abort(), 15000);
    try {
      const csrfName =
        location.protocol === "https:" ? "__Host-self_csrf" : "self_csrf";
      const csrf =
        document.cookie
          .split(";")
          .map((v) => v.trim())
          .find((v) => v.startsWith(csrfName + "="))
          ?.slice(csrfName.length + 1) ?? "";
      const response = await fetch(path, {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        signal: active.signal,
        headers: {
          "content-type": "application/json",
          "x-auth-request": "1",
          "x-csrf-token": csrf,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const result = await response.json();
      if (active.signal.aborted) return;
      if (response.ok) {
        setSignedIn(result.authenticated === true);
        setMessage(
          result.authenticated
            ? "已登录。内容管理功能尚未开放。"
            : "已退出登录。",
        );
      } else {
        if (response.status === 401) setSignedIn(false);
        setMessage(errors[result.error] ?? errors.AUTH_UNAVAILABLE);
      }
    } catch {
      if (!active.signal.aborted)
        setMessage("网络请求失败，请检查连接后重试。");
    } finally {
      clearTimeout(timer);
      // An unmounted component must not update state; a timed-out mounted form must recover.
      if (controller.current === active && mounted.current) {
        pending.current = false;
        setBusy(false);
        if (active.signal.aborted)
          setMessage("请求超时，请刷新页面确认当前状态。");
      }
    }
  }
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const email = String(values.get("email") ?? "");
    const password = String(values.get("password") ?? "");
    form.reset();
    void send("/api/auth/login", { email, password });
  }
  return (
    <>
      <p className="login-status" role="status" aria-live="polite">
        {message}
      </p>
      {signedIn ? (
        <button disabled={busy} onClick={() => void send("/api/auth/logout")}>
          {busy ? "正在退出…" : "退出登录"}
        </button>
      ) : (
        <form onSubmit={submit} aria-busy={busy}>
          <label htmlFor="login-email">邮箱</label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            required
            maxLength={254}
            disabled={!enabled || busy}
          />
          <label htmlFor="login-password">密码</label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={1024}
            disabled={!enabled || busy}
          />
          <button type="submit" disabled={!enabled || busy}>
            {busy ? "请稍候…" : "登录"}
          </button>
        </form>
      )}
    </>
  );
}
