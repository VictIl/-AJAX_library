import type { FormContext } from '../types';

const registry = new Map<string, FormContext>();

export const FormContextRegistry = {
    set(formId: string, ctx: FormContext) {
        registry.set(formId, ctx);
    },
    get(formId: string): FormContext | undefined {
        return registry.get(formId);
    }
};
