export class Logger {
    static logInfo(message: string, context?: string): void {
        const logMessage = `[INFO] ${context ? `[${context}] ` : ""}${message}`;
        console.info(logMessage);
        Logger.storeLog(logMessage);
    }

    static logWarning(message: string, context?: string): void {
        const logMessage = `[WARNING] ${context ? `[${context}] ` : ""}${message}`;
        console.warn(logMessage);
        Logger.storeLog(logMessage);
    }

    static logError(message: string, context?: string, error?: any): void {
        const logMessage = `[ERROR] ${context ? `[${context}] ` : ""}${message}`;
        console.error(logMessage);
        if (error) console.error(error);
        Logger.storeLog(logMessage);
    }

    static sendToServer(level: string, message: string, context?: string) {
        // Only run in browser (prevents errors in Node.js)
        if (typeof window !== "undefined") {
            fetch("/api/logs", {
                method: "POST",
                body: JSON.stringify({ level, message, context }),
                headers: { "Content-Type": "application/json" }
            }).catch((err) => console.error("Failed to send logs", err));
        }
    }

    static storeLog(message: string) {
        // Detect if running in Node.js or Browser
        if (typeof window === "undefined") {
            // Running in Node.js → Use fs
            import("fs").then((fs) => {
                fs.appendFileSync("logs.txt", message + "\n");
            }).catch(() => console.warn("FS module not available"));
        } else {
            // Running in Browser → Store in localStorage
            const logs = JSON.parse(localStorage.getItem("logs") || "[]");
            logs.push(message);
            localStorage.setItem("logs", JSON.stringify(logs));
        }
    }
}
