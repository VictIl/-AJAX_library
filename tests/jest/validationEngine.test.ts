import { validateField, validateFieldsInStep} from "../../src/formProcessing/validationEngine";
import {getValidationRule, registerValidationRule, ValidationRuleFunction} from "../../src/repositories/validationRuleRepository";
import {ErrorHandler} from "../../src/formProcessing/errorHandler";
import {FieldDefinition} from "../../src/types";

describe("validateField (with DOM mocking)", () => {
    let input: HTMLInputElement;
    beforeAll(() => {
        jest.spyOn(document, "getElementById").mockImplementation((id) => {
            const div = document.createElement("div");
            div.style.display = "block";
            return div;
        });

    });
    it("validates fields in step container",async()=>{
        const form=document.createElement("form")
        const input=document.createElement("input")
        input.id="fname"
        form.appendChild(input)
        const error=document.createElement("div")
        error.id="error-fname"
        form.appendChild(error)

        const container=document.createElement("div")
        container.appendChild(input)

        document.body.appendChild(form)
        const defs=[{id:"fname",type:"text",value:"",validations:[{rule:"required"}]}]
        const handler=new ErrorHandler(form)
        const result=await validateFieldsInStep(container,defs,handler,"x")
        expect(result).toBe(false)
        expect(error.innerText).toContain("required")
    });
    it("passes validation", () => {
        const result = validateField({
            id: "bio",
            type: "text",
            value: "helloworld",
            validations: [{ rule: "minLength", value: { length: 3 } }],
        });
        expect(result.errorMessage).toBeUndefined();
    });
    it("registers and retrieves a custom rule", () => {
        const mockRule: ValidationRuleFunction = (val) => ({
            valid: val === "pass", errorMessage: "Must be 'pass'"});
        registerValidationRule("customTestRule", mockRule);
        const retrieved = getValidationRule("customTestRule");
        expect(retrieved).toBeDefined();
        expect(retrieved!("fail").valid).toBe(false);
        expect(retrieved!("pass").valid).toBe(true);
    });
    it("fails validation with error message", () => {
        const result = validateField({
            id: "bio",
            type: "text",
            value: "no",validations: [{ rule: "minLength", value: { length: 5 } }],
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
            id: "bio", type: "text", value: "ignored",validations: [{ rule: "required" }]
        });
        expect(result.valid).toBe(true);
        expect(result.errorMessage).toBeUndefined();
    });
    it("validates dateBefore correctly", () => {
        const rule = getValidationRule("dateBefore")!;
        const result = rule("2023-01-01", "2024-01-01");
        expect(result.valid).toBe(true);
        const fail = rule("2025-01-01", "2024-01-01");
        expect(fail.valid).toBe(false);
        expect(fail.errorMessage).toContain("Date must be before");
    });
    it("validates dateAfter correctly", () => {
        const rule = getValidationRule("dateAfter")!;
        const result = rule("2025-01-01", "2024-01-01");
        expect(result.valid).toBe(true);
        const fail = rule("2023-01-01", "2024-01-01");
        expect(fail.valid).toBe(false);
        expect(fail.errorMessage).toContain("Date must be after");
    });
    it("validates noPast", () => {
        const rule = getValidationRule("noPast")!;
        const futureDate = new Date(Date.now() + 86400000).toISOString().split("T")[0];
        const pastDate = new Date(Date.now() - 86400000).toISOString().split("T")[0];
        expect(rule(futureDate).valid).toBe(true);
        expect(rule(pastDate).valid).toBe(false);
    });
    it("fails if password has no uppercase", () => {
        const rule = getValidationRule("strongPassword");
        const result = rule!("password1");
        expect(result.valid).toBe(false);
        expect(result.errorMessage).toContain("upper");
    });
    it("returns invalid if value is not in the dropdown options", () => {
        const rule=getValidationRule("mustBeFromOptions");
        const dropdown=document.createElement("div");
        dropdown.className="custom-dropdown";
        dropdown.dataset.for="country";
        const opt=document.createElement("div");
        opt.dataset.value = "France";
        dropdown.appendChild(opt);
        document.body.appendChild(dropdown);
        const result = rule!("Germany", undefined, {
            id: "country", type: "autocomplete"} as FieldDefinition);
        expect(result.valid).toBe(false);
        expect(result.errorMessage).toBe("Please choose a valid option from the list.");
    });
    it("triggers async validation if sync passes", async () => {
        const mockPromise = Promise.resolve(true);
        const asyncList: Promise<boolean>[] = [];

        const field: FieldDefinition = {
            id: "email",
            type: "text",
            value: "test@example.com",
            asyncValidationEndpoint: "/mock/endpoint",
            validations: [],
        };
        jest.spyOn(document, "getElementById").mockReturnValue(document.createElement("div"));
        const result =validateField(field, undefined, "form1", asyncList);
        expect(result.valid).toBe(true);
        expect(asyncList.length).toBe(1);
    });
    it("validates regex rule correctly", () => {
        const rule = getValidationRule("regex")!;
        const pass =rule("abc123",{ pattern: "^[a-z]+\\d+$" });
        const fail = rule("123abc", { pattern: "^[a-z]+\\d+$" });
        expect(pass.valid).toBe(true);
        expect(fail.valid).toBe(false);
        expect(fail.errorMessage).toContain("pattern");
    });
    it("validates maxLength rule correctly", () => {
        const rule = getValidationRule("maxLength")!;
        const pass = rule("abc", { length: 10 });
        expect(pass.valid).toBe(true);
        const fail =rule("abvsvgdhcbj", { length: 5 });
        expect(fail.valid).toBe(false);
        expect(fail.errorMessage).toContain("5");
    });
    it("validates dateAfterField against another input", () => {
        document.body.innerHTML = "";
        const form =document.createElement("form");
        form.id = "my-form";
        document.body.appendChild(form);
        const other =document.createElement("input");
        other.id = "start";
        other.value = "2024-01-01";
        form.appendChild(other);
        const rule = getValidationRule("dateAfterField")!;
        const valid =rule("2025-07-01", "start");
        expect(valid.valid).toBe(true);
        const invalid = rule("2023-01-01", "start");
        expect(invalid.valid).toBe(false);
        expect(invalid.errorMessage).toContain("End date");
    });


});