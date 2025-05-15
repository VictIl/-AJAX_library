import {Logger} from "./logger";

/**
 * ErrorHandler
 *
 * Provides user feedback (field errors, form errors) and developer error callbacks.
 * Designed to display validation errors, critical form errors, and handle exceptions consistently.
 */
export class ErrorHandler {
    private formEl: HTMLElement;
    private config: {
        enableLogging?: boolean;
        developerErrorCallback?: (error: Error) => void;
    };
    /**
     * Creates a new ErrorHandler instance.
     *
     * @param formEl - Reference to the root form element.
     * @param config - Optional configuration for logging and developer error handling.
     */
    constructor(formEl: HTMLElement, config = {}) {
        this.formEl = formEl;
        this.config = config;
    }
    /**
     * Displays a field-level validation error message.
     *
     * @param fieldId - ID of the field associated with the error.
     * @param message - Error message to display.
     */
     showFieldError(fieldId: string, message: string) {
        const container = document.getElementById(`error-${fieldId}`);
        if (container) {
            container.innerText = message;
            container.style.display = "block";
        }
    }
    /**
     * Clears a previously displayed field-level validation error.
     *
     * @param fieldId - ID of the field whose error message should be cleared.
     */
     clearFieldError(fieldId: string) {
        const container = document.getElementById(`error-${fieldId}`);
        if (container) {
            container.innerText = "";
            container.style.display = "none";
        }
    }
    /**
     * Displays a global form-level error banner at the top of the form.
     *
     * Accepts either a plain message string or an Error object.
     * If logging is enabled, the error message will also be sent to Logger.
     *
     * @param errorOrMessage - The error message or Error instance to display and log.
     */
    showFormError(errorOrMessage: string | Error) {
        const message =
            errorOrMessage instanceof Error ? errorOrMessage.message : errorOrMessage;

        let banner = this.formEl.querySelector(".form-banner");
        if (this.config.enableLogging)Logger.logError(`Form error shown: ${message}`, "ErrorHandler");

        if (!banner){
            banner = document.createElement("div");banner.classList.add("form-banner");
            const progressBar = this.formEl.querySelector(".progress-bar-container");
            if (progressBar) {progressBar.insertAdjacentElement("afterend", banner);
            } else{ this.formEl.insertBefore(banner, this.formEl.firstChild);}
        }
        banner.classList.remove("success", "failure");
        banner.classList.add("visible", "failure");
        banner.textContent = message;
        setTimeout(() => {banner.classList.remove("visible", "failure");
        }, 5000);
    }

    /**
     * Clears the global form-level error banner if present.
     */
    clearFormError() {
        const banner = this.formEl.querySelector(".form-banner");
        if (banner) {
            banner.textContent = "";
            banner.classList.remove("visible");
        }
    }
    /**
     * Logs developer-side errors if logging is enabled.
     * Also triggers a developer-provided error callback if configured.
     *
     * @param error - The error to log and propagate.
     */
    reportDevError(error: unknown) {
        if (this.config.enableLogging) {
            Logger.logError(error instanceof Error ? error.message : String(error), "ErrorHandler", error, this.formEl.id);
        }
        if (this.config.developerErrorCallback && error instanceof Error) {
            this.config.developerErrorCallback(error);
        }
    }

}