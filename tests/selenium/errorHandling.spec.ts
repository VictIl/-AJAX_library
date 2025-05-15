/// <reference types="@wdio/globals/types" />

describe('Scenario: Error Handling & Logging', () => {
    beforeEach(async () => {
        await browser.url('http://localhost:3000/testing_app/app.html');
    });

    it('should block submission and show validation errors when form is empty', async () => {
        const submitBtn = await $('button[type="submit"]');
        await submitBtn.click();
        const invalids = await $$('.invalid');
        expect(invalids.length).toBeGreaterThan(0);
    });

    it('should show validation error for weak password', async () => {
        const password = await $('#userPassword');
        await password.setValue('123');
        await browser.execute(() => {
            const el = document.getElementById('userPassword');
            if (el) {
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }
        });

        await browser.pause(300);
        expect(await password.getAttribute('class')).toContain('invalid');
    });

    it('should log developerErrorCallback when AJAX fails on ajaxSelect', async () => {
        await browser.execute(() => {
            document.body.setAttribute('data-test-break-fruits', 'true');
        });
        const ajaxField = await $('#ajaxSelect');
        await ajaxField.click();
        await browser.pause(500);
        const logs = await browser.getLogs('browser');
        const ajaxErrorFound = logs.some((log: any) =>
            JSON.stringify(log).includes('Dev caught:')
        );
        const cidLog = logs.find((log:any) =>
            JSON.stringify(log).includes('[ERROR]') &&  JSON.stringify(log).includes('(CID:')
        );
        expect(ajaxErrorFound).toBe(true);
        expect(cidLog).toBeDefined();
    });
});