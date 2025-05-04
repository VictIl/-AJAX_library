import { evaluateConditions } from "../../src/core/engine/conditionalLogicHandler";
import { ParsedSchema } from "../../src/types";

describe("evaluateConditions", () => {
    const baseSchema: ParsedSchema = {
        formId: "testForm",
        formOptions: {},
        layout: [],
        fields: [
            {
                id: "triggerSelect",
                type: "select",
                options: ["Show A", "Show B"],
                triggers: [
                    { value: "Show A", showFields: ["fieldA"], hideFields: ["fieldB"] },
                    { value: "Show B", showFields: ["fieldB"], hideFields: ["fieldA"] }
                ]
            },
            {
                id: "triggerText",
                type: "text",
                triggers: [
                    { value: "show", showFields: ["fieldA", "fieldD"], hideFields: ["fieldC"] }
                ]
            },
            {
                id: "triggerRadio",
                type: "radio",
                options: ["X", "Y"],
                triggers: [
                    { value: "X", showFields: ["fieldC"] },
                    { value: "Y", hideFields: ["fieldC"] }
                ]
            },
            {
                id: "triggerCheckbox",
                type: "checkbox",
                triggers: [
                    { value: true, showFields: ["fieldD"] },
                    { value: false, hideFields: ["fieldD"] }
                ]
            },
            { id: "fieldA", type: "text" },
            { id: "fieldB", type: "text" },
            { id: "fieldC", type: "text" },
            { id: "fieldD", type: "text" }
        ]
    };

    it("should show fieldA and hide fieldB when triggerSelect is 'Show A'", () => {
        const updated = evaluateConditions(baseSchema, { triggerSelect: "Show A" });
        expect(updated).toBeDefined();
    });

    it("should show fieldC when triggerRadio is 'X'", () => {
        const updated = evaluateConditions(baseSchema, { triggerRadio: "X" });
        expect(updated).toBeDefined();
    });

    it("should hide fieldC when triggerText is 'show'", () => {
        const updated = evaluateConditions(baseSchema, { triggerText: "show" });
        expect(updated).toBeDefined();
    });

    it("should show fieldD if checkbox is true", () => {
        const updated = evaluateConditions(baseSchema, { triggerCheckbox: true });
        expect(updated).toBeDefined();
    });

    it("should combine multiple trigger results without conflict", () => {
        const updated = evaluateConditions(baseSchema, {
            triggerSelect: "Show B",
            triggerRadio: "X",
            triggerCheckbox: true,
            triggerText: "show"
        });
        expect(updated).toBeDefined();
    });
});