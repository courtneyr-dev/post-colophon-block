const path = require( 'path' );
const { defineConfig, devices } = require( '@playwright/test' );

const ROOT_DIR = __dirname;
const PORT = process.env.PCB_PLAYGROUND_PORT || '9402';
const BASE_URL = `http://127.0.0.1:${ PORT }`;

const copyPort = process.env.ISOLATED_PLAYGROUND_BROWSER ? Number( PORT ) + 10 : undefined;

module.exports = defineConfig( {
	metadata: { copyPort },
	testDir: './tests/e2e',
	timeout: 60 * 1000,
	expect: {
		timeout: 10 * 1000,
	},
	fullyParallel: false,
	workers: 1,
	forbidOnly: !! process.env.CI,
	retries: process.env.CI ? 1 : 0,
	reporter: [
		[ 'list' ],
		[ 'html', { open: 'never' } ],
	],
	use: {
		baseURL: BASE_URL,
		trace: 'on-first-retry',
		screenshot: 'only-on-failure',
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices[ 'Desktop Chrome' ] },
		},
		{
			name: 'firefox',
			use: { ...devices[ 'Desktop Firefox' ] },
		},
		{
			name: 'webkit',
			use: { ...devices[ 'Desktop Safari' ] },
		},
	],
	webServer: [ PORT, copyPort ].filter( Boolean ).map( ( port ) => ( {
		command: [
			'npx wp-playground-cli server',
			`--port=${ port }`,
			`--mount-before-install="${ ROOT_DIR }:/wordpress/wp-content/plugins/trail-imprint-post-colophon"`,
			`--mount-before-install="${ path.join( ROOT_DIR, 'tests/e2e/fixtures/mu-plugins' ) }:/wordpress/wp-content/mu-plugins"`,
			'--blueprint=./tests/e2e/fixtures/e2e-blueprint.json',
		].join( ' ' ),
		url: `http://127.0.0.1:${ port }/colophon-demo/`,
		reuseExistingServer: ! process.env.CI && ! copyPort,
		timeout: 120 * 1000,
	} ) ),
} );
