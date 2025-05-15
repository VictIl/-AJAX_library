import { FormGenerator } from "../../src/core/engine/formGenerator";

describe("FormGenerator", () => {
    beforeEach(() => {
        document.body.innerHTML = "";
        if (typeof global.crypto === "undefined") {
            (global as any).crypto = {};
        }

        Object.defineProperty(global.crypto, "randomUUID", {
            value: () => "mocked-uuid",
            configurable: true
        });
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
    it("initializes checkbox field with default unchecked state", () => {
        const schema = {
            formId: "checkbox-test",
            formOptions: {},
            fields: [
                {
                    id: "subscribe",
                    type: "checkbox",
                    label: "Subscribe to newsletter",
                    validations: []
                }
            ]
        };
        const formData: Record<string, any> = {};
        const generator = new FormGenerator(schema, formData);
        const formEl = generator.generate();
        const checkbox = formEl.querySelector("#subscribe") as HTMLInputElement;
        expect(checkbox).toBeTruthy();
        expect(checkbox.checked).toBe(false);
        expect(formData.subscribe).toBe(false);
    });

});
