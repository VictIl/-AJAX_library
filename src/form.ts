// import { FieldConfig, FormConfig } from './types';
//
// export class Form {
//   private fields: FieldConfig[];
//
//   constructor(config: FormConfig) {
//     this.fields = config.fields.map((field) => ({ ...field, value: '' }));
//   }
//
//   updateFieldValue(id: string, value: string): void {
//     const field = this.fields.find((field) => field.id === id);
//     if (field) {
//       field.value = value;
//     }
//   }
//
//   getFields(): FieldConfig[] {
//     return this.fields;
//   }
// }
