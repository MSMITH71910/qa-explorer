module.exports = {
  ci: {
    collect: {
      url: [
        'https://www.saucedemo.com/',
      ],
      numberOfRuns: 3,
      settings: {
        chromeFlags: '--no-sandbox --disable-setuid-sandbox',
        formFactor: 'desktop',
        screenEmulation: {
          mobile: false,
          width: 1350,
          height: 940,
          deviceScaleFactor: 1,
          disabled: false,
        },
      },
    },
    assert: {
      preset: 'lighthouse:recommended',
      assertions: {
        'categories:performance':     ['warn', { minScore: 0.7 }],
        'categories:accessibility':   ['error', { minScore: 0.8 }],
        'categories:best-practices':  ['warn', { minScore: 0.8 }],
        'categories:seo':             ['warn', { minScore: 0.8 }],
        'color-contrast':             ['error', { minScore: 1 }],
        'image-alt':                  ['error', { minScore: 1 }],
        'label':                      ['error', { minScore: 1 }],
        'link-name':                  ['warn', { minScore: 1 }],
        'button-name':                ['error', { minScore: 1 }],
        'uses-https':                 ['error', { minScore: 1 }],
        'no-vulnerable-libraries':    ['warn', { minScore: 1 }],
        'csp-xss':                    'off',
        'unused-javascript':          ['warn', { maxLength: 5 }],
      },
    },
    upload: {
      target: 'temporary-public-storage',
    },
  },
};
