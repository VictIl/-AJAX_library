# AJAX_library

## Getting started 
import library

## Schema format

```
interface LayoutBlock { 
type: "section";
title?: string;
columns: {
fields: string[];
}[];
}

interface ExtendedParsedSchema {
layout?: LayoutBlock[];
fields: FieldDefinition[];
formId?: string;
saveState?: boolean; // Optional override (default: true)
}
```
## Layout
To create a form that separates steps by topics visually, in FormOptions set steps to true.
Every section in layout will be treated as a separate step.

### Templates
 Template can be specified as option in layout.
 Chosen from following list:
 
### Rules and recommendations
always provide formId if you want to take control of submit button that is created within the library