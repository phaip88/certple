import { clearSessionCookie } from "../../_shared/auth.js";
import { json } from "../../_shared/http.js";

export const onRequestPost = async (context) => json(
    { ok: true },
    { headers: { "Set-Cookie": clearSessionCookie(context.request) } }
);
