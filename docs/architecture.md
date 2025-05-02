# 📐 Architecture Diagram

```mermaid
classDiagram
    class FormLibrary {
        +init()
        +generateForm()
        +submitForm()
    }

    class FormGenerator {
        -parsedSchema
        +generate()
        +triggerSubmit()
    }

    FormLibrary --> FormGenerator
    FormGenerator --> LayoutRenderer
    FormGenerator --> StateManager
    StateManager --> StateRepository
