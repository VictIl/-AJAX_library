require('ts-node').register({
    project: './tsconfig.e2e.json'
});

exports.config = {
    runner: 'local',
    specs: ['./tests/selenium/**/*.spec.ts'],
    maxInstances: 1,
    capabilities: [{
        browserName: 'chrome' ,
        'goog:loggingPrefs': { browser: 'ALL' }},
    ],
    logLevel: 'info',
    framework: 'mocha',
    reporters: ['spec'],
    services: ['devtools'],
    mochaOpts: {
        ui: 'bdd',
        timeout: 60000,
    }
};