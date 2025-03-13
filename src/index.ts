//export * from './frameworkAdapters/react/useFormGenerator';
// export * from './config/configurationParser'; // config parser logic
// export * from './form';

// core module
export { generateForm } from "./core/formGeneration/formGenerator";
export { validateField } from "./formProcessing/validationEngine";
export { registerValidationRule, modifyValidationRule } from "./repositories/validationRuleRepository";
export { parseSchema } from "./core/schemaParser/parseSchema";
// Expose types for developers using the library
export type { FieldDefinition, ValidationResult, ValidationRule } from "./types";
