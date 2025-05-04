/// <reference types="@wdio/globals/types" />

describe('Dynamic Form Integration (FormLibrary)', () => {
    beforeEach(async () => {
        await browser.url('http://localhost:3000/testing_app/app.html');
        await browser.execute(() => {
            localStorage.clear();
            sessionStorage.clear();
        });

    });

    describe('Scenario: Basic Field Rendering and Setup', () => {
        it('should display page title and form container', async () => {
            await expect($('h1')).toHaveText('Form Library Test App');
            await expect($('#form-container')).toBeDisplayed();
        });
    });

    describe('Scenario: Validation of Required and Pattern Fields', () => {
        it('should mark password field invalid if weak, valid if strong', async () => {
            const field = await $('#userPassword');
            await field.setValue('123');
            await expect(field).toHaveElementClass('invalid');
            await field.setValue('Str0ngP@ss4!');
            await expect(field).toHaveElementClass('valid');
        });
    });

    describe('Scenario: AJAX-based autocomplete interaction', () => {
        it('should autocomplete delivery point and allow selecting Central Hub', async () => {
            const input = await $('#deliveryPoint');
            await input.setValue('Cent');

            await browser.execute(() => {
                const el = document.getElementById('deliveryPoint');
                if (el) {
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                }
            });

            await browser.waitUntil(async () => {
                const dropdownOptions = await $$('.dropdown-option');
                for (const opt of dropdownOptions) {
                    const isVisible = await opt.isDisplayed();
                    const text = await opt.getText();
                    if (isVisible && text === 'Central Hub') {
                        return true;
                    }
                }
                return false;
            }, {
                timeout: 5000, timeoutMsg: 'Central Hub option not visible in dropdown'
            });
            const dropdownOptions = await $$('.dropdown-option');
            for (const opt of dropdownOptions){
                const text = await opt.getText();
                if (text === 'Central Hub') {
                    await opt.click();
                    break;
                }
            }
            await expect(input).toHaveValue('Central Hub');
        });
    });

    describe('Scenario: Dynamic select update based on dependency', () => {
        it('shows correct cities after selecting USA', async () => {
            const countrySelect = await $('#country');
            await countrySelect.selectByVisibleText('USA');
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
                for (const option of options) {
                    texts.push(await option.getText());
                }
                return texts.includes('New York');
            }, {
                timeout: 3000,
                timeoutMsg: '"New York" not found in city options after 3s',
            });
            await city.selectByVisibleText('New York');
            const value = await city.getValue();
            expect(value).toBe('New York');
        });
        it('selects "Germany" and waits for "Berlin" to appear in city options', async () => {
            const country = await $('#country');
            await country.selectByVisibleText('Germany');
            await browser.execute(() => {
                const el = document.getElementById('country');
                if(el){
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                }
            });
            const city = await $('#city');
            await browser.waitUntil(async () => {
                const options = await city.$$('option');
                const texts: string[] = [];
                for (const option of options) {
                    texts.push(await option.getText());
                }
                return texts.includes('Berlin');
            }, {
                timeout: 3000,
                timeoutMsg: '"Berlin" not found in city options after 3s',
            });

            await city.selectByVisibleText('Berlin');
            const value = await city.getValue();
            expect(value).toBe('Berlin');
        });

    });

    describe('Scenario: Conditional field visibility', () => {
        it('should display note field when "Other" gender is selected', async () => {
            const gender = await $('#gender');
            await gender.selectByVisibleText('Other');

            await browser.execute(() => {
                const el = document.getElementById('gender');
                if (el) {
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                }
            });
            const note = await $('#note');
            await note.waitForDisplayed({ timeout: 1000 });
            await expect(note).toBeDisplayed();
        });
    });

    describe('Scenario: File upload for image input', () => {
        it('should upload profile image and preview', async () => {
            const input = await $('#profilePicture');
            const filePath = './tests/assets/image.jpg';
            const remote = await browser.uploadFile(filePath);
            await input.setValue(remote);
            const preview = await $('#preview-profilePicture img');
            await expect(preview).toBeDisplayed();
        });
    });

    describe('Scenario: Consent checkbox validation', () => {
        it('should require checkbox to be selected', async () => {
            const checkbox = await $('#agreeToTerms');
            await checkbox.click();
            await expect(checkbox).toBeSelected();
        });
    });

    describe('Scenario: Successful Form Submission', () => {
        it('should submit form and confirm via browser logs', async () => {
            const invalidFields = await $$('.invalid');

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
            await browser.pause(100);

            const city = await $('#city');
            await browser.waitUntil(async () => {
                const options = await city.$$('option');
                const texts: string[] = [];
                for (const opt of options) {
                    texts.push(await opt.getText());
                }
                return texts.includes('New York');
            }, {
                timeout: 5000,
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
            await gender.selectByVisibleText('Male');
            await browser.execute(() => {
                const el = document.getElementById('gender');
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
            expect(invalidFields.length).toBe(0);

            await browser.pause(500);
            await browser.waitUntil(async () => {
                const marker = await browser.execute(() => {
                    return document.body.getAttribute('data-submit-success');
                });
                return marker === 'true';
            }, {
                timeout: 2000,
                timeoutMsg: 'Submission success marker not found on body'
            });
            const marker = await browser.execute(() => {
                return document.body.getAttribute('data-submit-success');
            });
            expect(marker).toBe('true');

        });
    });
});