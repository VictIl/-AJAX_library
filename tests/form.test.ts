// tests/form.test.ts
import { Form } from '../src/form';

test('Form initializes fields correctly', () => {
  const form = new Form({
    fields: [{ id: 'email', label: 'Email', type: 'string' }],
  });
  expect(form.getFields().length).toBe(1);
});

test('Field values update correctly', () => {
  const form = new Form({
    fields: [{ id: 'email', label: 'Email', type: 'string' }],
  });
  form.updateFieldValue('email', 'test@example.com');
  expect(form.getFields()[0].value).toBe('test@example.com');
});
