# AJAX Form Generation Library

A lightweight, modular, and extensible library for dynamic form generation using JSON schemas and real-time AJAX updates.

Source code: [AJAX Form Generation Library on GitLab](https://gitlab.fel.cvut.cz/ilienvik/ajax_library)

---
## Contents

- [React Usage](#react-usage)
- [Universal Usage: mountForm (Vanilla / Vue / Angular)](#universal-usage-mountform-vanilla--vue--angular)
- [Manual Control](#manual-control)
- [Templates & Theming](#templates--theming)
- [Schema Structure](#schema-structure)
- [Field Definition](#field-definition)
- [Types That Can Be Defined in Schema](#types-that-can-be-defined-in-schema)
- [Conditional triggers](#conditional-triggers)
- [AJAX-Powered Fields (Select / Radio / Autocomplete)](#ajax-powered-fields-select--radio--autocomplete)
  - [Dependent Select & Radio](#dependent-select--radio)
  - [Autocomplete Fields](#autocomplete-fields)
- [Validation & Extensibility](#validation--extensibility)
- [Validation Rules Provided by Library](#validation-rules-provided-by-library)
- [Features Overview](#features-overview)
- [Logging & Debugging](#logging--debugging)
- [Reusability](#reusability)
- [Security](#security) 

---
## Getting Started 

## React Usage

```tsx
import { useState } from "react";
import { useFormGenerator } from "dynamic-form-library/react";
import "dynamic-form-library/styles/library.css";  

// Step 1: Set up external state (optional)
const [formData, setFormData] = useState<Record<string, unknown>>({});

// Step 2: Use the hook with full config
const { ref,  formData: data, isValid, getFieldValue } = useFormGenerator({
  schema: yourSchema, // Required JSON schema

  // Optional initialization (called once)
  initOptions: {
    loggingEnabled: true,
    forwardWarningsAsErrors: false, 
    developerErrorCallback: err => console.warn(err.message),
    stateRepository: new FormLibrary.DefaultLocalRepository()
  },

  // Optional external state control (2-way sync)
    externalState: [formData, setFormData],

  // Optional: Called when form is submitted and valid
    onSubmit: submittedData => {
        console.log("submit", submittedData);
    },

  // Optional: Called every time form values change
    onChange: updatedData => {
        console.log("change", updatedData);
    }
});

// Mount inside a div
<div ref={ref}></div>;
```
- JSON schema is the only required parameter.
- If `formOptions.submitUrl` is defined, submission is automatic via `FormLibrary.submitForm()`.
- If you also supply an onSubmit callback alongside submitUrl, both the auto-POST and your custom logic will run.
- If you choose to skip init Form library will be initialized automatically with parameters:
```ts
const defaultConfig = {
  loggingEnabled: false,
  forwardWarningsAsErrors: false,
  developerErrorCallback: (err: Error) =>
        console.warn("[FormLibrary] Default error handler:", err.message),
  stateRepository: new FormLibrary.DefaultLocalRepository() 
};
```
- If you don't want to save form state set `stateRepository: new FormLibrary.NoStateRepository()`.
---

## Universal Usage: mountForm (Vanilla / Vue / Angular)

```ts
import { mountForm, /* optionally */ FormLibrary } from "dynamic-form-library";
import "dynamic-form-library/styles/library.css";  

// Mounts the form into a container using the raw schema
mountForm(
        "form-container",      // Required: DOM ID or HTMLElement
        formSchema,            // Required: JSON schema (not parsed)
        {},                    // Optional: initial form data (e.g., prefill fields)
        {                      // Optional: init config for FormLibrary
          loggingEnabled: true,
          forwardWarningsAsErrors: true,
          developerErrorCallback: (e) => console.warn("Caught:", e.message),
          stateRepository: new FormLibrary.DefaultLocalRepository()
        }
);
```
- If you choose to skip init Form library will be initialized automatically with parameters:
```ts
const defaultConfig = {
  loggingEnabled: false,
  forwardWarningsAsErrors: false,
  developerErrorCallback: (err: Error) =>
        console.warn("[FormLibrary] Default error handler:", err.message),
  stateRepository: new FormLibrary.DefaultLocalRepository() 
};
```
- If you don't want to save form state set `stateRepository: new FormLibrary.NoStateRepository()`.
- If `formOptions.submitUrl` is defined, submission is automatic via `FormLibrary.submitForm()`.
- Works out-of-the-box in any framework with a DOM reference (e.g. Vue ref, Angular ViewChild).
---
### Manual Control
This method gives you low-level control and is useful when building your own wrapper 
or testing advanced behaviors.

```ts
import { FormLibrary } from "dynamic-form-library";
import "dynamic-form-library/styles/library.css";  

// Optional: initialize with global config
FormLibrary.init({
  loggingEnabled: true,
  developerErrorCallback: (err) => console.warn("Dev caught:", err.message),
  forwardWarningsAsErrors: false,
  stateRepository: new FormLibrary.DefaultLocalRepository()
});

// Parse your JSON schema
const parsedSchema = FormLibrary.parseSchema(formSchema);

// Render the form
const form = FormLibrary.generateForm(parsedSchema, {});
// Attach submit listener
form.addEventListener("formSubmitted", async (e) => {
    e.preventDefault();
    try { 
        const result = await FormLibrary.submitForm(form, "http://your-api/submit-link");
        console.log("Submission succeeded:", result);
    } catch (err) {
        console.warn("Manual submission error:", err);
    }
    
});

document.body.appendChild(form);
```
---
##  Templates & Theming

```ts
// Base stylesheet
import "dynamic-form-library/styles/library.css"; 
// Extra
import "dynamic-form-library/styles/minimalistic.css"; // black and white minimal template
import "dynamic-form-library/styles/classic.css"; // beige-toned, elegant template
```
  Specify `formOptions.template` to change style:
- "default"
- "minimalistic"
- "classic"

Override built-in templates by importing your own CSS.

## Schema Structure

```ts
schemaStructure={
  "formId": "string",  /* required */
  "fields": [          /* required */
    { /* see FieldDefinition below */ }
  ],
  "layout": [ // Optional layout configuration
    {
      "type": "section",
      "title": "string",                 // Optional
      "description":"string",             // Optional
      "columns": [
        { "fields": ["fieldId1", "fieldId2"] },
        { "fields": ["fieldId3"] }
      ]
    }
  ],
  "formOptions": {                        // Optional customizations
        "submitUrl": "string (optional)", // Auto-submits if defined
        "useSteps": true,                 // Renders layout sections as steps
        "showProgressBar": true,          // Enables progress indicator
        "template": "minimalistic | classic",
        "buttonLabels": {
              "next": "Next",
              "previous": "Back",
              "submit": "Submit"
         },
        "clearOnSubmit": true,            // Clears form state after successful submission
        "messageOnSubmit":"string"         // Shows when user submitted form
  }
}
```
- If layout is defined only fields included in layout[].columns[].fields will render.
- Enable `formOptions.useSteps = true` to separate layout sections into steps.
- Add `formOptions.showProgressBar = true` for a visual step tracker.
- [Important] You must import the default styles for the layout to work. [Templates & Theming](#-templates--theming)

## Field definition
```ts
field={
      "id": "string",                 // Required, must be unique
      "label": "string",              // Optional label text
      "type": "text | email | date | select | radio | image | password | checkbox | autocomplete | textarea | phone | number",
      "placeholder": "string",        // Optional hint text
      "accept": "string",             // File types allowed (e.g., "image/*")
      "options": ["Option 1", "Option 2" /* …or for image fields: "multiple" to allow multi-file upload */],
      "value": "any",                 // Default/pre-filled value
      "note": "string",               // Optional helper note
      "notePosition": "above | help-icon",
      "validations": [                // Optional
           { "rule": "required" },
           { "rule": "minLength", "value": { "length": 5 } }
      ],
      "triggers": [                     // Optional
           { "value": "yes", "show": ["fieldA"], "hide": ["fieldB"] }
      ],
      "dependsOn": "fieldId",         // Used for dynamic updates (e.g., country → city)
      "dataEndpoint": "/api/options", // AJAX-driven options (select, radio, autocomplete)
      "asyncValidationEndpoint": "/api/validate" // Optional server validation
}
```

### Types That Can Be Defined in Schema

Supported types include:
- text, textarea, email, number, date, select, radio, checkbox, image, password, autocomplete
--- 
## Conditional triggers
- triggers is an array of { value, showFields?, hideFields? } rules.
- When the field’s value matches value (or one of the value array), the listed showFields are shown and hideFields hidden.
- If no trigger matches, fallback logic will hide any showFields not claimed and show any hideFields not claimed, to avoid stale visibility.
---
--- 
## AJAX-Powered Fields (Select / Radio / Autocomplete)
You can wire any select, radio or autocomplete field to live data via AJAX. The library handles loading indicators, errors, and clean fallbacks for you.

### 1.Dependant fields
Load options whenever another field changes.

#### Dependent Select & Radio
```json
{
  "id": "city",
  "type": "select",
  "dependsOn": "country",
  "dataEndpoint": "/api/cities?country={{value}}"
}
```
-  dependsOn: the parent field ID.
-  `{{value}}` refers to the value of the field this one depends on (i.e., the `dependsOn` target).

####  Autocomplete Fields
For autocomplete combine parent-value + user input in your query:
```json
{
  "id": "tour",
  "type": "autocomplete",
  "dependsOn": "city",
  "dataEndpoint": "/api/autocomplete?city={{parentValue}}&q={{value}}"
}
```
- `{{parentValue}}` value of the dependsOn field (i.e. selected city).
- `{{value}}`  text the user has typed so far.

### 2. Stand‐Alone AJAX

####  Select, radio
Simply provide a link:
```json
{
  "id": "tour",
  "type": "select",   
  "dataEndpoint": "/api/autocomplete?tours"
}
```
####  Autocomplete Fields
```json
{
  "id": "tour",
  "type": "autocomplete", 
  "dataEndpoint": "/api/autocomplete?tour={{value}}"
}
```
- `{{value}}`: current input, gives your API full control.
- Use `mustBeFromOptions` in `validations` to enforce selected values for autocomplete.[Validation Rules](#validation-rules-provided-by-library)

- [Important] For safer usage you can also supply a static options array alongside dataEndpoint as a fallback.
- If the AJAX request fails or hasn't loaded yet, static options can be shown as a fallback.

---

## Validation & Extensibility

Register your own or replace existing ones:
```ts
import { registerValidationRule, modifyValidationRule } from "dynamic-form-library";

registerValidationRule("mustBeCool", (value) => ({
  valid: value === "cool",
  errorMessage: "You must be cool"
}));

modifyValidationRule("mustBeCool", (value) => {
  if (typeof value !== "string") {
    return { valid: false, errorMessage: "Card must be a string" };
  }
  if (!value.startsWith("4")) {
    return { valid: false, errorMessage: "Must start with 4 (Visa)" };
  }
  return { valid: true };
});
```

- [Important] Rules must be registered **before** calling generating form (using `mountForm()`/`useFormGenerator()`).
- Global rule registry is shared across all forms.

### Validation rules provided by library
| Rule Name           | Field Type          | Description                                                                           |
|---------------------|---------------------|---------------------------------------------------------------------------------------|
| `required`          | all                 | Ensures field is filled (text, checkbox, etc.)                                        |
| `email`             | email, text         | Validates common email format (`user@domain.com`)                                     |
| `regex`             | text, password      | Tests input against custom regex pattern                                              |
| `minLength`         | text, textarea      | Enforces minimum character count                                                      |
| `maxLength`         | text, textarea      | Limits maximum characters allowed                                                     |
| `strongPassword`    | password            | Must include uppercase, lowercase, number, 8+ characters                              |
| `noFuture`          | date                | Disallows selecting a future date                                                     |
| `noPast`            | date                | Disallows selecting a past date                                                       |
| `dateBefore`        | date                | Value must be before a specified date (string param)                                  |
| `dateAfter`         | date                | Value must be after a specified date (string param)                                   |
| `phoneNumber`       | phone, text         | Accepts only digits, 10–15 characters (after stripping symbols/spaces)                |
| `fileType`          | image (file upload) | Ensures uploaded files match allowed types (from `accept`)                            |
| `mustBeFromOptions` | autocomplete        | Value must match one of the dropdown entries rendered from AJAX                       |
| `numInRange`        | number              | Validates that the value is a number within a defined min/max range                   |
| `dateAfterField`    | date                | Ensures the selected date is **on or after** the value of another field (by field ID) |

- Having a validation rule, makes field required.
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
## Logging & Debugging
The library includes a centralized logging system for tracking internal activity and errors. Logs can be viewed in the console or handled via a custom `developerErrorCallback`.

### When is it useful?
- Use `Logger` for form‐lifecycle and AJAX‐flow debugging via your `developerErrorCallback`.
- Monitor self-registered validation rules or simply test out form.
- When `loggingEnabled` is true,  messages are saved to `localStorage`, so you can inspect them after a reload.

```ts
initOptions: {loggingEnabled: true};
```
- Associate each log message with a specific form instance via a **correlation ID**.

```ts
// access correlationId with mountForm
const formEl = mountForm(/*params*/);
console.log(formEl.dataset.correlationId);

// access correlationId with useFormGenerator
const { ref } = useFormGenerator(/*params*/);
console.log(ref.current?.querySelector('form')?.dataset.correlationId);

```
---

## Reusability

- Multiple form instances are fully supported.
- Each form tracks its own state and validation.
- Auto-state persistence is tied to unique `formId`.
---
 
### Security:
- CSRF tokens sent via `X-CSRF-Token` header.
- Must be present as `<meta name="csrf-token">` or `XSRF-TOKEN` cookie.
- Use `maxLength` for input limits.
- HTTPS is strongly recommended.
---

Thank you for using the AJAX Form Generation Library!