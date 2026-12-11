'use strict';

const test = require( 'node:test' );
const assert = require( 'node:assert/strict' );

const loadModel = () => import( '../../src/model.js' );

test( 'every AIL v2.0 level carries its exact label and rule', async () => {
	const { AIL_LEVELS, getLevelLabel, getLevelRule, formatLevelText } =
		await loadModel();

	const expected = {
		0: [
			'Human created, no AI involved',
			'Nothing in the text came from an AI.',
		],
		1: [
			'Human created, minor AI assistance',
			'An AI only tidied the text (proofreading, grammar, transcript cleanup).',
		],
		2: [
			'Human created, major AI augmentation',
			'An AI added to text a human wrote.',
		],
		3: [
			'AI created, human full structure',
			'An AI wrote it inside a structure a human fully laid out.',
		],
		4: [
			'AI created, human basic idea',
			'An AI wrote it from a basic idea a human brought.',
		],
		5: [
			'AI created, human request',
			'A human asked for it, and the AI came up with the idea.',
		],
		6: [
			'AI initiated, no human involvement',
			'Nobody asked; the AI decided the piece should exist.',
		],
	};

	assert.deepEqual( Object.keys( AIL_LEVELS ), Object.keys( expected ) );
	for ( const [ level, [ label, rule ] ] of Object.entries( expected ) ) {
		assert.equal( getLevelLabel( level ), label );
		assert.equal( getLevelRule( level ), rule );
		assert.equal( formatLevelText( level ), `AIL ${ level }: ${ label }` );
		assert.equal(
			formatLevelText( Number( level ) ),
			`AIL ${ level }: ${ label }`
		);
	}
	assert.equal(
		formatLevelText( '2' ),
		'AIL 2: Human created, major AI augmentation'
	);
} );

test( 'formatLevelText uses translated labels when given', async () => {
	const { formatLevelText } = await loadModel();
	assert.equal(
		formatLevelText( '3', { 3: 'IA creada, estructura humana' } ),
		'AIL 3: IA creada, estructura humana'
	);
	assert.equal(
		formatLevelText( '3', { 4: 'other' } ),
		'AIL 3: AI created, human full structure'
	);
} );

test( 'level enum rejects bad values and never falls back to AIL 0', async () => {
	const {
		normalizeLevel,
		formatLevelText,
		getLevelLabel,
		getLevelRule,
		VALID_LEVELS,
	} = await loadModel();

	assert.deepEqual( VALID_LEVELS, [
		'',
		'0',
		'1',
		'2',
		'3',
		'4',
		'5',
		'6',
	] );

	for ( const bad of [
		undefined,
		null,
		'',
		'  ',
		'7',
		'-1',
		'1.5',
		1.5,
		7,
		-1,
		NaN,
		'AIL 2',
		'two',
		true,
		false,
		{},
		[],
		[ '2' ],
		'02',
	] ) {
		assert.equal( normalizeLevel( bad ), '', `normalizeLevel(${ bad })` );
		assert.equal( formatLevelText( bad ), '', `formatLevelText(${ bad })` );
		assert.equal( getLevelLabel( bad ), '' );
		assert.equal( getLevelRule( bad ), '' );
	}

	assert.equal( normalizeLevel( ' 4 ' ), '4' );
	assert.equal( normalizeLevel( 0 ), '0' );
	assert.equal( normalizeLevel( '0' ), '0' );
} );

test( 'unset levels never render AIL text anywhere', async () => {
	const { normalizeAttributes, getVisibleRows, getSummaryHint } =
		await loadModel();

	const defaults = normalizeAttributes( {} );
	assert.equal( defaults.textLevel, '' );
	assert.equal( defaults.mediaLevel, '' );
	assert.equal( getSummaryHint( '', '' ), '' );
	assert.equal( getSummaryHint( undefined, null ), '' );

	const rows = getVisibleRows( {} );
	assert.equal( rows.text, false );
	assert.equal( rows.media, false );
	assert.equal( rows.any, false );

	const noteOnly = getVisibleRows( { processNote: 'Written by hand.' } );
	assert.equal( noteOnly.text, false );
	assert.equal( noteOnly.process, true );
	assert.equal( noteOnly.any, true );
} );

test( 'collapsed summary hint lists only the levels that are set', async () => {
	const { getSummaryHint } = await loadModel();

	assert.equal( getSummaryHint( '2', '4' ), 'Text AIL 2 · Media AIL 4' );
	assert.equal( getSummaryHint( '0', '' ), 'Text AIL 0' );
	assert.equal( getSummaryHint( '', '6' ), 'Media AIL 6' );
	assert.equal( getSummaryHint( '9', 'x' ), '' );
	assert.equal(
		getSummaryHint( '1', '5', { text: 'Texto', media: 'Medios' } ),
		'Texto AIL 1 · Medios AIL 5'
	);
} );

test( 'license map links Creative Commons deeds and rejects unknown keys', async () => {
	const { LICENSES, VALID_LICENSES, normalizeLicense, getLicenseDisplay } =
		await loadModel();

	assert.deepEqual( VALID_LICENSES, [
		'',
		'cc-by-4.0',
		'cc-by-sa-4.0',
		'cc-by-nc-4.0',
		'cc-by-nd-4.0',
		'cc0-1.0',
		'all-rights-reserved',
		'custom',
	] );

	const deeds = {
		'cc-by-4.0': [
			'CC BY 4.0',
			'https://creativecommons.org/licenses/by/4.0/',
		],
		'cc-by-sa-4.0': [
			'CC BY-SA 4.0',
			'https://creativecommons.org/licenses/by-sa/4.0/',
		],
		'cc-by-nc-4.0': [
			'CC BY-NC 4.0',
			'https://creativecommons.org/licenses/by-nc/4.0/',
		],
		'cc-by-nd-4.0': [
			'CC BY-ND 4.0',
			'https://creativecommons.org/licenses/by-nd/4.0/',
		],
		'cc0-1.0': [
			'CC0 1.0',
			'https://creativecommons.org/publicdomain/zero/1.0/',
		],
	};
	for ( const [ key, [ label, url ] ] of Object.entries( deeds ) ) {
		assert.equal( LICENSES[ key ].label, label );
		assert.equal( LICENSES[ key ].url, url );
		assert.deepEqual( getLicenseDisplay( key, '' ), { key, label, url } );
	}

	assert.deepEqual( getLicenseDisplay( 'all-rights-reserved', '' ), {
		key: 'all-rights-reserved',
		label: 'All rights reserved',
		url: '',
	} );
	assert.deepEqual( getLicenseDisplay( 'custom', '  Quote with a link.  ' ), {
		key: 'custom',
		label: 'Quote with a link.',
		url: '',
	} );
	assert.equal( getLicenseDisplay( 'custom', '   ' ), null );
	assert.equal( getLicenseDisplay( '', 'ignored' ), null );

	for ( const bad of [
		'CC-BY-4.0',
		'mit',
		'javascript:alert(1)',
		null,
		4,
	] ) {
		assert.equal( normalizeLicense( bad ), '' );
		assert.equal( getLicenseDisplay( bad, 'x' ), null );
	}
} );

test( 'normalizeAttributes sanitizes every enum and flag before save', async () => {
	const { normalizeAttributes } = await loadModel();

	const safe = normalizeAttributes( {
		instanceId: ' ab"c<d>-1 ',
		heading: '  How it was made  ',
		headingLevel: 9,
		textLevel: '8',
		mediaLevel: 3,
		mediaNote: 42,
		processNote: 'Reviewed.',
		sourcesNote: null,
		license: 'gpl',
		licenseCustom: '  x ',
		linkScale: 'yes',
		collapsible: 1,
		startOpen: true,
	} );

	assert.deepEqual( safe, {
		instanceId: 'abcd-1',
		heading: 'How it was made',
		headingLevel: 2,
		textLevel: '',
		mediaLevel: '3',
		mediaNote: '',
		processNote: 'Reviewed.',
		sourcesNote: '',
		license: '',
		licenseCustom: 'x',
		linkScale: false,
		collapsible: false,
		startOpen: false,
	} );

	const collapsed = normalizeAttributes( {
		collapsible: true,
		startOpen: true,
	} );
	assert.equal( collapsed.collapsible, true );
	assert.equal( collapsed.startOpen, true );

	assert.equal(
		normalizeAttributes( { collapsible: false, startOpen: true } )
			.startOpen,
		false
	);
} );

test( 'visible rows follow filled content only', async () => {
	const { getVisibleRows } = await loadModel();

	assert.deepEqual(
		getVisibleRows( {
			textLevel: '2',
			mediaNote: '<strong> </strong>&nbsp;',
			sourcesNote: '<a href="https://example.org">Docs</a>',
			license: 'custom',
			licenseCustom: '',
			processNote: '',
		} ),
		{
			text: true,
			media: false,
			sources: true,
			license: false,
			process: false,
			any: true,
		}
	);

	assert.equal(
		getVisibleRows( { mediaNote: 'Photo by me.' } ).media,
		true
	);
	assert.equal( getVisibleRows( { mediaLevel: '0' } ).media, true );
} );

test( 'heading level, instance IDs, and text helpers stay in bounds', async () => {
	const {
		VALID_HEADING_LEVELS,
		normalizeHeadingLevel,
		normalizeInstanceId,
		createInstanceId,
		stripHtmlTags,
		hasVisibleText,
		AIL_SCALE_URL,
		DEFAULT_HEADING,
	} = await loadModel();

	assert.deepEqual( VALID_HEADING_LEVELS, [ 2, 3, 4 ] );
	assert.equal( normalizeHeadingLevel( '3' ), 3 );
	assert.equal( normalizeHeadingLevel( 4 ), 4 );
	assert.equal( normalizeHeadingLevel( 1 ), 2 );
	assert.equal( normalizeHeadingLevel( 'h3' ), 2 );

	assert.equal( normalizeInstanceId( '  a-1_b!@#  ' ), 'a-1_b' );
	assert.equal( normalizeInstanceId( 'x'.repeat( 80 ) ).length, 64 );
	assert.equal( normalizeInstanceId( null ), '' );

	const a = createInstanceId();
	const b = createInstanceId();
	assert.match( a, /^[a-z0-9]+$/ );
	assert.notEqual( a, b );

	assert.equal( stripHtmlTags( '<em>Hi</em><br/>there&nbsp;' ), 'Hi there' );
	assert.equal( hasVisibleText( '<span> </span>' ), false );
	assert.equal( hasVisibleText( 'ok' ), true );

	assert.equal(
		AIL_SCALE_URL,
		'https://danielmiessler.com/blog/ai-influence-level-ail'
	);
	assert.equal( DEFAULT_HEADING, 'How this post was made' );
} );
