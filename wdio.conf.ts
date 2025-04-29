// /// <reference types="webdriverio" />
//
// require('ts-node').register({
//     project: './tsconfig.e2e.json'
// });
//
// export const config: WebdriverIO.Config = {
//     runner: 'local',
//     specs: ['./tests/selenium/**/*.spec.ts'],
//     maxInstances: 1,  // for now
//     capabilities: [
//         { browserName: 'chrome' },
//     ],
//     logLevel: 'info',
//     framework: 'mocha',
//     reporters: ['spec'],
//     services: ['chromedriver'],
//     mochaOpts: {
//         ui: 'bdd',
//         timeout: 60000,
//     }
// };
