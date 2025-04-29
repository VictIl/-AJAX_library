import '../public/library.css';
import '../public/template-classic.css';
import '../public/template-minimalistic.css';
import "./core/schemaParser/parseSchema";
import "./core/formGeneration/formGenerator";

//required for use
export  {FormLibrary} from "./formLibrary";
// optional simplified integration
export { mountForm } from "./frameworkAdapters/general/mountForm";

//required for custom adjustments
export {StateManager} from "./stateManagment/stateManager";
export {DefaultLocalRepository} from "./repositories/defaultLocalRepository";
export {SessionStorageRepository} from "./repositories/sessionStorageRepository";
export {NoStateRepository} from "./repositories/noStateRepository";

export type { FieldDefinition, ValidationResult, ValidationRule } from "./types";