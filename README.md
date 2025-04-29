# AJAX Form Generation Library

A lightweight, modular, and extensible form rendering library for dynamic form generation using JSON schemas and real-time AJAX updates.

---

## Getting Started

```ts
import { FormLibrary } from "dynamic-form-library";

// Optional: initialize with global config
FormLibrary.init({
  loggingEnabled: true,
  developerErrorCallback: (err) => console.warn("Dev caught:", err.message),
  stateRepository: new FormLibrary.DefaultLocalRepository()
});

// Parse your JSON schema
const parsedSchema = FormLibrary.parseSchema(formSchema);

// Render the form
const form = FormLibrary.generateForm(parsedSchema, {});
document.body.appendChild(form);
```

---

## React Usage

```tsx
import { useFormGenerator } from "dynamic-form-library/react";

const { ref, formData, isValid } = useFormGenerator({
  schema: yourSchema,
  initOptions: { loggingEnabled: true },
  onSubmit: (data) => console.log("Submitted:", data),
});
```
Mount:
```tsx
<div ref={ref}></div>
```

You may optionally control form state externally:
```tsx
const [formData, setFormData] = useState({});
const { ref } = useFormGenerator({ schema, externalState: [formData, setFormData] });
```

---

## mountForm for Vanilla / Vue / Angular

```ts
import { mountForm } from "dynamic-form-library";

mountForm("form-container", schema, {}, {
  loggingEnabled: true
});
```
If `formOptions.submitUrl` is defined, submission is automatic via `FormLibrary.submitForm()`.

---

## Schema Format

All fields defined in `fields` but not included in layout will not render.

```ts
interface LayoutBlock {
  type: "section";
  title?: string;
  columns: { fields: string[] }[];
}

interface ParsedSchema {
  layout?: LayoutBlock[];
  fields: FieldDefinition[];
  formId?: string;
  formOptions?: {
    useSteps?: boolean;
    showProgressBar?: boolean;
    submitUrl?: string;
    template?: string;
  }
}
```

---

## Features Overview

| Feature                  | React (`useFormGenerator`)                   | Vanilla/Vue/Angular (`mountForm`)                         |
|--------------------------|----------------------------------------------|-----------------------------------------------------------|
| Schema-based auto-submit | via `formOptions.submitUrl`                  | via `formOptions.submitUrl`                               |
| Manual submit            | via `onSubmit` or `FormLibrary.submitForm()` | via `formSubmitted` listener + `FormLibrary.submitForm()` |
| State sync               | with `externalState`                         | Manual only                                               |
| CSRF protection          | Automatically included from meta/cookie      | Same                                                      |
| Advanced control         | Access to `FormLibrary` and helpers          | Same                                                      |

---

## Layout & Multi-Step Support

- Enable `formOptions.useSteps = true` to separate layout sections into steps.
- Add `formOptions.showProgressBar = true` for a visual step tracker.

---

## Templates & Theming

Specify `formOptions.template` to change style:
- "default"
- "minimalistic"
- "classic"

Override built-in templates by importing your own CSS.

---

## AJAX-Powered Fields (Select / Radio / Autocomplete)

Use `dataEndpoint` and `dependsOn`:

```json
{
  "id": "city",
  "type": "select",
  "dependsOn": "country",
  "dataEndpoint": "/api/cities?country={{value}}"
}
```

For autocomplete:
```json
{
  "id": "tour",
  "type": "autocomplete",
  "dependsOn": "city",
  "dataEndpoint": "/api/autocomplete?city={{parentValue}}&q={{value}}"
}
```

### Security:
- CSRF tokens are sent via `X-CSRF-Token` header.
- Tokens must be provided as `<meta name="csrf-token">` or `XSRF-TOKEN` cookie.

---

## Validation & Extensibility

Built-in rules: `required`, `email`, `minLength`, `regex`, etc.

Register your own:
```ts
import { registerValidationRule } from "dynamic-form-library";

registerValidationRule("mustBeCool", (value) => ({
  valid: value === "cool",
  errorMessage: "You must be cool"
}));
```

- Rules must be registered **before** calling `parseSchema()` or `generateForm()`.
- Global rule registry is shared across all forms.

---

## Reusability

- Multiple form instances are fully supported.
- Each form tracks its own state and validation.
- Auto-state persistence is tied to unique `formId`.

---

## Tips

- Always define a unique `formId` to persist and restore form state.
- Use `mustBeFromOptions` in `validations` to enforce selected values for autocomplete.
- Use `Logger` for form lifecycle debugging via `FormLibrary.config.developerErrorCallback`.

---

## Required Styles

You must import the default styles for the layout to work:
```ts
import "dynamic-form-library/public/library.css";
import "dynamic-form-library/public/template-classic.css";
```

---