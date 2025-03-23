// renderFormEngine.ts

import { FieldDefinition } from "../types";
import {Logger} from "../formProcessing/logger";

export function createFormElement(): HTMLFormElement {
    const formEl = document.createElement("form");

    formEl.noValidate = true;
    return formEl;
}

export function createFieldElement(fieldDef: FieldDefinition): HTMLElement {
    let fieldEl: HTMLElement;
    const fieldContainer = document.createElement("div");
    fieldContainer.id = `container-${fieldDef.id}`;

    switch (fieldDef.type) {
        case "email":
        case "text":
            fieldEl = document.createElement("input");
            fieldEl.setAttribute("type", fieldDef.type);
            fieldEl.id = fieldDef.id;
            break;

        case "select":
            fieldEl = document.createElement("select");
            fieldEl.id = fieldDef.id;

            if (fieldDef.options) {
                fieldDef.options.forEach(option => {
                    const optionEl = document.createElement("option");
                    optionEl.value = option;
                    optionEl.innerText = option;
                    fieldEl.appendChild(optionEl);
                });
            } else {
                Logger.logWarning(`Dropdown '${fieldDef.id}' has no options defined`, "renderFormEngine");
            }
            break;

        case "image":
            fieldEl = document.createElement("input") as HTMLInputElement;
            fieldEl.setAttribute("type", "file");
            fieldEl.id = fieldDef.id;
            fieldEl.setAttribute("accept", fieldDef.accept || "image/*");

            if (fieldDef.options?.includes("multiple")) {
                fieldEl.setAttribute("multiple", "true");
            }

            const previewContainer = document.createElement("div");
            previewContainer.id = `preview-${fieldDef.id}`;
            previewContainer.classList.add("image-preview-container");

            fieldEl.addEventListener("change", (event) => {
                previewContainer.innerHTML = ""; // ✅ Clear previous previews

                const files = Array.from((event.target as HTMLInputElement).files || []);
                const dt = new DataTransfer(); // ✅ DataTransfer to modify FileList

                files.forEach((file, index) => {
                    const reader = new FileReader();

                    reader.onload = () => {
                        // Wrapper for image + remove button
                        const previewWrapper = document.createElement("div");
                        previewWrapper.style.position = "relative";
                        previewWrapper.style.display = "inline-block";

                        const preview = document.createElement("img");
                        preview.src = reader.result as string;
                        preview.classList.add("image-preview");

                        const removeX = document.createElement("button");
                        removeX.innerText = "X";
                        removeX.classList.add("image-remove-btn");

                        removeX.addEventListener("click", (e) => {
                            e.preventDefault();
                            previewWrapper.remove();
                            fieldContainer.classList.remove("valid", "invalid");

                            const errorContainer = document.querySelector(`#error-${fieldEl.id}`) as HTMLElement;
                            if (errorContainer) {
                                errorContainer.innerText = "";
                                errorContainer.style.display = "none";
                            }


                            const newFiles = files.filter((_, i) => i !== index);
                            newFiles.forEach((file) => dt.items.add(file)); // Rebuild the FileList

                            (fieldEl as HTMLInputElement).files = dt.files; // ✅ Update input field
                        });

                        previewWrapper.appendChild(preview);
                        previewWrapper.appendChild(removeX);
                        previewContainer.appendChild(previewWrapper);
                    };

                    reader.readAsDataURL(file);
                });
            });

            fieldContainer.appendChild(fieldEl);
            fieldContainer.appendChild(previewContainer);
            break;

        default:
            Logger.logWarning(`Unrecognized field type '${fieldDef.type}' for field '${fieldDef.id}'`, "renderFormEngine");
            fieldEl = document.createElement("input");
            fieldEl.setAttribute("type", "text");
            fieldEl.id = fieldDef.id;
    }

    fieldContainer.appendChild(fieldEl);
    return fieldContainer;
    // return fieldEl;
}
