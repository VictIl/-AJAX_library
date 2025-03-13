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

    switch (fieldDef.type) {
        case "text":
            fieldEl = document.createElement("input");
            fieldEl.setAttribute("type", "text");
            fieldEl.id = fieldDef.id;
            break;

        case "select":
            fieldEl = document.createElement("select");
            fieldEl.id = fieldDef.id;
            // ... create options if specified
            break;
        case "image":
            fieldEl = document.createElement("input") as HTMLInputElement; // ✅ Explicitly cast to HTMLInputElement
            fieldEl.setAttribute("type", "file");
            fieldEl.id = fieldDef.id;
            fieldEl.setAttribute("accept", fieldDef.accept || "image/*");

            // Image Preview
            const preview = document.createElement("img");
            preview.style.maxWidth = "200px";
            preview.style.display = "none"; // Initially hidden

            // Remove Button
            const removeButton = document.createElement("button");
            removeButton.innerText = "Remove Image";
            removeButton.style.display = "none"; // Initially hidden
            removeButton.addEventListener("click", (event) => {
                event.preventDefault();
                preview.src = "";
                preview.style.display = "none";
                removeButton.style.display = "none";
                (fieldEl as HTMLInputElement).value = "";
            });

            fieldEl.addEventListener("change", (event) => {
                const file = (event.target as HTMLInputElement).files?.[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = () => {
                        preview.src = reader.result as string;
                        preview.style.display = "block";
                        removeButton.style.display = "inline"; // Show remove button
                    };
                    reader.readAsDataURL(file);
                }
            });

            fieldContainer.appendChild(preview);
            fieldContainer.appendChild(removeButton);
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
