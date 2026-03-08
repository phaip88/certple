import { verifySession } from "../../_shared/auth.js";
import { json } from "../../_shared/http.js";

export const onRequestGet = async (context) => {
    const session = await verifySession(context.request, context.env);
    if (!session.ok) {
        return json({ authenticated: false });
    }
    return json({ authenticated: true, username: session.username });
};
