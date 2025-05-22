# AJAX-Based Form Generation Library

This is the core repository for the AJAX-based form generation library. 
It provides instructions for viewing documentation, working with demo and running project tests.

**Detailed library usage** is located on the [`bare-library` branch](https://gitlab.fel.cvut.cz/ilienvik/ajax_library/-/blob/bare-library/README.md?ref_type=heads).

---

## TypeDoc

After installing, you can inspect methods and classes included in the `/docs` folder by running:
```bash
npx serve docs
```

---

## How to build and pack the library

Run the following commands to prepare the package:

```bash
npm install
npm run build
npm pack
```

This will generate a `.tgz` file such as `dynamic-form-library-x.y.z.tgz`.

---

## Using the library in the Demo App

To test the packaged library in the demo app:

1. Navigate to the demo app folder.
2. Install the library using the tarball file:
```bash
npm install ../dynamic-form-library/dynamic-form-library-1.0.0.tgz
```
3. Start the app as per demo instructions.

Demo App Repository: [Demo App GitLab](https://gitlab.fel.cvut.cz/ilienvik/reacttourdemo)

---

## Running Tests

To run tests:

```bash
npm run test:unit
npm run start 
npm run test:e2e
```
---