export class AJAXHandler {
    private static globalHeaders: Record<string, string> = {
        "Content-Type": "application/json"
    };

    static setGlobalHeaders(headers: Record<string, string>) {
        this.globalHeaders = {...this.globalHeaders, ...headers};
    }

    static async post(url: string, payload: object): Promise<any> {
        try {
            const headers = {...this.globalHeaders};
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
        return this.post(endpoint, {fieldId, value});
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

    static debounceMap: Record<string, NodeJS.Timeout> = {};

    static async fetchOptionsWithValue(
        endpointTemplate: string,
        value: any,
        targetFieldId: string,
        formEl: HTMLElement,
        savedValue?: string
    ): Promise<void> {

        const endpoint = endpointTemplate.replace("{{value}}", encodeURIComponent(value));
        if (!endpoint) return;

        if (this.debounceMap[targetFieldId]) {
            clearTimeout(this.debounceMap[targetFieldId]);
        }

        this.debounceMap[targetFieldId] = setTimeout(async () => {
            try {
                const response = await this.retryableFetch(endpoint, {method: "GET"});
                const data = await response.json();
                if (!Array.isArray(data)) return;

                const selectEl = formEl.querySelector(`select#${targetFieldId}`) as HTMLSelectElement;
                const radioWrapper = formEl.querySelector(`div#${targetFieldId}`);

                if (selectEl) {
                    selectEl.innerHTML = "";
                    data.forEach(opt => {
                        const option = document.createElement("option");
                        option.value = opt;
                        option.text = opt;
                        selectEl.appendChild(option);
                    });

                    if (savedValue && data.includes(savedValue)) {
                        selectEl.value = savedValue;
                    } else {
                        if (selectEl.options.length > 0) {
                            selectEl.value = selectEl.options[0].value;
                            const updateFn = (formEl as any).__fieldUpdateMap?.[targetFieldId];
                            if (updateFn) updateFn(); //is needed?
                        }
                    }
                } else if (radioWrapper) {

                    radioWrapper.innerHTML = "";
                    data.forEach(opt => {
                        const radioId = `${targetFieldId}-${opt}`;
                        const radio = document.createElement("input");
                        radio.type = "radio";
                        radio.name = targetFieldId;
                        radio.value = opt;

                        if (savedValue === opt) {
                            radio.checked = true;
                        }
                        radio.id = radioId;

                        const label = document.createElement("label");
                        label.setAttribute("for", radioId);
                        label.classList.add("radio-option");
                        label.appendChild(radio);
                        label.appendChild(document.createTextNode(opt));

                        radioWrapper.appendChild(label);

                    });

                    const radios = radioWrapper.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${targetFieldId}"]`);
                    const updateFn = (formEl as any).__fieldUpdateMap?.[targetFieldId];

                    let selectedValue: string | undefined = undefined;

                    if (savedValue && data.includes(savedValue)) {
                        selectedValue = savedValue;
                    } else if (radios.length > 0) {
                        selectedValue = radios[0].value;
                    }
                    radios.forEach(r => r.checked = r.value === selectedValue);

                    const fieldMap = (formEl as any).__fieldMap;
                    const formData = (formEl as any).__formDataRef;
                    if (selectedValue && fieldMap?.[targetFieldId] && formData) {
                        formData[targetFieldId] = selectedValue;
                        fieldMap[targetFieldId].value = selectedValue;
                    } else {
                        console.warn(`[AJAX radio] Could not set value for ${targetFieldId} — fieldMap or formData missing`);
                    }

                    if (selectedValue && updateFn) {
                        const fakeEvent = new Event("change", {bubbles: true});
                        const checkedRadio = Array.from(radios).find(r => r.checked);
                        if (checkedRadio) {
                            checkedRadio.dispatchEvent(fakeEvent);
                        }
                    }
                    radios.forEach(radio => {
                        if (updateFn) radio.addEventListener("change", updateFn);
                    });
                }

            } catch (err) {
                //use logger!
                console.warn(`Failed to fetch options for ${targetFieldId}:`, err);
            }
        }, 300);
    }

    static async fetchSuggestions(endpointTemplate: string, input: string, fieldId: string, formEl: HTMLElement): Promise<void> {
        const endpoint = endpointTemplate.replace("{{value}}", encodeURIComponent(input));
        if (!endpoint) return;

        if (this.debounceMap[fieldId]) clearTimeout(this.debounceMap[fieldId]);

        this.debounceMap[fieldId] = setTimeout(async () => {
            try {
                const res = await this.retryableFetch(endpoint, { method: "GET" });
                const suggestions: string[] = await res.json();

                const inputEl = formEl.querySelector(`#${fieldId}`) as HTMLInputElement;
                if (!inputEl) return;

                let dropdown = formEl.querySelector(`.custom-dropdown[data-for="${fieldId}"]`) as HTMLDivElement;
                if (!dropdown) {
                    dropdown = document.createElement("div");
                    dropdown.className = "custom-dropdown";
                    dropdown.dataset.for = fieldId;
                    formEl.appendChild(dropdown);

                    setupDropdownAutoClose(dropdown, inputEl);
                }

                dropdown.style.position = "absolute";
                dropdown.style.top = `${inputEl.offsetTop + inputEl.offsetHeight}px`;
                dropdown.style.left = `${inputEl.offsetLeft}px`;
                dropdown.style.width = `${inputEl.offsetWidth}px`;
                dropdown.style.display = "block";

                dropdown.innerHTML = "";

                const sorted = [...suggestions].sort();
                if (sorted.length === 0) {
                    const noMatch = document.createElement("div");
                    noMatch.className = "dropdown-option no-match";
                    noMatch.textContent = "No matches found";
                    dropdown.appendChild(noMatch);
                } else {
                    sorted.forEach(option => {
                        const item = document.createElement("div");
                        item.className = "dropdown-option";
                        item.textContent = option;
                        item.dataset.value = option;

                        item.onclick = () => {
                            inputEl.value = option;
                            inputEl.dispatchEvent(new Event("input", { bubbles: true }));
                            dropdown.style.display = "none";
                        };

                        dropdown.appendChild(item);
                    });
                }
            } catch (err) {
                console.warn(`Failed to fetch autocomplete suggestions for ${fieldId}:`, err);
            }
        }, 300);

        function setupDropdownAutoClose(dropdownEl: HTMLElement, inputEl: HTMLInputElement) {
            const onClickOutside = (event: MouseEvent) => {
                if (!dropdownEl.contains(event.target as Node) && event.target !== inputEl) {
                    dropdownEl.style.display = "none";
                    document.removeEventListener("mousedown", onClickOutside);
                }
            };

            inputEl.addEventListener("focus", () => {
                dropdownEl.style.display = "block";
                setTimeout(() => document.addEventListener("mousedown", onClickOutside), 0);
            });

            inputEl.addEventListener("blur", () => {
                setTimeout(() => {
                    if (!dropdownEl.matches(":hover")) {
                        dropdownEl.style.display = "none";
                    }
                }, 150);
            });
        }
    }

}