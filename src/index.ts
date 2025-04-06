//export * from './frameworkAdapters/react/useFormGenerator';
// export * from './config.ts/configurationParser'; // config.ts parser logic
// export * from './form';
import '../public/library.css';
import '../public/template-classic.css';
import '../public/template-minimalistic.css';
// core module
export { FormGenerator } from "./core/formGeneration/formGenerator";
export { validateField } from "./formProcessing/validationEngine";
export { Logger } from "./formProcessing/logger";
export { registerValidationRule, modifyValidationRule } from "./repositories/validationRuleRepository";
export { parseSchema } from "./core/schemaParser/parseSchema";
export {StateManager} from "./stateManagment/stateManager";
export {DefaultLocalRepository} from "./repositories/defaultLocalRepository"
export  {FormLibrary} from "./formLibrary"

export type { FieldDefinition, ValidationResult, ValidationRule } from "./types";
