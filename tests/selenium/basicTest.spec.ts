//
//
// describe('Dynamic Form Integration Test', () => {
//     before(async () => {
//         await browser.url('http://localhost:3000/app.html');
//     });
//
//     it('should display form title', async () => {
//         const heading = await $('h1');
//         await expect(heading).toBeDisplayed();
//         await expect(heading).toHaveText('Tour Booking Demo Form');
//     });
//
//     it('should load First Name input', async () => {
//         const firstName = await $('#firstName');
//         await expect(firstName).toBeDisplayed();
//     });
//
//     it('should load Country select', async () => {
//         const country = await $('#country');
//         await expect(country).toBeDisplayed();
//     });
//
//     it('should dynamically fetch cities after selecting a country', async () => {
//         const country = await $('#country');
//         await country.selectByVisibleText('USA');
//
//         const city = await $('#city');
//         await browser.pause(500); // allow dynamic update
//         const options = await city.$$('option');
//         await expect(options.length).toBeGreaterThan(1);
//     });
// });
//
// //
// // describe('Basic Tour Booking Form', () => {
// //     it('should load the form page', async () => {
// //         await browser.url('http://localhost:5173/');
// //         const form = await $('#tourBookingForm');
// //         expect(await form.isDisplayed()).toBe(true);
// //     });
// //
// //     it('should fill and submit the form', async () => {
// //         await browser.url('http://localhost:5173/');
// //
// //         await $('#firstName').setValue('John');
// //         await $('#lastName').setValue('Doe');
// //         await $('#email').setValue('john.doe@example.com');
// //         await $('#phoneNumber').setValue('+420123456789');
// //
// //         const nextBtn = await $('button[type="button"]');
// //         await nextBtn.click();
// //
// //         const country = await $('#country');
// //         await country.selectByVisibleText('USA');
// //
// //         await browser.pause(1000);
// //
// //         const city = await $('#city');
// //         await city.selectByVisibleText('New York');
// //
// //         await nextBtn.click();
// //         await nextBtn.click();
// //
// //         const agree = await $('#agreeToTerms');
// //         await agree.click();
// //
// //         const submitBtn = await $('button[type="submit"]');
// //         await submitBtn.click();
// //
// //         await browser.pause(1000);
// //         expect(await browser.getUrl()).toContain('confirmation');
// //     });
// // });
