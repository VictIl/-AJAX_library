import { FieldDefinition, FormOptions, LayoutBlock } from "../../types";
import { validateFieldsInStep } from "../../formProcessing/validationEngine";
import { ErrorHandler } from "../../formProcessing/errorHandler";
import {Logger} from "../../formProcessing/logger";
/**
 * Responsible for rendering the form layout either as a flat structure or in multiple steps (wizard-style),
 * depending on `formOptions.useSteps`. It also manages progress bar, step navigation,
 * and step-based validation before moving forward.
 */
export class LayoutRenderer {
    private stepWrappers: HTMLElement[] = [];
    private currentStep = 0;
    private fieldMap = new Map<string, HTMLElement>();
    private devSubmitBtn: HTMLButtonElement | null = null;
    private showStep: (index: number) => void = () => {};
    /**
     * @param layout The layout structure describing sections, columns, and field placements.
     * @param formEl The root HTML form element where the layout should be rendered.
     * @param formOptions Optional form-level settings (e.g., useSteps, progress bar, button labels).
     * @param allFieldDefs Optional full list of field definitions, used to determine type (e.g., checkbox).
     * @param errorHandler Optional error handler for field-level and step-level validation feedback.
     */
    constructor(
        private layout: LayoutBlock[] | undefined,
        private formEl: HTMLElement,
        private formOptions?: FormOptions,
        private allFieldDefs?: FieldDefinition[],
        private errorHandler?: ErrorHandler
    ) {}
    /**
     * Determines layout mode and calls either flat or step rendering.
     * @returns A map from field IDs to their rendered wrapper elements.
     */
    public render(): Map<string, HTMLElement> {
        Logger.logInfo(
            `Rendering ${this.formOptions?.useSteps ? "step" : "flat"} layout with ${this.layout?.length || 0} blocks`,
            "LayoutRenderer",
            this.formEl.id
        );

        return this.formOptions?.useSteps
            ? this.renderStepLayout()
            : this.renderFlatLayout();
    }
    /**
     * Renders the form layout in a flat structure (no steps).
     * Fields are arranged into sections, rows, and columns.
     * @returns A map of field IDs to their DOM containers.
     */
    private renderFlatLayout(): Map<string, HTMLElement> {
        if (!this.layout) return this.fieldMap;

        this.layout.forEach((section) => {
            const sectionEl = document.createElement("section");

            if (section.title) {
                const heading = document.createElement("h3");
                heading.innerText = section.title;
                sectionEl.appendChild(heading);
                sectionEl.classList.add("form-section");

            }
            if (section.description) {
                const text = document.createElement("p");
                text.innerText = section.description;
                sectionEl.appendChild(text);
                sectionEl.classList.add("form-section");

            }

            const row = document.createElement("div");
            row.classList.add("layout-row");

            section.columns.forEach((col) => {
                const colEl = document.createElement("div");
                colEl.classList.add("layout-column");

                col.fields.forEach((fieldId) => {
                    const container = document.createElement("div");
                    const isCheckbox = this.allFieldDefs?.find(def => def.id === fieldId)?.type === "checkbox";
                    container.classList.add(isCheckbox ? "inline-checkbox-wrapper" : "field-wrapper");

                    container.id = `container-${fieldId}`;
                    colEl.appendChild(container);
                    this.fieldMap.set(fieldId, container);
                });

                row.appendChild(colEl);
            });

            sectionEl.appendChild(row);
            this.formEl.appendChild(sectionEl);
        });

        return this.fieldMap;
    }
    /**
     * Renders the form layout as multiple steps.
     * Includes navigation controls, validation on step transitions, and optional progress bar.
     * @returns A map of field IDs to their DOM containers.
     */
    private renderStepLayout(): Map<string, HTMLElement> {
        if (!this.layout) return this.fieldMap;
        // building each step block with navigation and wrappers
        this.layout.forEach((stepBlock, index) => {
            const stepEl = document.createElement("section");
            stepEl.classList.add("form-step");
            stepEl.dataset.stepIndex = String(index);

            if (stepBlock.description) {
                const desc = document.createElement("p");
                desc.innerText = stepBlock.description;
                stepEl.appendChild(desc);
                stepEl.classList.add("form-section");
            }
            if (index !== 0) stepEl.style.display = "none";
            const row = document.createElement("div");
            row.classList.add("layout-row");
            // mapping field wrappers per step
            stepBlock.columns.forEach((col) => {
                const colEl = document.createElement("div");
                colEl.classList.add("layout-column");
                col.fields.forEach((fieldId) => {
                    const wrapper = document.createElement("div");
                    const isCheckbox = this.allFieldDefs?.find(def => def.id === fieldId)?.type === "checkbox";
                    wrapper.classList.add(isCheckbox ? "inline-checkbox-wrapper" : "field-wrapper");
                    wrapper.id = `container-${fieldId}`;
                    colEl.appendChild(wrapper);
                    this.fieldMap.set(fieldId, wrapper);
                });
                row.appendChild(colEl);
            });

            stepEl.appendChild(row);
            this.formEl.appendChild(stepEl);
            this.stepWrappers.push(stepEl);
        });

        this.showStep = (index: number) => {
            this.stepWrappers.forEach((step, i) => {
                step.style.display = i === index ? "block" : "none";
            });
            const stepCircles = this.formEl.querySelectorAll(".progress-step");
            stepCircles.forEach((circle, i) => {
                circle.classList.remove("active", "completed");
                if (i < index) circle.classList.add("completed");
                else if (i === index) circle.classList.add("active");
            });
            const stepLabels = this.formEl.querySelectorAll(".progress-label");
            stepLabels.forEach((label, i) => {
                label.classList.remove("active", "completed");
                if (i < index) label.classList.add("completed");
                else if (i === index) label.classList.add("active");
            });
            const connectors = this.formEl.querySelectorAll(".progress-connector");
            connectors.forEach((conn, i) => {
                conn.classList.remove("completed");
                if (i < index) conn.classList.add("completed");
            });
            if (this.formOptions?.showProgressBar) {
                const indicator = this.formEl.querySelector(".progress-fill") as HTMLElement;
                if (indicator) {
                    const percent = (index / (this.stepWrappers.length - 1)) * 100;

                    const fill = this.formEl.querySelector(".progress-fill") as HTMLElement;
                    if (fill) fill.style.width = `${percent}%`;

                }
            }

            if (this.devSubmitBtn) {
                this.devSubmitBtn.style.display = index === this.stepWrappers.length - 1 ? "inline-block" : "none";
            }
            this.updateButtons();
        };

        if (this.formOptions?.showProgressBar) this.renderProgressBar();

        this.renderStepNavigation();
        setTimeout(() => {
            this.devSubmitBtn = this.formEl.querySelector("button[type='submit']");
            if (this.devSubmitBtn) {
                this.devSubmitBtn.style.display = this.currentStep === this.stepWrappers.length - 1 ? "inline-block" : "none";
            } else {
                Logger.logWarning("Submit button not found in form","LayoutEngine",this.formEl.id);
            }
        }, 0);

        return this.fieldMap;
    }
    /**
     * Renders the full progress bar with one circle per step and connectors between them.
     * Highlights the current step and allows clicking to jump between steps with validation.
     */
    private renderProgressBar() {
        const wrapper = document.createElement("div");
        wrapper.classList.add("progress-bar-container");

        this.layout?.forEach((_, i) => {
            const stepWrapper = document.createElement("div");
            stepWrapper.classList.add("progress-step-wrapper");

            const circle = document.createElement("div");
            circle.classList.add("progress-step");
            if (i === this.currentStep) circle.classList.add("active");
            circle.innerText = (i + 1).toString();

            const label = document.createElement("div");
            label.classList.add("progress-label");
            if (i === this.currentStep) label.classList.add("active");
            label.innerText = this.layout?.[i].title || `Step ${i + 1}`;


            stepWrapper.appendChild(circle);
            stepWrapper.appendChild(label);

            if (i < (this.layout!.length - 1)) {
                const connector = document.createElement("div");
                connector.classList.add("progress-connector");
                connector.style.width = "100%";
                stepWrapper.appendChild(connector);
            }

            wrapper.appendChild(stepWrapper);

            circle.addEventListener("click", async () => {
                if (i === this.currentStep) return;

                const currentStepEl = this.stepWrappers[this.currentStep];
                const isValid = await validateFieldsInStep(currentStepEl, this.allFieldDefs!, this.errorHandler!, this.formEl.id);
                if (!isValid) return;

                this.currentStep = i;
                this.showStep(this.currentStep);

            });
        });
        this.formEl.insertBefore(wrapper, this.formEl.firstChild);
    }
    /**
     * Updates visibility and state of navigation and submit buttons
     * based on the current active step.
     */
    private updateButtons = () => {
        if (!this.formOptions?.useSteps || !this.stepWrappers.length) return;
        const prevBtn = this.formEl.querySelector(".step-prev-button") as HTMLButtonElement;
        const nextBtn = this.formEl.querySelector(".step-next-button") as HTMLButtonElement;

        if (!prevBtn || !nextBtn) return;

        prevBtn.disabled = this.currentStep === 0;
        prevBtn.style.display = this.currentStep === 0 ? "none" : "inline-block";
        nextBtn.style.display = this.currentStep < this.stepWrappers.length - 1 ? "inline-block" : "none";

        if (this.devSubmitBtn) {
            if (this.currentStep === this.stepWrappers.length - 1) {
                this.devSubmitBtn.style.removeProperty("display");
            } else {
                this.devSubmitBtn.style.display = "none";
            }
        }
    };
    /**
     * Creates "Previous" and "Next" step navigation buttons.
     * Handles validation before proceeding to the next step.
     * Automatically hides or disables buttons based on current position.
     */
    private renderStepNavigation() {
        const navContainer = document.createElement("div");
        navContainer.classList.add("step-nav");

        const prevBtn = document.createElement("button");
        prevBtn.innerText = this.formOptions?.buttonLabels?.previous || "Previous";

        const nextBtn = document.createElement("button");
        nextBtn.innerText = this.formOptions?.buttonLabels?.next || "Next";

        prevBtn.onclick = (e) => {
            e.preventDefault();
            if (this.currentStep > 0) {
                this.currentStep--;
                this.showStep(this.currentStep);
                this.updateButtons();
            }
        };
        // validating before allowing step forward
        nextBtn.onclick = async (e) => {
            e.preventDefault();
            const stepEl = this.stepWrappers[this.currentStep];
            const isValid = await validateFieldsInStep(stepEl, this.allFieldDefs!, this.errorHandler!,this.formEl.id);
            if (!isValid) return;
            if (this.currentStep < this.stepWrappers.length - 1) {
                this.currentStep++;
                this.showStep(this.currentStep);
                prevBtn.disabled = this.currentStep === 0;

                this.updateButtons();
            }
        };
        const leftWrapper = document.createElement("div");
        leftWrapper.style.flex = "1";
        leftWrapper.appendChild(prevBtn);

        const rightWrapper = document.createElement("div");
        rightWrapper.style.display = "flex";
        rightWrapper.style.gap = "1rem";
        rightWrapper.appendChild(nextBtn);

        navContainer.style.display = "flex";
        navContainer.style.alignItems = "center";
        navContainer.style.marginTop = "2rem";
        prevBtn.classList.add("step-prev-button");
        nextBtn.classList.add("step-next-button");
        navContainer.appendChild(leftWrapper);
        navContainer.appendChild(rightWrapper);

        this.formEl.appendChild(navContainer);
        this.updateButtons();
    }
    /**
     * Resets the form to the first step and updates the layout accordingly.
     * Useful after clearing the form.
     */
    public resetToFirstStep(): void {
        if (this.stepWrappers.length > 0) {
            this.currentStep = 0;
            this.showStep(0);
            this.updateButtons();
        }
    }
    /**
     * Jumps to the step containing the specified field.
     * Useful after validation to automatically navigate the user to the first step with an invalid input.
     * Also updates the progress bar, step indicator, and submit button visibility accordingly.
     *
     * @param fieldId - The ID of the field that caused validation failure.
     */
    public showStepContainingField(fieldId: string) {
        // locating the step that contains the target field
        const stepContainers = this.formEl.querySelectorAll<HTMLElement>(".form-step[data-step-index]");

        for (let i = 0; i < stepContainers.length; i++) {
            const step = stepContainers[i];
            if (step.querySelector(`#container-${fieldId}`)) {
                this.currentStep = i;
                this.showStep(this.currentStep);
                this.updateButtons();
                break;
            }
        }
    }

}