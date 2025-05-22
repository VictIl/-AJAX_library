import { FormGenerator } from "../../src/core/engine/formGenerator";
import {parseSchema} from "../../src/core/parser/parseSchema";

describe("FormGenerator", () => {
    let formEl:HTMLFormElement;
    let formData:any;
    beforeEach(() => {
        document.body.innerHTML = "";
        if (typeof global.crypto === "undefined") {
            (global as any).crypto={};
        }

        Object.defineProperty(global.crypto, "randomUUID", {
            value: () => "mocked-uuid",
            configurable: true
        });
        document.body.innerHTML="";
        formData={x:"hello"};
        const parsed=parseSchema({
            formId:"submit-test",
            fields:[{id:"x",type:"text",validations:[{rule:"required"}]}],
            formOptions:{messageOnSubmit:"Thanks!",clearOnSubmit:true}
        });
        const generator=new FormGenerator(parsed,formData);
        formEl=generator.generate() as HTMLFormElement;
        document.body.appendChild(formEl);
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
    it("block submission if field invalid",async()=>{
        const input=formEl.querySelector("#x") as HTMLInputElement;
        input.value="";
        input.dispatchEvent(new Event("input",{bubbles:true}));
        const spy=jest.fn();
        formEl.addEventListener("formSubmitted",spy);
        const btn=formEl.querySelector("button[type='submit']") as HTMLButtonElement;
        btn.click();
        await new Promise(r=>setTimeout(r));
        expect(spy).not.toHaveBeenCalled();
        expect(input.classList.contains("invalid")).toBe(true);
    });
    it("attach formId as a class", () => {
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
    it("initialize checkbox field with default unchecked state", () => {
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
    it("render flat layout when no useSteps",()=>{
        const schema={
            formId:"layout-flat",
            layout:[{type:"section",columns:[{fields:["f1"]}]}],
            fields:[{id:"f1",type:"text"}],
            formOptions:{useSteps:false}
        };
        const data={};
        const parsedSchema= parseSchema(schema);
        const g=new FormGenerator(parsedSchema,data);
        const el=g.generate();
        const wrapper=el.querySelector("#container-f1");
        expect(wrapper).toBeTruthy();
    });

    it("renders step layout with progress",()=>{
        const schema={
            formId:"layout-step",
            layout:[
                {type:"section",title:"A",columns:[{fields:["x"]}]},
                {type:"section",title:"B",columns:[{fields:["y"]}]}
            ],
            fields:[{id:"x",type:"text"},{id:"y",type:"text"}],
            formOptions:{useSteps:true,showProgressBar:true}
        };
        const data={};
        const parsedSchema= parseSchema(schema);
        const g=new FormGenerator(parsedSchema,data);
        const el=g.generate();
        const step1=el.querySelector('[data-step-index="0"]') as HTMLElement;
        const step2=el.querySelector('[data-step-index="1"]') as HTMLElement;
        expect(step1).toBeTruthy();
        expect(step2).toBeTruthy();
        expect(step1.style.display).not.toBe("none");
        expect(step2.style.display==="none").toBe(true);
        const circles=el.querySelectorAll(".progress-step");
        expect(circles.length).toBe(2);
    });
    it("adds submit btn with label and triggers submit",()=>{
        const schema={
            formId:"sub-trigger",
            fields:[{id:"x",type:"text"}],
            formOptions:{buttonLabels:{submit:"Send"}}
        }
        const formData:any={}
        const g=new FormGenerator(parseSchema(schema),formData)
        const el=g.generate()
        const btn=el.querySelector("button[type='submit']") as HTMLButtonElement
        expect(btn).toBeTruthy()

        const handler=jest.fn()
        el.addEventListener("formSubmitted",handler)
        btn?.click()
        setTimeout(()=>{expect(handler).toHaveBeenCalled()},10)
    });
    it("clears field values on resetForm",()=>{
        const schema={
            formId:"reset-test",
            fields:[{id:"t",type:"text"}]
        }
        const data={t:"hello"}
        const g=new FormGenerator(parseSchema(schema),data)
        const el=g.generate()
        const input=el.querySelector("#t") as HTMLInputElement
        input.value="changed"
        data.t="changed"
        g.resetForm()
        expect(input.value).toBe("")
        expect(data.t).toBe("")
    })

    it("falls back to flat layout if none provided",()=>{
        const schema={
            formId:"no-layout",
            fields:[{id:"a",type:"text"}],
            formOptions:{useSteps:true}
        }
        const g=new FormGenerator(parseSchema(schema),{})
        const el=g.generate()
        const el2=el.querySelector("#container-a")
        expect(el2).toBeTruthy()
    })
    it("adds and handles global keyboard navigation",()=>{
        const schema={
            formId:"key-nav",
            fields:[
                {id:"first",type:"text"},
                {id:"second",type:"text"}
            ]
        }
        const data={}
        const g=new FormGenerator(parseSchema(schema),data)
        const el=g.generate()
        const inputs=el.querySelectorAll("input")
        document.body.appendChild(el)

        inputs[0].focus()
        const down=new KeyboardEvent("keydown",{key:"ArrowDown",bubbles:true})
        inputs[0].dispatchEvent(down)
        expect(document.activeElement).toBe(inputs[1])
    });

    it("calls onFieldChange when value updates",()=>{
        const onChange=jest.fn()
        const schema={formId:"change",fields:[{id:"a",type:"text"}]}
        const data={}
        const g=new FormGenerator(parseSchema(schema),data,{onFieldChange:onChange})
        const el=g.generate()
        const input=el.querySelector("#a") as HTMLInputElement
        input.value="yo"
        input.dispatchEvent(new Event("input",{bubbles:true}))
        expect(onChange).toHaveBeenCalled()
    })
    it("restores and tracks image field via getImages", () => {
        const schema = {
            formId: "img-form",
            fields: [{ id:"pic",type: "image"}]
        };
        const data:any={};
        const g=new FormGenerator(parseSchema(schema),data);
        const el=g.generate();
        const input=el.querySelector("#pic") as any;
        input.getImages=()=>["img1","img2"];
        input._onChange();
        expect(data.pic).toEqual(["img1","img2"]);
    });
    it("shows success banner with messageOnSubmit", async () => {
        const input = formEl.querySelector("#x") as HTMLInputElement;
        input.value = "hello";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        const btn = formEl.querySelector("button[type='submit']") as HTMLButtonElement;
        btn.click();

        await new Promise((r) => setTimeout(r));
        const banner = formEl.querySelector(".form-banner") as HTMLElement;
        expect(banner).toBeTruthy();
        expect(banner.textContent).toContain("Thanks!");
        expect(banner.classList.contains("visible")).toBe(true);
        expect(banner.classList.contains("success")).toBe(true);
    });

});