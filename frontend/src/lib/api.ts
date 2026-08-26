export function getToken(): string | null {
    return typeof window !== 'undefined' ? localStorage.getItem('api_token') : null;
}

export function setToken(token: string | null) {
    if (typeof window !== 'undefined') {
        if (token) localStorage.setItem('api_token', token);
        else localStorage.removeItem('api_token');
    }
}

async function request(method: string, path: string, body?: any) {
    // Prefer explicit API base from env for dev/prod, fallback to same-origin relative path.
    const apiBase = (import.meta.env.VITE_API_BASE as string) || '';
    const relativePath = path.startsWith('/api') ? path : `/api${path.startsWith('/') ? path : '/' + path}`;
    const url = apiBase ? `${apiBase.replace(/\/$/, '')}${relativePath}` : relativePath;
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    };
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
    });

    const text = await res.text();
    let data: any = null;
    try {
        data = text ? JSON.parse(text) : null;
    } catch (e) {
        data = text;
    }

    if (!res.ok) {
        const err = new Error(data?.message || res.statusText || 'Request failed');
        throw Object.assign(err, { status: res.status, data });
    }

    return data;
}

export const api = {
    get: (path: string) => request('GET', path),
    post: (path: string, body?: any) => request('POST', path, body),
    put: (path: string, body?: any) => request('PUT', path, body),
    del: (path: string) => request('DELETE', path),
    setToken,
    getToken,
};

export async function login(email: string, password: string) {
    const data = await api.post('/v1/login', { email, password });
    if (data?.token) setToken(data.token);
    return data;
}

export async function register(name: string, email: string, password: string, password_confirmation: string) {
    const data = await api.post('/v1/register', { name, email, password, password_confirmation });
    if (data?.token) setToken(data.token);
    return data;
}

export async function logout() {
    try {
        await api.post('/v1/logout');
    } finally {
        setToken(null);
    }
}

export async function fetchCurrentUser() {
    try {
        return await api.get('/v1/user');
    } catch (e) {
        return null;
    }
}
