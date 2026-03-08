import { verifySession } from "../_shared/auth.js";
import { json, readJSON } from "../_shared/http.js";
const KV_BINDING_NAME = "CERTPLE_KV";
const KV_KEY_PREFIX = "certple:";

const withPrefix = (key) => `${KV_KEY_PREFIX}${key}`;

const getKV = () => {
    const binding = globalThis[KV_BINDING_NAME];
    const hasApi = !!(
        binding
        && typeof binding.get === "function"
        && typeof binding.put === "function"
        && typeof binding.delete === "function"
    );
    return hasApi ? binding : null;
};

const requireAuth = async (context) => {
    const session = await verifySession(context.request, context.env);
    if (!session.ok) {
        return json({ error: "Unauthorized" }, { status: 401 });
    }
    return null;
};

const requireKV = () => {
    const kv = getKV();
    if (!kv) {
        throw new Error("KV binding CERTPLE_KV is unavailable in Edge Functions runtime");
    }
    return kv;
};

export const onRequestGet = async (context) => {
    const unauthorized = await requireAuth(context);
    if (unauthorized) {
        return unauthorized;
    }

    const key = new URL(context.request.url).searchParams.get("key") || "";
    if (!key) {
        return json({ error: "Missing key" }, { status: 400 });
    }

    try {
        const kv = requireKV();
        const value = await kv.get(withPrefix(key));
        return json({ key, value: value === undefined ? null : value, backend: "edgeone-kv" });
    } catch (error) {
        return json({ error: error?.message || "Storage API failed" }, { status: 500 });
    }
};

export const onRequestPost = async (context) => {
    const unauthorized = await requireAuth(context);
    if (unauthorized) {
        return unauthorized;
    }

    const body = await readJSON(context.request);
    const key = typeof body.key === "string" ? body.key : "";
    if (!key) {
        return json({ error: "Missing key" }, { status: 400 });
    }

    try {
        const kv = requireKV();
        const value = body.value === null || body.value === undefined ? "" : String(body.value);
        await kv.put(withPrefix(key), value);
        return json({ ok: true, backend: "edgeone-kv" });
    } catch (error) {
        return json({ error: error?.message || "Storage API failed" }, { status: 500 });
    }
};

export const onRequestDelete = async (context) => {
    const unauthorized = await requireAuth(context);
    if (unauthorized) {
        return unauthorized;
    }

    const body = await readJSON(context.request);
    const key = typeof body.key === "string" ? body.key : "";
    if (!key) {
        return json({ error: "Missing key" }, { status: 400 });
    }

    try {
        const kv = requireKV();
        await kv.delete(withPrefix(key));
        return json({ ok: true, backend: "edgeone-kv" });
    } catch (error) {
        return json({ error: error?.message || "Storage API failed" }, { status: 500 });
    }
};
