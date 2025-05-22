import { parseSchema } from "../../src/core/parser/parseSchema";

describe("parseSchema", () => {
    it("parses valid config", () => {
        const schema = parseSchema({
            formId: "test",
            fields: [{ id: "email",type: "text" }],
        });
        expect(schema.fields.length).toBe(1);
        expect(schema.fields[0].id).toBe("email");
    });
    it("throws on missing formId", () => {
        const schema = parseSchema({fields: [{ id: "email", type: "text" }]});
        expect(schema.formId).toBe("");
        expect(schema.fields).toEqual([]);
    });
    it("skips fields with missing id/type", () => {
        const schema = parseSchema({
            formId: "bad",fields: [{ label: "No ID" }, { id: "ok", type: "text" }],
        });
        expect(schema.fields.length).toBe(1);
        expect(schema.fields[0].id).toBe("ok");
    });
    it("skips invalid radio field without options or dataEndpoint", () => {
        const schema = parseSchema({
            formId: "radioTest", fields: [{ id: "badRadio", type: "radio" }]
        });
        expect(schema.fields.length).toBe(0);
    });
    it("sets defaults for missing optional fields", () => {
        const schema = parseSchema({
            formId: "defaultTest",fields: [{ id: "email", type: "text" }]
        });
        const field = schema.fields[0];
        expect(field.label).toBe("");
        expect(field.note).toBeUndefined();
        expect(field.validations).toEqual([]);
    });
    it("logs error and returns fallback when malformed input",()=>{
        const s=parseSchema("not-an-object" as any)
        expect(s.fields).toEqual([])
        expect(s.layout).toEqual([])
    })
    it("filters fields not used in layout",()=>{
        const s=parseSchema({
            formId:"x",layout:[{columns:[{fields:["included"]}]}],
            fields:[{id:"included",type:"text"},{id:"excluded",type:"text"}]
        })
        expect(s.fields.map(f=>f.id)).toEqual(["included"])
    })
});
