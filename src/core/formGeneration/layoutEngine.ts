import {LayoutBlock} from "../../types";

export function renderLayoutMode(
    layout: LayoutBlock[] | undefined,
    formEl: HTMLElement
): Map<string, HTMLElement> {
    const fieldContainers = new Map<string, HTMLElement>();

    if (!layout) {
        console.warn("❗ No layout defined – skipping layout rendering.");
        return fieldContainers;
    }

    layout.forEach(section => {
        const sectionEl = document.createElement("section");

        if (section.title) {
            const heading = document.createElement("h3");
            heading.innerText = section.title;
            sectionEl.appendChild(heading);
        }

        const row = document.createElement("div");
        row.classList.add("layout-row");

        section.columns.forEach((col, i) => {
            const columnEl = document.createElement("div");
            columnEl.classList.add("layout-column");

            col.fields.forEach(fieldId => {
                const container = document.createElement("div");
                container.classList.add("field-wrapper");

                columnEl.appendChild(container);
                fieldContainers.set(fieldId, container);

                console.debug(`📦 Field container created for [${fieldId}] in column ${i + 1}`);
            });

            row.appendChild(columnEl);
        });

        sectionEl.appendChild(row);
        formEl.appendChild(sectionEl); // ✅ Append the whole section to the real form
        console.debug(`📐 Section "${section.title}" rendered with ${section.columns.length} columns.`);
    });

    return fieldContainers;
}

export function applyTemplate(templateName: string): LayoutBlock[] {
    console.info(`Applying layout template: ${templateName}`);
    // to do
    return [];
}
