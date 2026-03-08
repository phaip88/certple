export const json = (data, init = {}) => {
    const headers = new Headers(init.headers || {});
    if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json; charset=UTF-8");
    }
    return new Response(JSON.stringify(data), {
        ...init,
        headers
    });
};

export const readJSON = async (request) => {
    try {
        return await request.json();
    } catch {
        return {};
    }
};

export const methodNotAllowed = (methods) => json(
    { error: `Method Not Allowed` },
    { status: 405, headers: { Allow: methods.join(", ") } }
);
