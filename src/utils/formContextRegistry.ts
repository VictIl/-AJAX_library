import type { FormContext } from '../types';
// internal map of formId to context
const registry = new Map<string, FormContext>();
/**
 * Tracks form-related runtime context (form element, correlation ID) by `formId`.
 * Used for logging, error handling, and AJAX tracing across modules.
 */
export const FormContextRegistry = {
    set(formId: string, ctx: FormContext) {registry.set(formId, ctx);},
    get(formId: string): FormContext | undefined {return registry.get(formId);}
};
