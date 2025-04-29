import { validateField } from "../../src/formProcessing/validationEngine";
import { registerValidationRule } from "../../src/repositories/validationRuleRepository";

describe("validateField (with DOM mocking)", () => {
    beforeAll(() => {
        jest.spyOn(document, "getElementById").mockImplementation((id) => {
            const div = document.createElement("div");
            div.style.display = "block";
            return div;
        });
    });

    it("passes validation", () => {
        const result = validateField({
            id: "bio",
            type: "text",
            value: "helloworld",
            validations: [{ rule: "minLength", value: { length: 3 } }],
        });

     //   expect(result.valid).toBe(true);
        expect(result.errorMessage).toBeUndefined();
    });

    it("fails validation with error message", () => {
        const result = validateField({
            id: "bio",
            type: "text",
            value: "no",
            validations: [{ rule: "minLength", value: { length: 5 } }],
        });

        expect(result.valid).toBe(false);
        expect(result.errorMessage).toContain("at least 5 characters");
    });
});
