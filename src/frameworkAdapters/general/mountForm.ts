import { FormLibrary } from "../../formLibrary";
import { LibraryConfig } from "../../types";
import {ErrorHandler} from "../../formProcessing/errorHandler";
import {Logger} from "../../formProcessing/logger";
/**
 * mountForm
 * Renders a form inside a container based on a JSON schema.
 *
 * - Parses schema and injects a form into the DOM.
 * - Auto-initializes FormLibrary if not already configured.
 * - Automatically submits to `formOptions.submitUrl` if defined.
 * - Displays field and form-level errors by default.
 * - Simplifies integration for vanilla JS, Vue, or Angular apps.
 *
 * @param container - Target container element or ID where the form is rendered.
 * @param schemaJson - Raw (unparsed) JSON schema with layout, fields, and options.
 * @param formData - Optional object to prefill form values.
 * @param initOptions - Optional FormLibrary config (logging, error handling, state).
 * @returns The rendered HTMLFormElement.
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

    //auto-submit if formOptions.submitUrl exists
    const submitUrl = parsedSchema.formOptions?.submitUrl;
    if (submitUrl) {
        formEl.addEventListener("formSubmitted", async (e: Event) => {
            e.preventDefault();
            const isValid = !formEl.querySelector(".invalid");
            if (!isValid) return;

            try {
                await FormLibrary.submitForm(
                    formEl,
                    submitUrl,
                    undefined,
                    (err) => {
                        const errorHandler = new ErrorHandler(formEl);
                        errorHandler.showFormError("Submission failed. Please try again.");
                        Logger.logError("Submission error: " + (err instanceof Error ? err.message : String(err)));
                    }
                );

            } catch (err) {
                console.warn("Form submission failed:", err);
            }
        });
    }

    containerEl.innerHTML = "";
    containerEl.appendChild(formEl);

    return formEl;
}
