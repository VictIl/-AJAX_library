import { FieldDefinition, FormOptions, LayoutBlock } from "../../types";
import { validateFieldsInStep } from "../../formProcessing/validationEngine";
import { ErrorHandler } from "../../formProcessing/errorHandler";

export class LayoutRenderer {
    private stepWrappers: HTMLElement[] = [];
    private currentStep = 0;
    private fieldMap = new Map<string, HTMLElement>();
    private devSubmitBtn: HTMLButtonElement | null = null;
    private showStep: (index: number) => void = () => {};

    constructor(
        private layout: LayoutBlock[] | undefined,
        private formEl: HTMLElement,
        private formOptions?: FormOptions,
        private allFieldDefs?: FieldDefinition[],
        private errorHandler?: ErrorHandler
    ) {}

    public render(): Map<string, HTMLElement> {
        return this.formOptions?.useSteps
            ? this.renderStepLayout()
            : this.renderFlatLayout();
    }

    private renderFlatLayout(): Map<string, HTMLElement> {
        if (!this.layout) return this.fieldMap;

        this.layout.forEach((section) => {
            const sectionEl = document.createElement("section");

            if (section.title) {
                const heading = document.createElement("h3");
                heading.innerText = section.title;
                sectionEl.appendChild(heading);
            }

            const row = document.createElement("div");
            row.classList.add("layout-row");

            section.columns.forEach((col) => {
                const colEl = document.createElement("div");
                colEl.classList.add("layout-column");

                col.fields.forEach((fieldId) => {
                    const container = document.createElement("div");
                    //container.classList.add("field-wrapper");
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

    private renderStepLayout(): Map<string, HTMLElement> {
        if (!this.layout) return this.fieldMap;

        this.layout.forEach((stepBlock, index) => {
            const stepEl = document.createElement("section");
            stepEl.classList.add("form-step");
            stepEl.dataset.stepIndex = String(index);
            if (index !== 0) stepEl.style.display = "none";

            const row = document.createElement("div");
            row.classList.add("layout-row");

            stepBlock.columns.forEach((col) => {
                const colEl = document.createElement("div");
                colEl.classList.add("layout-column");

                col.fields.forEach((fieldId) => {
                    const wrapper = document.createElement("div");
                   // wrapper.classList.add("field-wrapper");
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
            /// pasted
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

                this.devSubmitBtn.onclick = (e) => {
                    e.preventDefault();
                    if (this.currentStep !== this.stepWrappers.length - 1) return;

                    const currentStepEl = this.stepWrappers[this.currentStep];
                    if (!validateFieldsInStep(currentStepEl, this.allFieldDefs!, this.errorHandler!)) return;

                    this.formEl.dispatchEvent(new Event("submit"));
                };
            } else {
                console.warn("⚠️ Submit button not found in form");
            }
        }, 0);

        return this.fieldMap;
    }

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

            // Connector bar to next step
            if (i < (this.layout!.length - 1)) {
                const connector = document.createElement("div");
                connector.classList.add("progress-connector");
                connector.style.width = "100%";
                stepWrapper.appendChild(connector);
            }

            wrapper.appendChild(stepWrapper);

            circle.addEventListener("click", () => {
                if (i === this.currentStep) return;

                const currentStepEl = this.stepWrappers[this.currentStep];
                if (!validateFieldsInStep(currentStepEl, this.allFieldDefs!, this.errorHandler!)) return;

                this.currentStep = i;
                this.showStep(this.currentStep);

            });
        });

        this.formEl.insertBefore(wrapper, this.formEl.firstChild);
    }
    private updateButtons = () => {
        if (!this.formOptions?.useSteps || !this.stepWrappers.length) return;

        const prevBtn = this.formEl.querySelector(".step-nav button:nth-child(1)") as HTMLButtonElement;
        const nextBtn = this.formEl.querySelector(".step-nav button:nth-child(2)") as HTMLButtonElement;

        if (!prevBtn || !nextBtn) return;

        prevBtn.disabled = this.currentStep === 0;
        prevBtn.style.display = this.currentStep === 0 ? "none" : "inline-block";
        nextBtn.style.display = this.currentStep < this.stepWrappers.length - 1 ? "inline-block" : "none";

        if (this.devSubmitBtn) {
            this.devSubmitBtn.style.display = this.currentStep === this.stepWrappers.length - 1 ? "inline-block" : "none";
        }
    };


    private renderStepNavigation() {
        const navContainer = document.createElement("div");
        navContainer.classList.add("step-nav");

        const prevBtn = document.createElement("button");
        prevBtn.innerText = this.formOptions?.buttonLabels?.previous || "Previous";

        const nextBtn = document.createElement("button");
        nextBtn.innerText = this.formOptions?.buttonLabels?.next || "Next";

        // const updateButtons = () => {
        //     if (!this.formOptions?.useSteps || !this.stepWrappers.length) return;
        //
        //     prevBtn.disabled = this.currentStep === 0;
        //     prevBtn.style.display = this.currentStep === 0 ? "none" : "inline-block";
        //     nextBtn.style.display = this.currentStep < this.stepWrappers.length - 1 ? "inline-block" : "none";
        //     if (this.devSubmitBtn) {
        //         this.devSubmitBtn.style.display = this.currentStep === this.stepWrappers.length - 1 ? "inline-block" : "none";
        //     }
        // };

        prevBtn.onclick = (e) => {
            e.preventDefault();
            if (this.currentStep > 0) {
                this.currentStep--;
                this.showStep(this.currentStep);
                this.updateButtons();
            }
        };

        nextBtn.onclick = (e) => {
            e.preventDefault();
            const stepEl = this.stepWrappers[this.currentStep];
            if (!validateFieldsInStep(stepEl, this.allFieldDefs!, this.errorHandler!)) return;

            if (this.currentStep < this.stepWrappers.length - 1) {
                this.currentStep++;
                this.showStep(this.currentStep);
                prevBtn.disabled = this.currentStep=== 0;

                this.updateButtons();
            }
        };
        if(this.devSubmitBtn){
            this.devSubmitBtn.onclick = (e) => {
                e.preventDefault();
                if (this.currentStep !== this.stepWrappers.length - 1) return;

                const currentStepEl = this.stepWrappers[this.currentStep];
                if (!validateFieldsInStep(currentStepEl, this.allFieldDefs!, this.errorHandler!)) return;

                this.formEl.dispatchEvent(new Event("submit"));
            };
        }

        navContainer.appendChild(prevBtn);
        navContainer.appendChild(nextBtn);
        this.formEl.appendChild(navContainer);
        this.updateButtons();
    }
}