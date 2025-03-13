//error handler

import { Logger } from "./logger";

export function handleError(error: Error, context: string, throwError: boolean = false): void {
    Logger.logError(error.message, context, error);
    if (throwError) {
        throw error; // if enabled
    }
    if (context === "parseSchema") {
        Logger.logWarning("Returning empty schema due to error", "parseSchema");
    }
}
