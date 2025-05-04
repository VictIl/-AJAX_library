import {useEffect, useMemo, useRef, useState} from "react";
import { FormLibrary } from "../../formLibrary";
import type { ParsedSchema, LibraryConfig } from "../../types";
import {ErrorHandler} from "../../formProcessing/errorHandler";
import {Logger} from "../../formProcessing/logger";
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
 * - Parses schema and renders a fully interactive form.
 * - Optionally initializes FormLibrary config (logging, error handling) once per app.
 * - Auto-submits to `formOptions.submitUrl` if defined, or calls developer's `onSubmit`.
 * - Displays user-facing field/form errors by default on failure.
 * - Supports `onChange` for real-time data updates.
 * - Supports external state binding via `[formData, setFormData]`.
 *
 * @param schema - JSON schema defining form structure and logic.
 * @param initOptions - Optional FormLibrary config (e.g., logging, error callbacks).
 * @param onSubmit - Callback triggered after valid submission (if no submitUrl or in addition to it).
 * @param onChange - Callback triggered on any form data change.
 * @param externalState - Optional `[formData, setFormData]` pair for controlled input.
 * @returns Object with container ref, form data, validation status, and helpers.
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


    const [internalData, setInternalData] = useState<Record<string, any>>({});
    const [externalData, setExternalData] = externalState ?? [];

    const handleUpdate = (updated: Record<string, any>) => {

        if (JSON.stringify(internalData) === JSON.stringify(updated)) return;
        setInternalData(updated);
        if (setExternalData && JSON.stringify(externalData) !== JSON.stringify(updated)) {
            setExternalData(updated);
        }
        onChange?.(updated);
    };

    if (!FormLibrary.isInitialized && initOptions) {
          FormLibrary.init(initOptions);
    }
    const parsedSchema = useMemo(() => FormLibrary.parseSchema(schema), [schema]);

    useEffect(() => {
        const formEl = FormLibrary.generateForm(parsedSchema, formData,{
            onFieldChange: (_updatedData, _fieldId) => handleUpdate(_updatedData),
        });

        formEl.addEventListener("formSubmitted", async (e: Event) => {
            e.preventDefault();
            const isFormValid = !(formEl.querySelector(".invalid"));
            setIsValid(isFormValid);
            const submitUrl = parsedSchema.formOptions?.submitUrl;
            if (submitUrl && isFormValid) {
                try {
                    await FormLibrary.submitForm(
                        formEl as HTMLFormElement,
                        submitUrl,
                        undefined,
                        (err) => {
                            const errorHandler = new ErrorHandler(formEl);
                            errorHandler.showFormError("Submission failed. Please try again.");
                            Logger.logError("Submission error: " + (err instanceof Error ? err.message : String(err)));
                        }
                    );
                } catch (err) {
                    console.warn("Form submission failed:", err);
                }
            }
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

    return {
        ref: containerRef, formData, isValid, getFieldValue
    };
}