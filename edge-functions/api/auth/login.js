import { createSessionCookie, validateCredentials } from "../../_shared/auth.js";
import { json, readJSON } from "../../_shared/http.js";

export const onRequestPost = async (context) => {
    const body = await readJSON(context.request);
    const result = validateCredentials(body, context.env);

    if (result.reason === "missing-env") {
        return json({ error: "Missing CERTPLE_USERNAME or CERTPLE_PASSWORD" }, { status: 500 });
    }

    if (!result.ok) {
        return json({ error: "Invalid username or password" }, { status: 401 });
    }

    const cookie = await createSessionCookie(context.request, context.env);
    return json({ ok: true }, { headers: { "Set-Cookie": cookie } });
};
