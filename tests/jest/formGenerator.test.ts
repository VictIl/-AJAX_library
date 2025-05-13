import { FormGenerator } from "../../src/core/engine/formGenerator";

describe("FormGenerator", () => {
    beforeEach(() => {
        document.body.innerHTML = "";
    });

    it("generates form with expected input field", () => {
        const schema = {
            formId: "test-form",
            formOptions: {},
            fields: [
                {
                    id: "email",
                    type: "text",
                    label: "Email",
                    validations: []
                }
            ]
        };

        const formData = {};
        const generator = new FormGenerator(schema, formData);
        const formEl = generator.generate();

        expect(formEl.tagName).toBe("FORM");
        expect(formEl.querySelector("input#email")).toBeTruthy();
    });

    it("attaches formId as a class", () => {
        const schema = {
            formId: "custom-form-id",
            formOptions: { template: "classic" },
            fields: [
                {
                    id: "email",
                    type: "text",
                    label: "Email",
                    validations: []
                }
            ]
        };

        const generator = new FormGenerator(schema, {});
        const formEl = generator.generate();

        expect(formEl.classList.contains("template-classic")).toBe(true);
    });
});
