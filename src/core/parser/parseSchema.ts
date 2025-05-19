import { FieldDefinition, ParsedSchema } from "../../types";
import { Logger } from "../../formProcessing/logger";
/**
 * Validates and parses a raw form schema into a structured ParsedSchema.
 * Filters invalid fields, applies defaults, and logs schema issues.
 *
 * @param jsonConfig - Raw JSON schema config.
 * @returns Parsed and validated form schema.
 */
export function parseSchema(jsonConfig: any): ParsedSchema {
    try {
        if (!jsonConfig || typeof jsonConfig !== "object") {
            throw new Error("Invalid config: must be a non-null object.");
        }
        if (!jsonConfig.formId || typeof jsonConfig.formId !== "string" || !jsonConfig.formId.trim()) {
            throw new Error("Invalid config: 'formId' must be a non-empty string.");
        }
        if (!Array.isArray(jsonConfig.fields) || jsonConfig.fields.length === 0) {
            throw new Error("Invalid config: 'fields' must be a non-empty array.");
        }
        const layoutFieldIds = new Set<string>();
        (jsonConfig.layout || []).forEach((section: any) => {
            section.columns?.forEach((col: any) => {
                col.fields?.forEach((fieldId: string) => layoutFieldIds.add(fieldId));
            });
        });

        const fields: FieldDefinition[] = jsonConfig.fields.map((field: any) => {
            if (!field.id ) {
                Logger.logWarning(`Skipping field with missing id: ${JSON.stringify(field)}`, "parseSchema", jsonConfig.formId);
                return null;
            }
            if (!field.type) {
                Logger.logWarning(`Skipping field '${field.id}' with missing type`, "parseSchema",jsonConfig.formId);
                return null;
            }
            // skipping fields not used in layout
            if (jsonConfig.layout && layoutFieldIds.size && !layoutFieldIds.has(field.id)) {
                Logger.logWarning(`Field '${field.id}' is defined in 'fields' but not used in layout. It will be ignored.`, "parseSchema", jsonConfig.formId);
                return null;
            }
            if (field.type === "radio" && !field.options?.length && !field.dataEndpoint) {
                Logger.logWarning(`Radio field '${field.id}' must define either static options or a dataEndpoint`, "parseSchema", jsonConfig.formId);
                return null;
            }
            if (field.type === "checkbox" && field.dataEndpoint) {
                Logger.logWarning(`Field '${field.id}' of type 'checkbox' should not have a dataEndpoint`, "parseSchema", jsonConfig.formId);
            }
            if (field.type === "autocomplete" && !field.dataEndpoint && !field.options?.length) {
                Logger.logWarning(`Autocomplete field '${field.id}' is missing a dataEndpoint`, "parseSchema", jsonConfig.formId);
            }
            if (field.dependsOn && !field.dataEndpoint) {
                Logger.logWarning(`Autocomplete field '${field.id}' is missing a dataEndpoint`, "parseSchema", jsonConfig.formId);
            }

            return {
                id: field.id,
                type: field.type,
                accept: field.accept || undefined,
                label: field.label || "",
                placeholder:field.placeholder||undefined,
                options: field.options || [],
                value: field.value || null,
                note: field.note||undefined,
                notePosition: field.notePosition||"",
                validations: field.validations || [],
                triggers: field.triggers || [],
                dependsOn:field.dependsOn||undefined,
                dataEndpoint:field.dataEndpoint||undefined,
                asyncValidationEndpoint: field.asyncValidationEndpoint || undefined
            };
        }).filter(Boolean);

        if(fields.length&&jsonConfig.formId.trim() ) Logger.logInfo("Schema parsed successfully", "parseSchema",jsonConfig.formId);
        return {
            formId: jsonConfig.formId || "",
            fields,
            layout: jsonConfig.layout || [],
            formOptions: jsonConfig.formOptions || {}
        };
    } catch (error) {
        const err = error instanceof Error ? error : new Error("Unknown error occurred in parseSchema");

        Logger.logError(err.message, "parseSchema", err, jsonConfig.formId);
        return {
            formId: jsonConfig.formId || "",
            fields: [],
            layout: jsonConfig.layout || [],
            formOptions:{}
        };
    }
}