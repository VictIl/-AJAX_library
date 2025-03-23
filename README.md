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
  