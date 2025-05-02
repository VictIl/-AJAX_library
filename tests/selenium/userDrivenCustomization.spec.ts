/// <reference types="@wdio/globals/types" />

describe('User-Driven Form Customization', () => {
    beforeEach(async () => {
        await browser.url('http://localhost:3000/testing_app/app.html');
    });


    it('renders visible field note above photos field', async () => {
        const note = await $('#container-photos .field-note');
        await expect(note).toExist();
        const text = await note.getText();
        expect(text).toContain('You can add multiple');
    });

    it('renders help-icon tooltip note for gender field', async () => {
        const label = await $('#container-gender label');
        const icon = await label.$('.help-icon');
        await expect(icon).toExist();
        await icon.moveTo();
        const tooltip = await icon.$('.help-tooltip');
        const tooltipText = await tooltip.getText();
        expect(tooltipText).toContain('Choose your gender');
    });

    it('renders fields inside layout columns', async () => {
        const columnEls = await $$('.layout-column');
        expect(columnEls.length).toBeGreaterThan(1);

        const firstColumn = columnEls[0];
        const hasField = await firstColumn.$('#firstName');
        expect(hasField).toBeDisplayed();
    });

    it('applies template class to form wrapper', async () => {
        const formEl = await $('form');
        const className = await formEl.getAttribute('class');
        expect(className).toContain('template-minimalistic');
    });
});
