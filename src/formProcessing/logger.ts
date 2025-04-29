import type { LoggerConfig } from "../types";
//
// export class Logger {
//     private static _config: LoggerConfig = {};
//     // private deferredLogs: (() => void)[] = [];
//     // private isConfigured: boolean = false;
//
//     static configure(config: LoggerConfig) {
//         Logger._config = config;
//     }
//     static logInfo(message: string, context?: string): void {
//         if (!Logger._config.loggingEnabled) return;
//         const prefix = Logger._config.formId ? `[${Logger._config.formId}] ` : "";
//         const logMessage = `${prefix}[INFO] ${context ? `[${context}] ` : ""}${message}`;
//         console.info(logMessage);
//         Logger.storeLog(logMessage);
//     }
//
//     static logWarning(message: string, context?: string): void {
//         if (!Logger._config.loggingEnabled) return;
//         const prefix = Logger._config.formId ? `[${Logger._config.formId}] ` : "";
//         const logMessage = `${prefix}[WARNING] ${context ? `[${context}] ` : ""}${message}`;
//         console.warn(logMessage);
//         Logger.storeLog(logMessage);
//
//         if (Logger._config.forwardWarningsAsErrors) {
//             Logger.callDevCallback(new Error(logMessage));
//         }
//     }
//
//     static logError(message: string, context?: string, error?: any): void {
//         if (!Logger._config.loggingEnabled) return;
//         const prefix = Logger._config.formId ? `[${Logger._config.formId}] ` : "";
//         const logMessage = `${prefix}[ERROR] ${context ? `[${context}] ` : ""}${message}`;
//         console.error(logMessage);
//         if (error) console.error(error);
//         Logger.storeLog(logMessage);
//
//         const toSend = error instanceof Error ? error : new Error(logMessage);
//         Logger.callDevCallback(toSend);
//     }
//     private static callDevCallback(err: Error) {
//
//         const callback = Logger._config.developerErrorCallback;
//         if (callback && typeof callback === "function") {
//             callback(err);
//         }
//     }
//
//     // static deferLog(logFn: () => void) {
//     //     if (isConfigured) {
//     //         logFn();
//     //     } else {
//     //         deferredLogs.push(logFn);
//     //     }
//     // }
//
//     static sendToServer(level: string, message: string, context?: string) {
//         if (!Logger._config.loggingEnabled) return;
//         if (typeof window !== "undefined") {
//             fetch("/api/logs", {
//                 method: "POST",
//                 body: JSON.stringify({ formId: Logger._config.formId || "global", level, message, context }),
//                 headers: { "Content-Type": "application/json" }
//             }).catch((err) => console.error("Failed to send logs", err));
//         }
//     }
//
//     static storeLog(message: string) {
//         if (!Logger._config.loggingEnabled) return;
//
//         if (typeof window === "undefined") {
//
//             import("fs").then((fs) => {
//                 fs.appendFileSync("logs.txt", message + "\n");
//             }).catch(() => console.warn("FS module not available"));
//         } else {
//             const formId = Logger._config.formId || "global";
//             const key = `logs-${formId}`;
//             const logs = JSON.parse(localStorage.getItem(key) || "[]");
//             logs.push(message);
//             localStorage.setItem(key, JSON.stringify(logs));
//         }
//     }
// }

/**
 * Logger - Centralized logging utility for dynamic-form-library.
 *
 * Handles configurable logging of informational messages, warnings, and errors.
 * Logs are prefixed with the relevant `formId` when available, and can optionally
 * be stored in localStorage or sent to a server endpoint.
 *
 * Supports deferred logging until the logger is configured to ensure messages
 * logged before `Logger.configure()` are not lost.
 */
export class Logger {
    private static config: LoggerConfig = {};
    private static isConfigured = false;
    private static deferredLogs: (() => void)[] = [];

    static configure(config: LoggerConfig) {
        Logger.config = config;
        Logger.isConfigured = true;

        Logger.deferredLogs.forEach(fn => fn());
        Logger.deferredLogs = [];
    }

    private static defer(fn: () => void) {
        if (Logger.isConfigured) fn();
        else Logger.deferredLogs.push(fn);
    }

    /**
     * Logs a general info message with optional context and form ID.
     * @param message The log message.
     * @param context Optional context tag (e.g., function name).
     * @param formId Optional form ID (overrides config's ID for this message).
     */
    static logInfo(message: string, context?: string, formId?: string): void {
        Logger.defer(() => {
            if (!Logger.config.loggingEnabled) return;
            const prefix = formId ? `[${formId}] ` : "";
            const logMessage = `${prefix}[INFO] ${context ? `[${context}] ` : ""}${message}`;
            console.info(logMessage);
            Logger.storeLog(logMessage, formId);
        });
    }

    /**
     * Logs a warning and optionally forwards it as an error if `forwardWarningsAsErrors` is enabled.
     * @param message The warning message.
     * @param context Optional context tag.
     * @param formId Optional form ID.
     */
    static logWarning(message: string, context?: string, formId?: string): void {
        Logger.defer(() => {
            if (!Logger.config.loggingEnabled) return;
            const prefix = formId ? `[${formId}] ` : "";
            const logMessage = `${prefix}[WARNING] ${context ? `[${context}] ` : ""}${message}`;
            console.warn(logMessage);
            Logger.storeLog(logMessage, formId);

            if (Logger.config.forwardWarningsAsErrors) {
                Logger.callDevCallback(new Error(logMessage));
            }
        });
    }

    /**
     * Logs an error and invokes the developer callback if provided.
     * @param message Error message.
     * @param context Context string.
     * @param error Optional original error object.
     */
    static logError(message: string, context?: string, error?: any, formId?: string): void {
        Logger.defer(() => {
            if (!Logger.config.loggingEnabled) return;
            const prefix = formId ? `[${formId}] ` : "";
            const logMessage = `${prefix}[ERROR] ${context ? `[${context}] ` : ""}${message}`;
            console.error(logMessage);
            if (error) console.error(error);
            Logger.storeLog(logMessage, formId);

            const toSend = error instanceof Error ? error : new Error(logMessage);
            Logger.callDevCallback(toSend);
        });
    }

    private static callDevCallback(err: Error) {
        const callback = Logger.config.developerErrorCallback;
        if (callback && typeof callback === "function") {
            callback(err);
        }
    }

    static sendToServer(level: string, message: string, context?: string, formId?: string) {
        if (!Logger.config.loggingEnabled) return;
        if (typeof window !== "undefined") {
            fetch("/api/logs", {
                method: "POST",
                body: JSON.stringify({
                    formId: formId || "global",
                    level,
                    message,
                    context,
                }),
                headers: { "Content-Type": "application/json" }
            }).catch((err) => console.error("Failed to send logs", err));
        }
    }

    /**
     * Stores the log in localStorage (in-browser) or file (Node).
     * Useful for debugging form-specific issues after reload.
     */
    static storeLog(message: string, formId?: string) {
        if (!Logger.config.loggingEnabled) return;

        if (typeof window === "undefined") {
            import("fs").then((fs) => {
                fs.appendFileSync("logs.txt", message + "\n");
            }).catch(() => console.warn("FS module not available"));
        } else {
            const id = formId || "global";
            const key = `logs-${id}`;
            const logs = JSON.parse(localStorage.getItem(key) || "[]");
            logs.push(message);
            localStorage.setItem(key, JSON.stringify(logs));
        }
    }
}
