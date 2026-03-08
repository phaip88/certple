const SESSION_COOKIE_NAME = "certple_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

const encoder = new TextEncoder();

const toBase64Url = (value) => btoa(value).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");

const fromBase64Url = (value) => {
    const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4 || 4)) % 4);
    return atob(padded);
};

const readCookie = (request, name) => {
    const cookieHeader = request.headers.get("cookie") || "";
    const cookies = cookieHeader.split(";").map((item) => item.trim()).filter(Boolean);
    for (const item of cookies) {
        const splitIndex = item.indexOf("=");
        if (splitIndex === -1) {
            continue;
        }
        const key = item.slice(0, splitIndex).trim();
        if (key === name) {
            return item.slice(splitIndex + 1).trim();
        }
    }
    return "";
};

const getAuthConfig = (env) => {
    const username = env?.CERTPLE_USERNAME || "";
    const password = env?.CERTPLE_PASSWORD || "";
    const secret = env?.CERTPLE_SESSION_SECRET || `${username}:${password}:certple`;
    return { username, password, secret };
};

const sign = async (value, secret) => {
    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
    );
    const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
    const bytes = String.fromCharCode(...new Uint8Array(signature));
    return toBase64Url(bytes);
};

const parsePayload = (token) => {
    const [payloadPart, signaturePart] = token.split(".");
    if (!payloadPart || !signaturePart) {
        return null;
    }
    try {
        const payload = JSON.parse(fromBase64Url(payloadPart));
        return { payload, payloadPart, signaturePart };
    } catch {
        return null;
    }
};

export const createSessionCookie = async (request, env) => {
    const { username, password, secret } = getAuthConfig(env);
    if (!username || !password) {
        throw new Error("Missing CERTPLE_USERNAME or CERTPLE_PASSWORD");
    }

    const expiresAt = Date.now() + SESSION_MAX_AGE * 1000;
    const payloadJson = JSON.stringify({ username, expiresAt });
    const payloadPart = toBase64Url(payloadJson);
    const signaturePart = await sign(payloadPart, secret);
    const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";

    return `${SESSION_COOKIE_NAME}=${payloadPart}.${signaturePart}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE}${secure}`;
};

export const clearSessionCookie = (request) => {
    const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
    return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
};

export const verifySession = async (request, env) => {
    const token = readCookie(request, SESSION_COOKIE_NAME);
    if (!token) {
        return { ok: false };
    }

    const parsed = parsePayload(token);
    if (!parsed) {
        return { ok: false };
    }

    const { username, password, secret } = getAuthConfig(env);
    if (!username || !password) {
        return { ok: false, reason: "missing-env" };
    }

    const expectedSignature = await sign(parsed.payloadPart, secret);
    if (expectedSignature !== parsed.signaturePart) {
        return { ok: false };
    }

    if (!parsed.payload || parsed.payload.username !== username) {
        return { ok: false };
    }

    if (!parsed.payload.expiresAt || parsed.payload.expiresAt < Date.now()) {
        return { ok: false, expired: true };
    }

    return { ok: true, username };
};

export const validateCredentials = (body, env) => {
    const { username, password } = getAuthConfig(env);
    if (!username || !password) {
        return { ok: false, reason: "missing-env" };
    }
    const inputUsername = typeof body?.username === "string" ? body.username.trim() : "";
    const inputPassword = typeof body?.password === "string" ? body.password : "";
    return { ok: inputUsername === username && inputPassword === password };
};
