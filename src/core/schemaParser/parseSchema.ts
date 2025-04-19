// schemaParser.ts

import { FieldDefinition, ParsedSchema } from "../../types";
import { Logger } from "../../formProcessing/logger";
export function parseSchema(jsonConfig: any): ParsedSchema {
    try {
        if (!jsonConfig || typeof jsonConfig !== "object") {
            throw new Error("Invalid config.ts: must be a non-null object.");
        }

        if (!Array.isArray(jsonConfig.fields)) {
            throw new Error("Invalid config.ts: 'fields' must be an array.");
        }

        const fields: FieldDefinition[] = jsonConfig.fields.map((field: any) => {
            if (!field.id || !field.type) {
                Logger.logWarning(`Skipping field with missing id/type: ${JSON.stringify(field)}`, "parseSchema");
                // throw new Error(`Invalid field definition: "id" and "type" are required. Field: ${JSON.stringify(field)}`);
                return null;
            }

            return {
                id: field.id,
                type: field.type,
                accept: field.accept || undefined,
                label: field.label || "",
                options: field.options || [],
                value: field.value || null,
                note: field.note||undefined,
                notePosition: field.notePosition||"",
                validations: field.validations || [],
                triggers: field.triggers || [],
                dependsOn:field.dependsOn||undefined,
                dataEndpoint:field.dataEndpoint||undefined,
                isVisible: true,
                asyncValidationEndpoint: field.asyncValidationEndpoint || undefined
            };
        }).filter(Boolean);

        Logger.logInfo("Schema parsed successfully", "parseSchema");
        //RECHECK
        return {
            formId: jsonConfig.formId || "",
            fields,
            layout: jsonConfig.layout || [],
            formOptions: jsonConfig.formOptions || {}
        };
    } catch (error) {
        const err = error instanceof Error ? error : new Error("Unknown error occurred in parseSchema");
        Logger.logError(err.message, "parseSchema", err);
        return {
            formId: jsonConfig.formId || "",
            fields: [],
            layout: jsonConfig.layout || []
        };
    }
}