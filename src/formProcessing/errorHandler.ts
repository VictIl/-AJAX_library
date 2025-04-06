//error handler

import { Logger } from "./logger";

export class ErrorHandler {
    private formEl: HTMLElement;
    private config: {
        enableLogging?: boolean;
        developerErrorCallback?: (error: Error) => void;
    };

    constructor(formEl: HTMLElement, config = {}) {
        this.formEl = formEl;
        this.config = config;
    }

     showFieldError(fieldId: string, message: string) {
        const container = document.getElementById(`error-${fieldId}`);
        if (container) {
            container.innerText = message;
            container.style.display = "block";
        }
    }
     handleError(error: Error, context: string, throwError: boolean = false): void {
        Logger.logError(error.message, context, error);
        if (throwError) {
            throw error;
        }
        if (context === "parseSchema") {
            Logger.logWarning("Returning empty schema due to error", "parseSchema");
        }
    }
     clearFieldError(fieldId: string) {
        const container = document.getElementById(`error-${fieldId}`);
        if (container) {
            container.innerText = "";
            container.style.display = "none";
        }
    }

    showFormError(message: string) {
        let banner = this.formEl.querySelector(".form-error-banner");

        if (!banner) {
            banner = document.createElement("div");
            banner.classList.add("form-error-banner");
            this.formEl.insertBefore(banner, this.formEl.firstChild); // 🔁 safer than prepend
        }

        banner.textContent = message;
        banner.classList.add("visible");
    }

    clearFormError() {
        const banner = this.formEl.querySelector(".form-error-banner");
        if (banner) {
            banner.textContent = "";
            banner.classList.remove("visible");
        }
    }


    logDevError(error: unknown) {
        if (this.config.enableLogging) {
            console.error("Dev Error:", error);
        }
        if (this.config.developerErrorCallback && error instanceof Error) {
            this.config.developerErrorCallback(error);
        }
    }

}