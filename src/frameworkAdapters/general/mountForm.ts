import { FormLibrary } from "../../formLibrary";
import { LibraryConfig } from "../../types";
/**
 * Mounts a generated form into a specific container element.
 * Designed to simplify integration with frameworks like Vue, Angular, or plain JavaScript applications.
 * Automatically parses JSON schema and initializes FormLibrary if needed.
 *
 * @param container - A container HTMLElement or its string ID where the form will be mounted.
 * @param schemaJson - Raw JSON schema (not parsed) describing fields, layout, and options.
 * @param formData - Optional initial form data to prefill fields.
 * @param initOptions - Optional configuration to initialize FormLibrary (e.g., logging, state management).
 * @returns The generated HTMLFormElement that was inserted into the container.
 *
 * @throws Error if the specified container element is not found in the DOM.
 */
export function mountForm(
    container: HTMLElement | string,
    schemaJson: any,
    formData: Record<string, any> = {},
    initOptions?: LibraryConfig
): HTMLFormElement {
    const containerEl = typeof container === "string"
        ? document.getElementById(container)
        : container;

    if (!containerEl) {
        throw new Error(`Container element '${container}' not found.`);
    }

    if (!FormLibrary.isInitialized && initOptions) {
        FormLibrary.init(initOptions);
    }

    const parsedSchema = FormLibrary.parseSchema(schemaJson);

    const formEl = FormLibrary.generateForm(parsedSchema, formData) as HTMLFormElement;

    // Auto-submit if formOptions.submitUrl exists
    const submitUrl = parsedSchema.formOptions?.submitUrl;
    if (submitUrl) {
        formEl.addEventListener("formSubmitted", async (e: Event) => {
            e.preventDefault();
            const isValid = !formEl.querySelector(".invalid");
            if (!isValid) return;

            try {
                await FormLibrary.submitForm(formEl, submitUrl);
            } catch (err) {
                console.warn("Form submission failed:", err);
            }
        });
    }

    containerEl.innerHTML = "";
    containerEl.appendChild(formEl);

    return formEl;
}
