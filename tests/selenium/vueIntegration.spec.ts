/// <reference types="@wdio/globals/types" />

describe('Vue Integration', () => {
    before(async () => {
        await browser.url('http://localhost:3000/testing_app/vue-app.html');
    });

    it('fills and submits multi-step form inside Vue app', async () => {
        await expect($('h1')).toHaveText('Vue Form Demo');

        await $('#firstName').setValue('VueUser');
        await browser.execute(() => {
            const el = document.getElementById('firstName');
            el?.dispatchEvent(new Event('input', { bubbles: true }));
            el?.dispatchEvent(new Event('change', { bubbles: true }));
        });

        await $('#email').setValue('vue@example.com');
        await browser.execute(() => {
            const el = document.getElementById('email');
            el?.dispatchEvent(new Event('input', { bubbles: true }));
            el?.dispatchEvent(new Event('change', { bubbles: true }));
        });

        // Click "Next" step button by text content
        const buttons = await $$('button');
        for (const btn of buttons) {
            if ((await btn.getText()).includes('Next')) {
                await btn.click();
                break;
            }
        }

        const country = await $('#country');
        await country.selectByVisibleText('USA');
        await browser.execute(() => {
            const el = document.getElementById('country');
            el?.dispatchEvent(new Event('input', { bubbles: true }));
            el?.dispatchEvent(new Event('change', { bubbles: true }));
        });

        const city = await $('#city');
        await browser.waitUntil(async () => {
            const opts = await city.$$('option');
            const texts: string[] = [];
                for (const opt of opts) {
                    texts.push(await opt.getText());
                }
                return texts.includes('New York');
        }, { timeout: 3000 });

        await city.selectByVisibleText('New York');
        await browser.execute(() => {
            const el = document.getElementById('city');
            el?.dispatchEvent(new Event('input', { bubbles: true }));
            el?.dispatchEvent(new Event('change', { bubbles: true }));
        });

        const agree = await $('#agree');
        await agree.click();
        await browser.execute(() => {
            const el = document.getElementById('agree');
            el?.dispatchEvent(new Event('input', { bubbles: true }));
            el?.dispatchEvent(new Event('change', { bubbles: true }));
        });

        // Click "Finish"
        const allBtns = await $$('button');
        for (const btn of allBtns) {
            if ((await btn.getText()).includes('Finish')) {
                await btn.click();
                break;
            }
        }
        await browser.pause(300);
        await browser.waitUntil(async () => {
            const marker = await browser.execute(() =>
                document.body.getAttribute('data-submit-success')
            );
            return marker === 'true';
        }, {
            timeout: 2000,
            timeoutMsg: 'Submission marker not set'
        });

        const finalCheck = await browser.execute(() =>
            document.body.getAttribute('data-submit-success')
        );
        expect(finalCheck).toBe('true');
    });
});
