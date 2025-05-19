import {Logger} from "./logger";
import {FormContextRegistry} from "../utils/formContextRegistry";
/**
 * AJAXHandler class
 * ------------------
 *
 * Provides utility methods for performing asynchronous network operations within the dynamic form generation library.
 *
 * Main features:
 *
 * - Global headers management for all requests
 * - Global fetch timeout control (default: 5000ms)
 * - Retry mechanism with delay for fetch failures
 * - POST and GET requests with centralized error logging
 * - CSRF token injection for secured requests
 * - Fetching dynamic field options with fallback to static field options if remote fails
 * - Fetching autocomplete suggestions with fallback to static options
 * - Automatic debounce for fetch-heavy dynamic fields
 * - Uniform logging and error handling using the Logger system
 *
 */
 export class AJAXHandler {
    private static globalTimeout: number = 5000;
    private static requestTokens: Record<string, number> = {};

    private static globalHeaders: Record<string, string> = {
        "Content-Type": "application/json"
    };
    /**
     * Sends a POST request to the specified URL with JSON payload.
     * Applies global timeout protection.
     * @param url - The endpoint URL.
     * @param payload - The data to send in the body of the request.
     * @param formId - Optional form identifier used to retrieve and attach a correlation ID header.
     * @returns Parsed JSON response.
     * @throws Error if the request fails or returns a non-OK status.
     */
    static async post(url: string, payload: object, formId?:string): Promise<any> {
        try {
            const headers = {...this.globalHeaders};
            const csrf = this.getCSRFToken();
            // attaching CSRF token if available
            if (csrf) headers["X-CSRF-Token"] = csrf;
            const correlationId = formId
                ? FormContextRegistry.get(formId)?.correlationId : undefined;
            if (correlationId) {headers['X-Correlation-ID'] = correlationId;}
            // sending POST request with timeout handling
            const res = await this.fetchWithTimeout(url, {
                method: "POST", headers, body: JSON.stringify(payload)
            });
            // logging and throwing error if response is not ok
            if (!res.ok) {
                Logger.logError(`POST to ${url} failed with status ${res.status}`, "AJAXHandler",undefined,formId);
                throw new Error(`HTTP ${res.status}`);
            }
            try {
                return await res.json();
            } catch (jsonErr) {
                Logger.logError("Failed to parse POST response JSON", "AJAXHandler", jsonErr,formId);
                throw jsonErr;
            }
        } catch (err) {
            Logger.logError("AJAX POST Error", "AJAXHandler", err, formId);
            throw err;
        }
    }

    /**
     * Sends a POST request for asynchronous field validation.
     * @param endpoint - Validation API endpoint.
     * @param fieldId - ID of the field being validated.
     * @param value - Current field value.
     * @param formId - Optional form identifier.
     * @returns Server validation result.
     */
    static async sendValidationRequest(endpoint: string, fieldId: string, value: any, formId?:string): Promise<any> {
        Logger.logInfo("Sending asynchronous validation request","AJAXHandler",formId);
        return this.post(endpoint, {fieldId, value, formId});
    }
    /**
     * Retrieves CSRF token from meta tags or cookies if available.
     * @returns CSRF token string or null if not found.
     */
    static getCSRFToken(): string | null {
        const tokenMeta = document.querySelector('meta[name="csrf-token"]');
        if (tokenMeta) return tokenMeta.getAttribute("content");
        const csrfCookie = document.cookie.split("; ").find(row => row.startsWith("XSRF-TOKEN="));
        return csrfCookie ? csrfCookie.split("=")[1] : null;
    }
    /**
     * Tries to fetch a URL with retries on failure.
     * Each retry waits for a specified delay.
     * @param url - The URL to fetch.
     * @param options - Fetch options.
     * @param retries - Number of retry attempts (default 2).
     * @param delay - Delay between retries in milliseconds (default 300ms).
     * @param formId - Form ID
     * @returns Successful fetch Response or throws error after retries exhausted.
     */
    static async retryableFetch(
        url: string,
        options: RequestInit,
        retries = 2,
        delay = 300, formId?:string
    ): Promise<Response> {
        let lastError;
        for (let i = 0; i <= retries; i++) {
            try {
                return await this.fetchWithTimeout(url, options);
            } catch (err) {
                lastError = err;
                // wait before retrying
                await new Promise((res) => setTimeout(res, delay));
            }
        }
        Logger.logError(`Retryable fetch failed after ${retries + 1} attempts: ${url}`, "AJAXHandler", lastError, formId);
        throw lastError;
    }

    static debounceMap: Record<string, NodeJS.Timeout> = {};
    /**
     * Fetches and dynamically updates options for a select or radio field based on user input or parent field value.
     * Displays a loading indicator during the fetch, shows an error message if fetch fails,
     * and safely clears outdated saved values if loading fails.
     * Prevents race conditions using per-field request tokens.
     *
     * @param endpointTemplate - URL template containing a '{{value}}' placeholder (and optionally '{{parentValue}}').
     * @param value - The current value to insert into the endpoint URL.
     * @param targetFieldId - The ID of the field to populate with new options.
     * @param formEl - The parent form element containing the field.
     * @param savedValue - (Optional) Previously saved field value to restore if still valid after fetch.
     */
    static async fetchOptionsWithValue(
        endpointTemplate: string,
        value: any,
        targetFieldId: string,
        formEl: HTMLElement,
        savedValue?: string
    ): Promise<void> {
        const selectEl = formEl.querySelector(`select#${targetFieldId}`) as HTMLSelectElement;
        const radioWrapper = formEl.querySelector(`div#${targetFieldId}`);
        // show "Loading options..." in select field while fetching
        if(selectEl){
            const loadingOption = document.createElement("option");
            loadingOption.value = "";
            loadingOption.disabled = true;
            loadingOption.selected = true;
            loadingOption.textContent = "Loading options...";
            selectEl.appendChild(loadingOption);
        }else if (radioWrapper){
            const loadingText = document.createElement("div");
            loadingText.className = "radio-loading-message";
            loadingText.innerText = "Loading options...";
            radioWrapper.appendChild(loadingText);
        }
        // inserting actual value into the endpoint template
        const endpoint = endpointTemplate.replace("{{value}}", encodeURIComponent(value));
        if (!endpoint) {Logger.logWarning(`fetchOptionsWithValue called with invalid endpoint for ${targetFieldId}`, "AJAXHandler", formEl.id);
            return;
        }
        // debounce: cancel any existing delayed call
        if (this.debounceMap[targetFieldId]) {
            clearTimeout(this.debounceMap[targetFieldId]);
        }
        // generating and storing a new request token
        const token = Date.now();
        AJAXHandler.requestTokens[targetFieldId] = token;
        this.debounceMap[targetFieldId] = setTimeout(async () => {
            let options: string[] = [];

            try {
                const res = await this.retryableFetch(endpoint, { method: "GET" }, 2, 300, formEl.id);

                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}`);
                }
                if (AJAXHandler.requestTokens[targetFieldId] !== token) {
                    Logger.logInfo(`Stale fetchOptionsWithValue() response ignored for ${targetFieldId}`, "AJAXHandler",formEl.id);
                    return;
                }
                const data = await res.json();
                if (!Array.isArray(data)) {
                    throw new Error("Unexpected payload");
                }
                options = data as string[];
                Logger.logInfo(`Successfully fetched options for ${targetFieldId}`, "AJAXHandler", formEl.id);
            } catch (err) {
                Logger.logWarning(
                    `Could not load API options for ${targetFieldId}: ${String(err)} — falling back.`,
                    "AJAXHandler", formEl.id
                );
                // fallback to static schema-defined options if fetch fails
                const fieldMap = (formEl as any).__fieldMap;
                const fieldDef = fieldMap?.[targetFieldId];
                if (Array.isArray(fieldDef?.options) && fieldDef.options.length > 0) {
                    options = fieldDef.options as string[];
                } else {
                    Logger.logError(
                        `No static options defined for ${targetFieldId}`, "AJAXHandler",undefined,formEl.id
                    );
                    options = [];
                }
            }

            const fieldMap = (formEl as any).__fieldMap;
            const formData = (formEl as any).__formDataRef;

            if (selectEl) {
                selectEl.innerHTML = "";


                if (options.length === 0) {
                    const errorOption = document.createElement("option");
                    errorOption.value = "";
                    errorOption.disabled = true;
                    errorOption.selected = true;
                    errorOption.textContent = "Could not load options";
                    selectEl.appendChild(errorOption);
                    if (fieldMap?.[targetFieldId] && formData) {
                        formData[targetFieldId] = "";
                        fieldMap[targetFieldId].value = "";
                    }
                    return;
                }
                options.forEach(opt => {
                    const option = document.createElement("option");
                    option.value = opt;
                    option.text = opt;
                    selectEl.appendChild(option);
                });

                if (savedValue && options.includes(savedValue)) {
                    selectEl.value = savedValue;
                } else {
                    if (selectEl.options.length > 0) {
                        selectEl.value = selectEl.options[0].value;
                        const updateFn = (formEl as any).__fieldUpdateMap?.[targetFieldId];
                        if (updateFn) updateFn();
                    }
                }
            }
            else if (radioWrapper) {
                radioWrapper.innerHTML = "";

                if (options.length === 0) {
                    const errorMessage = document.createElement("div");
                    errorMessage.className = "radio-error-message";
                    errorMessage.innerText = "Could not load options.";
                    radioWrapper.appendChild(errorMessage);
                    if (fieldMap?.[targetFieldId] && formData) {
                        formData[targetFieldId] = "";
                        fieldMap[targetFieldId].value = "";
                    }
                    return;
                }
                options.forEach(opt => {
                    const radioId = `${targetFieldId}-${opt}`;
                    const radio = document.createElement("input");
                    radio.type = "radio";
                    radio.name = targetFieldId;
                    radio.value = opt;

                    if (savedValue === opt) {radio.checked = true;}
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
                // try restoring previously saved value, otherwise use first available
                if (savedValue && options.includes(savedValue)) {
                    selectedValue = savedValue;
                } else if (radios.length > 0) {
                    selectedValue = radios[0].value;
                }
                radios.forEach(r => r.checked = r.value === selectedValue);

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
        }, 300);
    }
    /**
     * Fetches autocomplete suggestions from an endpoint and displays them as a custom dropdown.
     *
     * - Dynamically inserts `{{value}}` and `{{parentValue}}` into the endpoint URL.
     * - Shows a loading message while fetching data.
     * - Falls back to static `options` if AJAX fails.
     * - Displays a dropdown under the input with clickable options.
     * - Enables ArrowUp/ArrowDown/Enter navigation within the suggestions.
     * - Uses an internal request token per field to avoid showing stale suggestions.
     * - Prevents global navigation while dropdown is active.
     *
     * @param endpointTemplate - API endpoint template with placeholders (e.g. "/api?q={{value}}").
     * @param input - The current input string typed by the user.
     * @param fieldId - Field identifier.
     * @param formEl - Root form element containing the field.
     * @param parentValue - Optional value of the parent field if using `dependsOn`.
     */
    static async fetchSuggestions(endpointTemplate: string, input: string, fieldId: string, formEl: HTMLElement,parentValue?:string): Promise<void> {
        const inputEl = formEl.querySelector(`#${fieldId}`) as HTMLInputElement;
        if (inputEl) {
            let dropdown = formEl.querySelector(`.custom-dropdown[data-for="${fieldId}"]`) as HTMLDivElement;
            if (!dropdown) {
                dropdown = document.createElement("div");
                dropdown.className = "custom-dropdown";
                dropdown.dataset.for = fieldId;
                formEl.appendChild(dropdown);
                setupDropdownAutoClose(dropdown, inputEl);
            }
            dropdown.innerHTML = "";
            const loadingItem = document.createElement("div");
            loadingItem.className = "dropdown-option loading";
            loadingItem.textContent = "Loading suggestions...";
            dropdown.appendChild(loadingItem);
        }

        let endpoint = endpointTemplate;
        if (endpoint.includes("{{parentValue}}")) {
            endpoint = endpoint.replace("{{parentValue}}", encodeURIComponent(parentValue || ""));
        }
        endpoint = endpoint.replace("{{value}}", encodeURIComponent(input));
        if (!endpoint) {Logger.logWarning(`fetchSuggestions called with invalid endpoint for ${fieldId}`, "AJAXHandler", formEl.id);
            return;
        }
        // cancelling any existing debounce before scheduling a new fetch
        if (this.debounceMap[fieldId]) clearTimeout(this.debounceMap[fieldId]);
        let activeIndex = -1;
        const token = Date.now();
        AJAXHandler.requestTokens[fieldId] = token;

        this.debounceMap[fieldId] = setTimeout(async () => {
            if (!document.body.contains(formEl)) return;
            let suggestions: string[] = [];
            try {
                const res = await this.retryableFetch(endpoint, { method: "GET" }, 2, 300, formEl.id);

                const currentToken = AJAXHandler.requestTokens[fieldId];
                if (currentToken !== token){
                    Logger.logInfo(`Stale fetchSuggestions() response ignored for ${fieldId}`, "AJAXHandler",formEl.id);
                    return;
                }
                if (!res.ok) {throw new Error(`HTTP ${res.status}`);}
                const data = await res.json();
                if (!Array.isArray(data)) {throw new Error("Unexpected payload");}
                Logger.logInfo(`Successfully fetched suggestions for ${fieldId}`, "AJAXHandler", formEl.id);

                suggestions = data as string[];
            }
            catch (err) {
                Logger.logWarning(
                    `Could not load API suggestions for ${fieldId}: ${String(err)} — falling back.`, "AJAXHandler",formEl.id
                );

                const fieldMap = (formEl as any).__fieldMap;
                const fieldDef = fieldMap?.[fieldId];
                if (Array.isArray(fieldDef?.options) && fieldDef.options.length > 0) {
                    suggestions = fieldDef.options as string[];
                } else {
                    Logger.logError(`No static options defined for ${fieldId}`, "AJAXHandler",undefined,formEl.id);
                    suggestions = [];
                }
                if (!suggestions.length&&inputEl) {
                    inputEl.placeholder = "Could not load suggestions";
                    setTimeout(() => inputEl.placeholder = "", 6000);
                }

            }
            if (!inputEl) return;
            // not rendering suggestions if user already moved focus away
            if (document.activeElement !== inputEl) {return;}

            let dropdown = formEl.querySelector(`.custom-dropdown[data-for="${fieldId}"]`) as HTMLDivElement;
            if (!dropdown) {
                dropdown = document.createElement("div");
                dropdown.className = "custom-dropdown";
                dropdown.dataset.for = fieldId;
                formEl.appendChild(dropdown);
                setupDropdownAutoClose(dropdown, inputEl);
            }
            if (!dropdown.parentElement || dropdown.parentElement !== inputEl.parentElement) {
                inputEl.parentElement?.appendChild(dropdown);
            }

            dropdown.style.position = "absolute";
            dropdown.style.top = `${inputEl.offsetTop + inputEl.offsetHeight}px`;
            dropdown.style.left = `${inputEl.offsetLeft}px`;
            dropdown.style.width = `${inputEl.offsetWidth}px`;
            dropdown.style.display = "block";

            dropdown.innerHTML = "";
            const fieldMap = (formEl as any).__fieldMap;
            const formData = (formEl as any).__formDataRef;

            const sorted = [...suggestions].sort();
            if (sorted.length === 0) {
                const noMatch = document.createElement("div");
                noMatch.className = "dropdown-option no-match";
                noMatch.textContent = "No matches found";
                dropdown.appendChild(noMatch);
                if (fieldMap?.[fieldId] && formData) {
                    formData[fieldId] = "";
                    fieldMap[fieldId].value = "";
                }
                return;

            } else {
                sorted.forEach(option => {
                    const item = document.createElement("div");
                    item.className = "dropdown-option";
                    item.textContent = option;
                    item.dataset.value = option;

                    dropdown.appendChild(item);
                    item.onclick = () => {
                        inputEl.value = option;
                        const updateFn = (formEl as any).__fieldUpdateMap?.[fieldId];
                        if (typeof updateFn === "function") updateFn();
                        dropdown.style.display = "none";
                        inputEl.blur();

                    };
                });

                if (inputEl) {
                    inputEl.onkeydown = null;
                    inputEl.onkeydown = (e) => {
                        const dropdown = formEl.querySelector(`.custom-dropdown[data-for="${fieldId}"]`) as HTMLDivElement;
                        const optionsEls = dropdown?.querySelectorAll('.dropdown-option') as NodeListOf<HTMLElement>;
                        if (!optionsEls?.length) return;

                        if (e.key === 'ArrowDown') {
                            e.preventDefault();
                            activeIndex = (activeIndex + 1) % optionsEls.length;
                            AJAXHandler.highlightOption(activeIndex, optionsEls);
                        } else if (e.key === 'ArrowUp') {
                            e.preventDefault();
                            activeIndex = (activeIndex - 1 + optionsEls.length) % optionsEls.length;
                            AJAXHandler.highlightOption(activeIndex, optionsEls);
                        } else if (e.key === 'Enter' && activeIndex >= 0) {
                            e.preventDefault();
                            const selected = optionsEls[activeIndex];
                            if (selected) selected.dispatchEvent(new MouseEvent("click"));
                        }
                    };
                }
            }
        }, 300);

        function setupDropdownAutoClose(dropdownEl: HTMLElement, inputEl: HTMLInputElement) {
            // closes dropdown when clicking outside the input or dropdown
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
                    if (!dropdownEl.matches(":hover")) {dropdownEl.style.display = "none";}
                }, 150);
            });
        }
    }
    /**
     * Highlights the currently active option in the autocomplete dropdown.
     * @param index - The index of the option to highlight.
     * @param optionsEls - A NodeList of all option elements in the dropdown.
     */
    private static highlightOption(index: number, optionsEls: NodeListOf<HTMLElement>) {
        optionsEls.forEach((el, i) => {
            el.classList.toggle('active', i === index);
        });
    }
    /**
     * Internally used to apply a timeout to a fetch request.
     * @param url - The URL to fetch.
     * @param options - Fetch options.
     * @returns Promise that resolves with Response or rejects after timeout.
     */
    private static async fetchWithTimeout(url: string, options: RequestInit = {}): Promise<Response> {
        const timeoutPromise = new Promise<Response>((_, reject) => {
            setTimeout(() => reject(new Error(`Fetch timeout after ${AJAXHandler.globalTimeout}ms`)), AJAXHandler.globalTimeout);
        });
        return Promise.race([fetch(url, options), timeoutPromise]) as Promise<Response>;
    }
}