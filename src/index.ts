//export * from './frameworkAdapters/react/useFormGenerator';
// export * from './config/configurationParser'; // config parser logic
// export * from './form';
import '../public/library.css';
// core module
export { FormGenerator } from "./core/formGeneration/formGenerator";
export { validateField } from "./formProcessing/validationEngine";
export { registerValidationRule, modifyValidationRule } from "./repositories/validationRuleRepository";
export { parseSchema } from "./core/schemaParser/parseSchema";
export {StateManager} from "./stateManagment/stateManager";
export {DefaultLocalRepository} from "./repositories/defaultLocalRepository"
// Expose types for developers using the library
export type { FieldDefinition, ValidationResult, ValidationRule } from "./types";
