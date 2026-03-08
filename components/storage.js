export const STORAGE_KEYS = [
    "x-q-domain",
    "x-q-email",
    "q-acmeAccountKey",
    "q-manageDataPairs",
    "q-domainArray"
];

const API_PATH = "/api/storage";

const hasWindow = () => typeof window !== "undefined";

const encodeKey = (key) => encodeURIComponent(key);

const readLocal = (key) => {
    if (!hasWindow()) {
        return null;
    }
    return localStorage.getItem(key);
};

const writeLocal = (key, value) => {
    if (!hasWindow()) {
        return;
    }
    if (value === null || value === undefined) {
        localStorage.removeItem(key);
        return;
    }
    localStorage.setItem(key, String(value));
};

const removeLocal = (key) => {
    if (!hasWindow()) {
        return;
    }
    localStorage.removeItem(key);
};

const requestJSON = async (url, options) => {
    const response = await fetch(url, options);
    if (!response.ok) {
        throw new Error(`Storage request failed: ${response.status}`);
    }
    return response.json();
};

export const getStoredValue = async (key) => {
    const localValue = readLocal(key);
    try {
        const data = await requestJSON(`${API_PATH}?key=${encodeKey(key)}`, {
            method: "GET",
            cache: "no-store",
            credentials: "same-origin"
        });
        if (data?.value === undefined || data?.value === null) {
            return localValue;
        }
        const remoteValue = String(data.value);
        if (remoteValue !== localValue) {
            writeLocal(key, remoteValue);
        }
        return remoteValue;
    } catch {
        return localValue;
    }
};

export const setStoredValue = async (key, value) => {
    const out = value === undefined || value === null ? null : String(value);
    writeLocal(key, out);
    try {
        const data = await requestJSON(API_PATH, {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ key, value: out })
        });
    } catch {
        return;
    }
};

export const removeStoredValue = async (key) => {
    removeLocal(key);
    try {
        await requestJSON(API_PATH, {
            method: "DELETE",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ key })
        });
    } catch {
        return;
    }
};

export const getStorageBackend = async () => {
    try {
        const data = await requestJSON(`${API_PATH}?key=${encodeKey("x-q-domain")}`, {
            method: "GET",
            cache: "no-store",
            credentials: "same-origin"
        });
        return data?.backend || "unknown";
    } catch {
        return "unreachable";
    }
};

export const getStoredEntries = async (keys = STORAGE_KEYS) => {
    const values = await Promise.all(keys.map((key) => getStoredValue(key)));
    return keys.reduce((out, key, index) => {
        if (values[index] !== null && values[index] !== undefined) {
            out[key] = values[index];
        }
        return out;
    }, {});
};

export const setStoredEntries = async (dataMap) => {
    const pairs = Object.entries(dataMap || {});
    await Promise.all(pairs.map(([key, value]) => setStoredValue(key, value)));
};

export const clearStoredValues = async (keys = STORAGE_KEYS) => {
    await Promise.all(keys.map((key) => removeStoredValue(key)));
};
