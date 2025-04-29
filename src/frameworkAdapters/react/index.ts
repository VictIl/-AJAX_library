import {FormLibrary} from "../../formLibrary";
import {ValidationRuleFunction} from "../../repositories/validationRuleRepository";

//necessary
export {  useFormGenerator } from './useFormGenerator';

//optional for custom adjustments in react
export const registerValidationRule = (
    ruleName: string,
    fn: ValidationRuleFunction
): void => {
    FormLibrary.registerValidationRule(ruleName, fn);
};
export const modifyValidationRule = (
    ruleName: string,
    fn: ValidationRuleFunction
): boolean => {
    return FormLibrary.modifyValidationRule(ruleName, fn);
};
export { FormLibrary } from "../../formLibrary";
export {DefaultLocalRepository} from '../../repositories/defaultLocalRepository';
export {NoStateRepository} from '../../repositories/noStateRepository';
export {SessionStorageRepository} from '../../repositories/sessionStorageRepository';
