import Head from "next/head";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { dTitle, SmallPage, tc } from "@components/main";

const SESSION_API_PATH = "/api/auth/session";
const LOGIN_API_PATH = "/api/auth/login";

export default () => {
    const router = useRouter();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        let active = true;

        const checkSession = async () => {
            try {
                const response = await fetch(SESSION_API_PATH, {
                    method: "GET",
                    credentials: "same-origin",
                    cache: "no-store"
                });
                if (!response.ok) {
                    return;
                }
                const data = await response.json();
                if (active && data?.authenticated) {
                    router.replace("/");
                }
            } catch {
                return;
            }
        };

        void checkSession();

        return () => {
            active = false;
        };
    }, [router]);

    const handleLogin = async (event) => {
        event.preventDefault();

        setSubmitting(true);
        try {
            const response = await fetch(LOGIN_API_PATH, {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ username, password })
            });

            if (response.ok) {
                const data = await response.json();
                if (data?.ok) {
                    tc("登录成功");
                    router.replace("/");
                    return;
                }
            }

            const data = await response.json().catch(() => null);
            tc(data?.error || "账号或密码错误");
        } catch {
            tc("登录服务不可用，请稍后重试");
        } finally {
            setSubmitting(false);
        }
    };

    return (<>
        <Head>
            <title>{`登录 - ${dTitle}`}</title>
        </Head>
        <SmallPage name="登录">
            <p className="fs-14 mb-4">
                账号密码由服务端环境变量校验，请在部署平台设置 `CERTPLE_USERNAME` 与 `CERTPLE_PASSWORD`。
            </p>

            <form onSubmit={handleLogin}>
                <div className="mb-3">
                    <label htmlFor="q-login-username" className="form-label">账号</label>
                    <input
                        id="q-login-username"
                        className="form-control q-form"
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                        autoComplete="username"
                    />
                </div>

                <div className="mb-3">
                    <label htmlFor="q-login-password" className="form-label">密码</label>
                    <input
                        id="q-login-password"
                        className="form-control q-form"
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        autoComplete="current-password"
                    />
                </div>
                <button className="mainBtn btn q-btn fw-bold" type="submit" disabled={submitting}>
                    {submitting ? "登录中..." : "登录"}
                </button>
            </form>
        </SmallPage>
    </>);
};
