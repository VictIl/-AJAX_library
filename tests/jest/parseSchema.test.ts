import { parseSchema } from "../../src/core/schemaParser/parseSchema";

describe("parseSchema", () => {
    it("parses valid config", () => {
        const schema = parseSchema({
            formId: "test",
            fields: [{ id: "email", type: "text" }],
        });

        expect(schema.fields.length).toBe(1);
        expect(schema.fields[0].id).toBe("email");
        expect(schema.fields[0].isVisible).toBe(true);
    });

    it("skips fields with missing id/type", () => {
        const schema = parseSchema({
            formId: "bad",
            fields: [{ label: "No ID" }, { id: "ok", type: "text" }],
        });

        expect(schema.fields.length).toBe(1);
        expect(schema.fields[0].id).toBe("ok");
    });
});
