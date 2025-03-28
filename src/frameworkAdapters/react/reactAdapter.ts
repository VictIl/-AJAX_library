// src/frameworkAdapters/react/reactAdapter.ts

import { ParsedSchema } from "../../types";

export class ReactAdapter {
    useFormGenerator(schema: ParsedSchema): any {
        // returns fields, updateField..
    }

    // hook for integrating state saving into React’s lifecycle
    useDebouncedState(formId: string, delay?: number): {
        state: any;
        updateState: (fieldId: string, value: any) => void
    } | null {
        return null;
    }
    // hook that triggers saving when fields change (opt-in)
    useAutoSave(): void {}
}

// import { useState } from 'react';
// import { validateField } from '../../formProcessing/validationEngine';
// import { FieldDefinition , ParsedSchema} from '../../types';
//
// export function useFormGenerator(config.ts: ParsedSchema) {
//   const parser = new ParseSchema(config.ts);
//   const [fields, setFields] = useState<FieldDefinition[]>(parser.parse());
//   const [errors, setErrors] = useState<Record<string, string>>({});
//
//   const updateFieldValue = (id: string, value: string) => {
//     const updatedFields = fields.map((field: FieldDefinition) => {
//       if (field.id === id) {
//         return { ...field, value };
//       }
//       return field;
//     });
//
//     const updatedField = updatedFields.find((field) => field.id === id);
//     if (updatedField && !validateField(updatedField)) {
//       setErrors((prev) => ({ ...prev, [id]: 'Invalid input' }));
//     } else {
//       setErrors((prev) => {
//         const { [id]: _, ...rest } = prev;
//         return rest;
//       });
//     }
//
//     setFields(updatedFields);
//   };
//
//   const handleConditionChange = (condition: string) => {
//     const conditionalFields = parser.getConditionalFields(condition);
//     setFields([...parser.parse(), ...conditionalFields]);
//   };
//
//   const validateAllFields = () => {
//     const validationErrors: Record<string, string> = {};
//     fields.forEach((field: FieldDefinition) => {
//       if (!validateField(field)) {
//         validationErrors[field.id] = 'Invalid input';
//       }
//     });
//     setErrors(validationErrors);
//     return Object.keys(validationErrors).length === 0;
//   };
//
//   return { fields, errors, updateFieldValue, handleConditionChange, validateAllFields };
// }
