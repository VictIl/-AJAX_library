// test/logicAndErrorHandler.test.ts
import { evaluateConditions } from "../../src/core/conditionalLogicHandler";
import { ErrorHandler } from "../../src/formProcessing/errorHandler";

describe("evaluateConditions", () => {
    document.body.innerHTML = `
    <div id="container-note" style="display:none"></div>
    <div id="submit-btn"></div>
  `;

    const schema = {
        formId: "test-form",
        fields: [
            {
                id: "gender",
                type: "select",
                triggers: [
                    {
                        value: "Other",
                        showFields: ["note"]
                    }
                ]
            },
            { id: "note", type: "text" }
        ],
        layout: [],
        formOptions: {}
    };

    it("should show triggered fields when value matches", () => {
        const updated = evaluateConditions(schema, { gender: "Other" });
        expect((document.getElementById("container-note") as HTMLElement).style.display).toBe("block");
        expect(updated.fields.length).toBe(2);
    });

    it("should hide triggered fields when value doesn't match", () => {
        const updated = evaluateConditions(schema, { gender: "Male" });
        expect((document.getElementById("container-note") as HTMLElement).style.display).toBe("none");
    });
});

describe("ErrorHandler", () => {
    let formEl: HTMLElement;

    beforeEach(() => {
        document.body.innerHTML = `<form><div id="error-test"></div></form>`;
        formEl = document.querySelector("form")!;
    });

    it("should display and clear field error", () => {
        const handler = new ErrorHandler(formEl);
        handler.showFieldError("test", "Test error");
        expect((document.getElementById("error-test") as HTMLElement).innerText).toBe("Test error");

        handler.clearFieldError("test");
        expect((document.getElementById("error-test") as HTMLElement).innerText).toBe("");
    });

    it("should display and clear form error", () => {
        const handler = new ErrorHandler(formEl);
        handler.showFormError("Form failed");
        const banner = formEl.querySelector(".form-error-banner")!;
        expect(banner.textContent).toBe("Form failed");

        handler.clearFormError();
        expect(banner.textContent).toBe("");
    });
});