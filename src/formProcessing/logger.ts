import { FormLibrary } from "../formLibrary";
export class Logger {

    static logInfo(message: string, context?: string): void {
        if (!FormLibrary.config.loggingEnabled) return;
        const logMessage = `[INFO] ${context ? `[${context}] ` : ""}${message}`;
        console.info(logMessage);
        Logger.storeLog(logMessage);
    }

    static logWarning(message: string, context?: string): void {
        if (!FormLibrary.config.loggingEnabled) return;
        const logMessage = `[WARNING] ${context ? `[${context}] ` : ""}${message}`;
        console.warn(logMessage);
        Logger.storeLog(logMessage);
    }

    static logError(message: string, context?: string, error?: any): void {
        if (!FormLibrary.config.loggingEnabled) return;
        const logMessage = `[ERROR] ${context ? `[${context}] ` : ""}${message}`;
        console.error(logMessage);
        if (error) console.error(error);
        Logger.storeLog(logMessage);

        const callback = FormLibrary.config.developerErrorCallback;
        if (callback && error instanceof Error) {
            callback(error);
        }
    }

    static sendToServer(level: string, message: string, context?: string) {
        if (!FormLibrary.config.loggingEnabled)  return;
        if (typeof window !== "undefined") {
            fetch("/api/logs", {
                method: "POST",
                body: JSON.stringify({ level, message, context }),
                headers: { "Content-Type": "application/json" }
            }).catch((err) => console.error("Failed to send logs", err));
        }
    }

    static storeLog(message: string) {
        if (!FormLibrary.config.loggingEnabled)  return;

        if (typeof window === "undefined") {

            import("fs").then((fs) => {
                fs.appendFileSync("logs.txt", message + "\n");
            }).catch(() => console.warn("FS module not available"));
        } else {

            const logs = JSON.parse(localStorage.getItem("logs") || "[]");
            logs.push(message);
            localStorage.setItem("logs", JSON.stringify(logs));
        }
    }
}
