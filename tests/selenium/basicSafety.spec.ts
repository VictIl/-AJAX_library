/// <reference types="@wdio/globals/types" />

describe('Basic tests', () => {
    beforeEach(async () => {
        await browser.url('http://localhost:3000/testing_app/app.html');
    });

    describe('Basic rendering', () => {
        it('displays title and core fields', async () => {
            await expect($('h1')).toHaveText('Form Library Test App');
            await expect($('#firstName')).toBeDisplayed();
            await expect($('#country')).toBeDisplayed();
        });
     });

    it('prevents XSS by sanitizing form data before submission', async () => {

        const firstName = await $('#firstName');
        await firstName.setValue('Alice');
        await browser.execute(() => {
            const el = document.getElementById('firstName');
            if (el) {
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }
        });
        const birthday = await $('#birthday');
        const today = new Date().toISOString().split('T')[0]; // yyyy-mm-dd
        await birthday.setValue(today);
        await browser.execute(() => {
            const el = document.getElementById('birthday');
            if (el) {
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }
        });

        const password = await $('#userPassword');
        await password.setValue('Str0ngP24gssF');
        await browser.execute(() => {
            const el = document.getElementById('userPassword');
            if (el) {
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }
        });

        const phone = await $('#phoneNumber');
        await phone.setValue('9420123456789');
        await browser.execute(() => {
            const el = document.getElementById('phoneNumber');
            if (el) {
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }
        });

        const country = await $('#country');
        await country.selectByVisibleText('USA');
        await browser.execute(() => {
            const el = document.getElementById('country');
            if (el) {
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }
        });

        const city = await $('#city');
        await browser.waitUntil(async () => {
            const options = await city.$$('option');
            const texts: string[] = [];
            for (const opt of options) {
                texts.push(await opt.getText());
            }
            return texts.includes('New York');
        }, {
            timeout: 4000,
            timeoutMsg: '"New York" not found in city select after 4s'
        });
        await city.selectByVisibleText('New York');
        await browser.execute(() => {
            const el = document.getElementById('city');
            if (el) {
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }
        });

        const gender = await $('#gender');
        await gender.selectByVisibleText('Other');
        await browser.execute(() => {
            const el = document.getElementById('gender');
            if (el) {
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }
        });
        const payload = '<img src="x" onerror="alert(1)">';
        const input = await $('#note');
        await input.setValue(payload);

        await browser.execute(() => {
            const el = document.getElementById('note');
            if (el) {
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }
        });
        const checkbox = await $('#agreeToTerms');
        await checkbox.click();
        await browser.execute(() => {
            const el = document.getElementById('agreeToTerms');
            if (el) {
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }
        });

        const submitBtn = await $('button[type="submit"]');
        await submitBtn.click();

        await browser.pause(500);
        const logs = await browser.getLogs('browser');
        const sanitized = logs.some((log: any) =>
            JSON.stringify(log).includes('SUBMITTED_DATA_NOTE:') &&
            JSON.stringify(log).includes('&lt;img') &&
            JSON.stringify(log).includes('onerror')
        );

        const unsanitized = logs.some((log: any) =>
            JSON.stringify(log).includes('SUBMITTED_DATA_NOTE:') &&
            JSON.stringify(log).includes('<img') &&
            JSON.stringify(log).includes('onerror')
        );

        expect(sanitized).toBe(true);
        expect(unsanitized).toBe(false);

    });

});