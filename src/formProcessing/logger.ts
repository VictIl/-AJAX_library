import type { LoggerConfig } from "../types";
import { FormContextRegistry } from "../utils/formContextRegistry";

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
        // replaying any logs that happened before configuration
        Logger.deferredLogs.forEach(fn => fn());
        Logger.deferredLogs = [];
    }

    private static defer(fn: () => void) {
        // queueing logs until logger is ready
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
            const correlation = formId ? FormContextRegistry.get(formId)?.correlationId : undefined;
            const prefix = formId ? `[${formId}] ` : "";
            const corrPart = correlation ? `(CID: ${correlation}) ` : "";
            const logMessage = `${prefix}[INFO] ${context ? `[${context}] ` : ""}${corrPart}${message}`;
            console.info(logMessage);
            // saving info log for debugging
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
            const correlation = formId ? FormContextRegistry.get(formId)?.correlationId : undefined;
            const corrPart = correlation ? `(CID: ${correlation}) ` : "";
            const logMessage = `${prefix}[WARNING] ${context ? `[${context}] ` : ""}${corrPart}${message}`;
            console.warn(logMessage);
            Logger.storeLog(logMessage, formId);
            // promoting warning to error if configured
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
     * @param formId Optional form ID.
     */
    static logError(message: string, context?: string, error?: any, formId?: string): void {
        Logger.defer(() => {
            if (!Logger.config.loggingEnabled) return;
            const prefix = formId ? `[${formId}] ` : "";
            const correlation = formId ? FormContextRegistry.get(formId)?.correlationId : undefined;
            const corrPart = correlation ? `(CID: ${correlation}) ` : "";

            const logMessage = `${prefix}[ERROR] ${context ? `[${context}] ` : ""}${corrPart}${message}`;
            console.error(logMessage);
            if (error) console.error(error);
            Logger.storeLog(logMessage, formId);
            // ensuring error callback always receives an Error instance
            const toSend = error instanceof Error ? error : new Error(logMessage);
            Logger.callDevCallback(toSend);
        });
    }

    /**
     * Safely invokes the developer-provided error callback, if configured.
     *
     * @param err - The `Error` instance to pass to the callback.
     */
    private static callDevCallback(err: Error) {
        const callback = Logger.config.developerErrorCallback;
        if (callback && typeof callback === "function") {
            callback(err);
        }
    }

    /**
     * Stores a log message in localStorage (browser) or a file (Node.js).
     *
     * Useful for debugging form-specific issues after reload or persistence.
     *
     * @param message - The log message to store.
     * @param formId - Optional form ID used as a storage key suffix (defaults to "global").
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
