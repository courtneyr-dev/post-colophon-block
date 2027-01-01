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
	assert.equal(
		formatLevelText( '2', {}, true ),
		'AI Influence Level (AIL) 2: Human created, major AI augmentation'
	);
} );

test( 'formatLevelText uses stored labels and reorderable templates', async () => {
	const { formatLevelText } = await loadModel();
	assert.equal(
		formatLevelText( '3', { level3: 'IA creada, estructura humana' } ),
		'AIL 3: IA creada, estructura humana'
	);
	assert.equal(
		formatLevelText( '3', { level4: 'other' } ),
		'AIL 3: AI created, human full structure'
	);
	// A translation can move the number after the name.
	assert.equal(
		formatLevelText(
			'4',
			{ level4: 'Nom', levelFormatExpanded: '%2$s (niveau %1$s)' },
			true
		),
		'Nom (niveau 4)'
	);
	// Non-string or empty stored values fall back to English.
	assert.equal(
		formatLevelText( '1', { level1: '', levelFormat: 7 } ),
		'AIL 1: Human created, minor AI assistance'
	);
} );

test( 'formatTemplate fills positional and plain placeholders', async () => {
	const { formatTemplate } = await loadModel();
	assert.equal(
		formatTemplate( '%1$s AIL %2$s', [ 'Text', '2' ] ),
		'Text AIL 2'
	);
	assert.equal( formatTemplate( '%2$s / %1$s', [ 'a', 'b' ] ), 'b / a' );
	assert.equal( formatTemplate( '%s and %s', [ 'a', 'b' ] ), 'a and b' );
	assert.equal( formatTemplate( '100%% %3$s', [ 'a' ] ), '100% ' );
} );

test( 'normalizeLabels keeps known string keys and fills the rest in English', async () => {
	const { normalizeLabels, DEFAULT_LABELS, LABEL_KEYS } = await loadModel();
	assert.deepEqual( normalizeLabels( undefined ), { ...DEFAULT_LABELS } );
	assert.deepEqual( normalizeLabels( [] ), { ...DEFAULT_LABELS } );
	const merged = normalizeLabels( {
		rowText: 'Texto',
		summary: 'Mostrar detalles',
		unknown: 'dropped',
		rowMedia: 5,
	} );
	assert.equal( merged.rowText, 'Texto' );
	assert.equal( merged.summary, 'Mostrar detalles' );
	assert.equal( merged.rowMedia, 'Images and media' );
	assert.equal( 'unknown' in merged, false );
	assert.deepEqual( Object.keys( merged ), [ ...LABEL_KEYS ] );
	assert.equal( DEFAULT_LABELS.summary, 'Show details' );
	assert.equal( DEFAULT_LABELS.hintFormat, '%1$s AIL %2$s' );
} );

test( 'save.js never reads locale data', async () => {
	const fs = require( 'node:fs' );
	const path = require( 'node:path' );
	const source = fs.readFileSync(
		path.join( __dirname, '../../src/save.js' ),
		'utf8'
	);
	assert.doesNotMatch( source, /@wordpress\/i18n/ );
	assert.doesNotMatch( source, /from '\.\/i18n'/ );
	assert.doesNotMatch( source, /\b(?:__|_x|_n|_nx|sprintf)\s*\(/ );
} );

test( 'level enum rejects bad values and never falls back to AIL 0', async () => {
	const {
		normalizeLevel,
		formatLevelText,
		getLevelLabel,
		getLevelRule,
		VALID_LEVELS,
	} = await loadModel();

	assert.deepEqual( VALID_LEVELS, [ '', '0', '1', '2', '3', '4', '5', '6' ] );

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
		getSummaryHint( '1', '5', { hintText: 'Texto', hintMedia: 'Medios' } ),
		'Texto AIL 1 · Medios AIL 5'
	);
	assert.equal(
		getSummaryHint( '1', '', { hintFormat: 'AIL %2$s (%1$s)' } ),
		'AIL 1 (Text)'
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
	assert.deepEqual(
		getLicenseDisplay( 'all-rights-reserved', '', {
			allRightsReserved: 'Alle Rechte vorbehalten',
		} ),
		{
			key: 'all-rights-reserved',
			label: 'Alle Rechte vorbehalten',
			url: '',
		}
	);
	assert.deepEqual(
		getLicenseDisplay( 'custom', 'Quote &lt;freely&gt; with a link.' ),
		{
			key: 'custom',
			label: 'Quote &lt;freely&gt; with a link.',
			url: '',
		}
	);
	assert.equal( getLicenseDisplay( 'custom', '   ' ), null );
	assert.equal( getLicenseDisplay( 'custom', '&nbsp;' ), null );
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
	const { normalizeAttributes, DEFAULT_LABELS } = await loadModel();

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
		imageCredits: [],
		disclosures: [],
		reviewer: '',
		reviewDate: '',
		testedVersion: '',
		verifiedSteps: '',
		processNote: 'Reviewed.',
		sourcesNote: '',
		license: '',
		licenseCustom: 'x',
		linkScale: false,
		labels: { ...DEFAULT_LABELS },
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
			disclosures: false,
			review: false,
			process: false,
			any: true,
		}
	);

	assert.equal( getVisibleRows( { mediaNote: 'Photo by me.' } ).media, true );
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

test( 'English fallback labels stay fixed because saved markup depends on them', async () => {
	// Changing any of these strings changes save() output for blocks stored
	// without labels, so a change here needs a block deprecation.
	const { DEFAULT_LABELS } = await loadModel();
	assert.deepEqual(
		{ ...DEFAULT_LABELS },
		{
			rowText: 'Text',
			rowMedia: 'Images and media',
			rowSources: 'Tools and sources',
			reviewer: 'Reviewed by',
			reviewDate: 'Review date',
			startDate: 'Start date',
			endDate: 'End date',
			testedVersion: 'WordPress version tested',
			verifiedSteps: 'What the reviewer verified',
			rowLicense: 'License',
			level0: 'Human created, no AI involved',
			level1: 'Human created, minor AI assistance',
			level2: 'Human created, major AI augmentation',
			level3: 'AI created, human full structure',
			level4: 'AI created, human basic idea',
			level5: 'AI created, human request',
			level6: 'AI initiated, no human involvement',
			hintText: 'Text',
			hintMedia: 'Media',
			hintFormat: '%1$s AIL %2$s',
			levelFormat: 'AIL %1$s: %2$s',
			levelFormatExpanded: 'AI Influence Level (AIL) %1$s: %2$s',
			summary: 'Show details',
			scaleLink: 'About the AI Influence Level scale',
			allRightsReserved: 'All rights reserved',
		}
	);
} );

test( 'review fields stand alone without implying an AI level', async () => {
	const { REVIEW_FIELDS, getVisibleRows, normalizeAttributes } =
		await loadModel();
	assert.equal( REVIEW_FIELDS.length, 4 );
	for ( const key of REVIEW_FIELDS ) {
		const input = { [ key ]: ' Example ' };
		assert.equal( normalizeAttributes( input )[ key ], 'Example' );
		assert.equal( getVisibleRows( input ).any, true );
		assert.equal( getVisibleRows( input ).text, false );
		for ( const value of [ '   ', null, 42, {} ] ) {
			assert.equal( getVisibleRows( { [ key ]: value } ).any, false );
		}
	}
} );

test( 'disclosure snapshots keep only valid plain-text pairs and distinct IDs', async () => {
	const { normalizeDisclosures, getVisibleRows } = await loadModel();
	const item = { id: 'a1', title: 'Employer', text: 'A & B' };
	assert.deepEqual(
		normalizeDisclosures( [
			null,
			{ ...item, id: 'bad id' },
			{ ...item, title: '  ', id: 'b' },
			{ ...item, text: {}, id: 'c' },
			{ ...item, title: ' Employer ', extra: 'not stored' },
			{ ...item, text: 'duplicate' },
		] ),
		[ item ]
	);
	assert.equal( getVisibleRows( { disclosures: [ item ] } ).any, true );
	assert.equal( getVisibleRows( { disclosures: 'bad' } ).any, false );
} );

test( 'custom disclosure types and independent board roles survive a round trip', async () => {
	const { disclosureTypes, disclosureDetails, normalizeDisclosures } = await loadModel();
	const legacy = { id: 'old', title: 'Employment', text: 'Employee' };
	const current = { id: 'one', title: 'Council', text: 'I serve on the board.', type: 'Community stewardship', role: 'Vice president', organization: 'Example Council', status: 'Current', start: '2025-01-01' };
	const former = { ...current, id: 'two', title: 'Guild', organization: 'Example Guild', status: 'Former', end: '2026-01-01' };
	const saved = normalizeDisclosures( [ legacy, current, former ] );
	assert.deepEqual( saved, [ legacy, current, former ] );
	assert.equal( disclosureDetails( legacy ), '' );
	assert.deepEqual( disclosureTypes( [ 'Employment', 'Board service and leadership' ], saved ), [ 'Employment', 'Board service and leadership', 'Community stewardship' ] );
	assert.match( disclosureDetails( former ), /Example Guild.*Former.*2026-01-01/ );
	assert.equal( disclosureTypes( [], [] ).length, 0 );
} );

test( 'single disclosure dates keep their meaning in saved labels', async () => {
 const { disclosureDetails, normalizeLabels } = await loadModel();
 const date = '2025-01-01';
 assert.equal( disclosureDetails( { start: date } ), 'Start date 2025-01-01' );
 assert.equal( disclosureDetails( { end: date } ), 'End date 2025-01-01' );
 const labels = normalizeLabels( { startDate: 'Inicio', endDate: 'Fin' } );
 assert.equal( disclosureDetails( { start: date, end: date }, labels ), 'Inicio 2025-01-01 · Fin 2025-01-01' );
} );

test( 'image discovery deduplicates featured and nested images and skips video', async () => {
	const { findPostImages } = await loadModel();
	const blocks = [
		{
			name: 'core/gallery',
			innerBlocks: [
				{ name: 'core/image', attributes: { id: 2, alt: 'Trail sketch' } },
				{ name: 'core/image', attributes: { id: 2, alt: 'Crop' } },
				{ name: 'core/image', attributes: { id: 3, alt: 'Map' } },
			],
		},
		{ name: 'core/cover', attributes: { id: 4, backgroundType: 'video' } },
		{ name: 'core/cover', attributes: { id: 5 } },
		{
			name: 'core/media-text',
			attributes: { mediaType: 'image', mediaId: 6 },
		},
	];
	assert.deepEqual( findPostImages( blocks, 2 ), [
		{ id: 2, alt: 'Trail sketch' },
		{ id: 3, alt: 'Map' },
		{ id: 5, alt: '' },
		{ id: 6, alt: '' },
	] );
} );

test( 'image disclosures preserve zero and notes without assigning a post level', async () => {
	const { normalizeAttributes, getVisibleRows } = await loadModel();
	const imageCredits = [
		null,
		{ label: ' ', level: '4' },
		{ label: 'Incomplete', level: '9' },
	];
	assert.equal( getVisibleRows( { imageCredits } ).any, false );
	imageCredits.push(
		{ label: 'Photo', level: '0' },
		{ label: 'Map', note: 'Sketch' }
	);
	const safe = normalizeAttributes( { imageCredits } );
	assert.equal( safe.imageCredits.length, 2 );
	assert.equal( safe.imageCredits[ 0 ].level, '0' );
	assert.equal( safe.imageCredits[ 1 ].level, '' );
	assert.equal( safe.mediaLevel, '' );
	assert.equal( getVisibleRows( safe ).media, true );
} );

test( 'copied image credits keep public wording but need an explicit local link', async () => {
	const { imageEntries, linkedImage, publishedImages } = await loadModel();
	const site = 'a'.repeat( 64 );
	const images = [ { id: 12, alt: 'New photo' } ];
	const [ credit ] = imageEntries( [
		{ id: 12, site, label: 'Cover', note: 'My sketch' },
	] );
	assert.equal( linkedImage( credit, images, site ), images[ 0 ] );
	assert.equal( linkedImage( credit, images, 'b'.repeat( 64 ) ), undefined );
	assert.equal( linkedImage( credit, images, '' ), undefined );
	assert.equal( linkedImage( credit, [], site ), undefined );
	assert.equal( linkedImage( { ...credit, site: '' }, images, '' ), undefined );
	assert.equal( publishedImages( [ credit ] )[ 0 ].note, 'My sketch' );
	assert.equal( imageEntries( [ { site: 'private address' } ] )[ 0 ].site, '' );
} );

test( 'an unlabeled nested image can be located without saving its editor ID', async () => {
	const { findPostImages, imageEntries } = await loadModel();
	const [ image ] = findPostImages( [
		{
			name: 'core/gallery',
			innerBlocks: [
				{ name: 'core/image', clientId: 'first', attributes: { id: 17 } },
				{ name: 'core/image', clientId: 'second', attributes: { id: 17 } },
			],
		},
	], 17 );
	assert.equal( image.clientId, 'first' );
	assert.equal( Object.hasOwn( imageEntries( [ image ] )[ 0 ], 'clientId' ), false );
} );

test( 'imported credits publish only the first complete entry per site and attachment', async () => {
	const { publishedImages, imageEntries } = await loadModel();
	const cover = { id: 12, site: 'a'.repeat( 64 ), label: 'Cover', level: '0' };
	const entries = [
		{ ...cover, label: ' ' },
		cover,
		{ ...cover, level: '4' },
		{ ...cover, site: 'b'.repeat( 64 ), label: 'Another site' },
		{ ...cover, id: 0, label: 'Manual one' },
		{ ...cover, id: 0, label: 'Manual two' },
	];
	assert.equal( imageEntries( entries ).length, entries.length );
	const visible = publishedImages( entries );
	assert.deepEqual(
		visible.map( ( item ) => item.label ),
		[ 'Cover', 'Another site', 'Manual one', 'Manual two' ]
	);
	assert.equal( visible[ 0 ].level, '0' );
	assert.equal( publishedImages( entries.slice( 2 ) )[ 0 ].level, '4' );
} );

test( 'credit storage preserves literal entities and nested review text', async () => {
	const { storeCredits, readCredits } = await loadModel();
	const rows = [
		{
			label: 'Map <draft>',
			statement: 'A & B &lt;',
			review: { method: 'Exposure < 2s, ISO > 400' },
		},
	];
	assert.deepEqual( readCredits( rows ), rows );
	const stored = storeCredits( rows );
	assert.doesNotMatch( JSON.stringify( stored ), /[<>]/ );
	assert.deepEqual( readCredits( stored ), rows );
	assert.deepEqual( storeCredits( readCredits( stored ) ), stored );
} );

test( 'credit comments omit unknown properties while keeping unfinished editor input', async () => {
	const { storeCredits, storeImageCredits, readCredits } = await loadModel();
	const draft = { label: 'Map <draft>', rangeStart: '01:', sourceUrl: 'https://', review: { method: 'A & B' } };
	const [ stored ] = storeCredits( [ { ...draft, originalNames: 'private', role: { hidden: 'private' }, review: { ...draft.review, transcript: 'private' } } ] );
	assert.deepEqual( readCredits( [ stored ] ), [ draft ] );
	const images = storeImageCredits( [ { id: 4, note: 'A & B &lt;', originalNames: 'private', review: { reviewer: 'private' } } ] );
	assert.equal( readCredits( images )[ 0 ].note, 'A & B &lt;' );
	assert.doesNotMatch( JSON.stringify( [ stored, images ] ), /private/ );
} );
