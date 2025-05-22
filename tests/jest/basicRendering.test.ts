import { createSubmitButton, createFieldElement } from "../../src/core/engine/renderEngine";
import { FormGenerator } from "../../src/core/engine/formGenerator";
import {parseSchema} from "../../src/core/parser/parseSchema";
import {LayoutRenderer} from "../../src/core/engine/layoutEngine";
import {ErrorHandler} from "../../src/formProcessing/errorHandler";

describe("renderEngine",()=>{
    let formEl: HTMLFormElement;

    beforeEach(() => {
        document.body.innerHTML="";
        if (typeof global.crypto==="undefined") {(global as any).crypto = {};}
        Object.defineProperty(global.crypto, "randomUUID", {
            value: () => "mocked-uuid", configurable: true
        });
    });
    it("creates submit button with custom label",()=>{
        const btn=createSubmitButton({buttonLabels:{submit:"go"}},"test");
        expect(btn.innerText).toBe("go");
        expect(btn.id).toBe("submit-btn-test");
    });
    it("renders image field with preview container",() => {
        const schema = {
            formId: "img-test",
            fields: [{ id: "imgField", type: "image", options: ["multiple"] }],
            formOptions: {}
        };
        const data={};
        const g = new FormGenerator(parseSchema(schema), data);
        const el = g.generate();
        const input=el.querySelector("input#imgField") as HTMLInputElement;
        const preview =el.querySelector("#preview-imgField");

        expect(input).toBeTruthy();
        expect(input.type).toBe("file");
        expect(input.accept).toBe("image/*");
        expect(input.hasAttribute("multiple")).toBe(true);
        expect(preview).toBeTruthy();
        expect(preview?.classList.contains("image-preview-container")).toBe(true);
    });

    it("renders password field with toggle",()=>{
        const field=createFieldElement({id:"pass",type:"password",label:"Pass"});
        const toggle=field.querySelector(".eye-toggle");
        expect(toggle).toBeTruthy();
    });
    it("renders select with options",()=>{
        const schema={formId:"select-test",formOptions:{},
            fields:[{id:"country",type:"select",label:"country",options:["A","B"]}]};
        const data={};
        const g=new FormGenerator(schema,data);
        const el=g.generate();
        const select=el.querySelector("select#country");
        expect(select?.children.length).toBe(2);
    });
    it("clicking next validates step and moves forward", async () => {
        document.body.innerHTML = "";
        formEl = document.createElement("form");
        formEl.id = "test-form";
        document.body.appendChild(formEl);
        const schema = parseSchema({
            formId:"test-form",
            layout:[
                {type: "section", title:"A", columns:[{fields: ["x"]}]},
                {type:"section", title:"B", columns: [{fields: ["y"]}]}],
            fields: [
                {id:"x", type:"text", validations: [{rule: "required"}]},
                {id:"y", type:"text"}
            ], formOptions:{useSteps: true, showProgressBar: true}
        });
        const inputX = document.createElement("input");
        inputX.id = "x";
        inputX.value ="valid";
        document.body.appendChild(inputX);
        const errorX= document.createElement("div");
        errorX.id ="error-x";
        document.body.appendChild(errorX);

        const inputY =document.createElement("input");
        inputY.id = "y";
        document.body.appendChild(inputY);
        const errorY =document.createElement("div");
        errorY.id = "error-y";
        document.body.appendChild(errorY);
        const renderer = new LayoutRenderer(schema.layout, formEl, schema.formOptions, schema.fields, new ErrorHandler(formEl));
        renderer["renderStepLayout"]();
        const nextBtn = formEl.querySelector(".step-next-button") as HTMLButtonElement;
        expect(nextBtn).toBeTruthy();
        nextBtn.click();

        await new Promise(r => setTimeout(r, 10));
        const step1 = formEl.querySelector('[data-step-index="0"]') as HTMLElement;
        const step2 = formEl.querySelector('[data-step-index="1"]') as HTMLElement;
        expect(step1.style.display).toBe("none");
        expect(step2.style.display).toBe("block");
    });
    it("renders radio inputs with correct labels and values", () => {
        const fieldDef = {
            id: "gender", type: "radio", label: "Gender",
            options: ["Male", "Female", "Other"]
        };

        const fieldContainer = createFieldElement(fieldDef);
        const wrapper = fieldContainer.querySelector(".radio-wrapper") as HTMLDivElement;
        const radios =wrapper.querySelectorAll('input[type="radio"]');
        expect(wrapper).toBeTruthy();
        expect(radios.length).toBe(3);

        const labels =wrapper.querySelectorAll("label.radio-option");
        expect(labels.length).toBe(3);
        expect((radios[0] as HTMLInputElement).value).toBe("Male");
        expect((radios[1] as HTMLInputElement).value).toBe("Female");
        expect((radios[2] as HTMLInputElement).value).toBe("Other");
        labels.forEach((label, i) => {
            expect(label.textContent?.includes(fieldDef.options[i])).toBe(true);
        });
    });

    afterEach(()=>{document.body.innerHTML=""})
});