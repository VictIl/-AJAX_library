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
    it("returns error for unknown rule", () => {
        const mockErrorHandler = {reportDevError: jest.fn()};
        const result = validateField({
            id: "username", type: "text", value: "",
            validations: [{ rule: "nonexistentRule" }]
        }, mockErrorHandler as any);

        expect(result.valid).toBe(false);
        expect(result.errorMessage).toContain("Unknown validation rule");
        expect(mockErrorHandler.reportDevError).toHaveBeenCalled();
    });
    it("skips validation for hidden fields", () => {
        jest.spyOn(document, "getElementById").mockImplementation((id) => {
            const div = document.createElement("div");
            div.id = id!;
            div.style.display = "none";
            return div;
        });

        const result = validateField({
            id: "bio", type: "text", value: "ignored",
            validations: [{ rule: "required" }]
        });
        expect(result.valid).toBe(true);
        expect(result.errorMessage).toBeUndefined();
    });
});
