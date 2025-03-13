// import { FormConfig, FieldConfig } from '../types';
//
// export class ConfigurationParser {
//   private config: FormConfig;
//
//   constructor(config: FormConfig) {
//     this.config = config;
//   }
//
//   public parse(): FieldConfig[] {
//     // For simplicity, return the fields as-is
//     return this.config.fields;
//   }
//
//   public getConditionalFields(condition: string): FieldConfig[] {
//     return this.config.conditionalFields?.[condition] || [];
//   }
// }