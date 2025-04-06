export class AJAXHandler {
    private static globalHeaders: Record<string, string> = {
        "Content-Type": "application/json"
    };

    static setGlobalHeaders(headers: Record<string, string>) {
        this.globalHeaders = { ...this.globalHeaders, ...headers };
    }

    static async post(url: string, payload: object): Promise<any> {
        try {
            const headers = { ...this.globalHeaders };
            const csrf = this.getCSRFToken();
            if (csrf) headers["X-CSRF-Token"] = csrf;

            const res = await fetch(url, {
                method: "POST",
                headers,
                body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error(`Status ${res.status}`);
            return await res.json();
        } catch (err) {
                const message = err instanceof Error ? err.message : String(err);
                console.error("AJAX POST Error:", err);

                throw err;  //to show form level error
            //return { success: false, error: message };
        }
    }

    static async fetchData(url: string): Promise<any> {
        try {
            const res = await fetch(url, {
                method: "GET",
                headers: this.globalHeaders
            });
            return await res.json();
        } catch (e) {
            console.error("AJAX GET Error:", e);
            return null;
        }
    }

    static async sendValidationRequest(endpoint: string, fieldId: string, value: any): Promise<any> {
        return this.post(endpoint, { fieldId, value });
    }

    static getCSRFToken(): string | null {
        const tokenMeta = document.querySelector('meta[name="csrf-token"]');
        if (tokenMeta) return tokenMeta.getAttribute("content");

        const csrfCookie = document.cookie.split("; ").find(row => row.startsWith("XSRF-TOKEN="));
        return csrfCookie ? csrfCookie.split("=")[1] : null;
    }
    static async retryableFetch(
        url: string,
        options: RequestInit,
        retries = 2,
        delay = 300
    ): Promise<Response> {
        let lastError;
        for (let i = 0; i <= retries; i++) {
            try {
                return await fetch(url, options);
            } catch (err) {
                lastError = err;
                await new Promise((res) => setTimeout(res, delay));
            }
        }
        throw lastError;
    }

}
