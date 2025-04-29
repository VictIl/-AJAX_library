import { useEffect, useRef, useState } from "react";
import { FormLibrary } from "../../formLibrary";
import type { ParsedSchema, LibraryConfig } from "../../types";
/**
 * Options available for the useFormGenerator hook.
 *
 * - schema: Raw JSON schema describing the form.
 * - initOptions: Optional library initialization settings (e.g., logging, custom error handling).
 * - onSubmit: Optional callback when the form is successfully submitted.
 * - onChange: Optional callback when any field value changes.
 * - externalState: Optional external [formData, setFormData] state pair for full control.
 */
interface UseFormGeneratorOptions {
    schema: any;
    initOptions?: LibraryConfig;
    onSubmit?: (data: Record<string, any>) => void;
    onChange?: (data: Record<string, any>) => void;
    externalState?: [Record<string, any>, React.Dispatch<React.SetStateAction<Record<string, any>>>];
}
/**
 * useFormGenerator
 * React Hook that dynamically generates a form based on a JSON schema.
 *
 * - Automatically parses schema and generates a dynamic form.
 * - Optionally initializes FormLibrary configuration once per app.
 * - Supports controlled external state synchronization via externalState.
 * - Handles form submission:
 *   - Submits automatically to `formOptions.submitUrl` if defined in schema.
 *   - Or triggers developer's custom onSubmit callback.
 * - Supports onChange callback whenever field values change.
 *
 * @param schema - Raw JSON schema defining form fields, layout, and rules.
 * @param initOptions - Optional FormLibrary configuration object (logging, error handling, etc.).
 * @param onSubmit - Optional callback triggered on successful form submission.
 * @param onChange - Optional callback triggered whenever form data changes.
 * @param externalState - Optional external state binding ([formData, setFormData]) for fully controlled forms.
 *
 * * @returns Object containing the container ref, form data, form validity, and field control helpers.
 */

export function useFormGenerator({
                                     schema,
                                     initOptions,
                                     onSubmit,
                                     onChange,
                                     externalState
                                 }: UseFormGeneratorOptions) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [formData, setFormData] = externalState || useState<Record<string, any>>({});
    const [isValid, setIsValid] = useState(true);

    // Optional dev config — only applied once
    if (!FormLibrary.isInitialized && initOptions) {
        FormLibrary.init(initOptions);
    }
    const parsedSchema: ParsedSchema = FormLibrary.parseSchema(schema);

    useEffect(() => {
        const formEl = FormLibrary.generateForm(parsedSchema, formData);

        // Patch updateValue to call onChange and sync externalState
        if (onChange || externalState) {
            const updateMap = (formEl as any).__fieldUpdateMap;
            if (updateMap) {
                Object.keys(updateMap).forEach((fieldId) => {
                    const original = updateMap[fieldId];
                    updateMap[fieldId] = () => {
                        original();
                        if (onChange) onChange({ ...formData });
                        if (externalState) setFormData({ ...formData });
                    };
                });
            }
        }

        // formEl.addEventListener("formSubmitted", (e: Event) => {
        //     e.preventDefault();
        //     const isFormValid = !(formEl.querySelector(".invalid"));
        //     setIsValid(isFormValid);
        //     if (onSubmit && isFormValid) onSubmit({ ...formData });
        // });
        formEl.addEventListener("formSubmitted", async (e: Event) => {
            e.preventDefault();
            const isFormValid = !(formEl.querySelector(".invalid"));
            setIsValid(isFormValid);
            //if link is predefined in schema
            const submitUrl = parsedSchema.formOptions?.submitUrl;
            if (submitUrl && isFormValid) {
                try {
                    await FormLibrary.submitForm(formEl as HTMLFormElement, submitUrl);
                } catch (err) {
                    console.warn("Form submission failed:", err);
                }
            }
            // if onSubmit is defined by dev
            if (onSubmit && isFormValid) {
                onSubmit({ ...formData });
            }
        });

        if (containerRef.current) {
            containerRef.current.innerHTML = "";
            containerRef.current.appendChild(formEl);
        }
    }, [parsedSchema]);

    const getFieldValue = (fieldId: string) => formData[fieldId];

    const setFieldValue = (fieldId: string, value: any) => {
        const updateMap = (containerRef.current as any)?.__fieldUpdateMap;
        formData[fieldId] = value;
        if (updateMap?.[fieldId]) updateMap[fieldId]();
        if (externalState) setFormData({ ...formData });
    };

    return {
        ref: containerRef, formData, isValid, getFieldValue, setFieldValue
    };
}