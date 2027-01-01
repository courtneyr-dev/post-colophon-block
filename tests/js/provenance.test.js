'use strict';

const test = require( 'node:test' );
const assert = require( 'node:assert/strict' );

const loadContributions = () => import( '../../src/contributions-model.js' );
const loadReview = () => import( '../../src/review-state.js' );
const loadStandards = () => import( '../../src/standards.js' );
const loadExport = () => import( '../../src/export.js' );
const loadInspect = () => import( '../../src/local-inspect.js' );

/**
 * Helper to enrich discovered targets with live SHA-256 digests.
 *
 * @param {Array<Object>} targets Raw discovered targets.
 * @return {Promise<Array<Object>>} Enriched targets.
 */
async function enrichTargets( targets ) {
	const { computeTargetDigests } = await loadReview();
	return Promise.all(
		targets.map( async ( target ) => ( {
			...target,
			...( await computeTargetDigests( target ) ),
		} ) )
	);
}

test( 'acceptance story tracks footage, 02:14-02:48 Spanish voice, sketch, code review, and redaction without leaking names', async () => {
	const {
		contributionEntries,
		findPostTargets,
		formatContributionScope,
		publishedContributions,
	} = await loadContributions();
	const { computeTargetDigests, evaluateReviewState } = await loadReview();
	const { collectExportableRecords, exportToCsv, exportToJson } =
		await loadExport();

	const site = 'a'.repeat( 64 );
	const originalBlocks = [
		{
			name: 'core/video',
			clientId: 'vid-1',
			attributes: { id: 101, src: '/wp-content/uploads/tutorial.mp4' },
		},
		{
			name: 'core/image',
			clientId: 'img-cover',
			attributes: { id: 102, alt: 'Cover illustration' },
		},
		{
			name: 'core/code',
			clientId: 'code-1',
			attributes: {
				anchor: 'register-sample',
				content: 'register_block_type( __DIR__ . "/build" );',
			},
		},
		{
			name: 'core/image',
			clientId: 'img-screen',
			attributes: { id: 103, alt: 'Account settings screen' },
		},
	];

	const targetsBefore = await enrichTargets(
		findPostTargets( originalBlocks, 102 )
	);
	const codeTarget = targetsBefore.find(
		( t ) => t.anchor === 'register-sample'
	);
	const codeDigest = await computeTargetDigests( codeTarget );

	// Synthetic canary that must never survive normalization or enter exports.
	const rawContributions = [
		{
			id: 'footage',
			targetType: 'video',
			attachmentId: 101,
			site,
			label: 'Tutorial footage',
			level: '0',
			statement: 'I recorded the WordPress tutorial footage myself.',
		},
		{
			id: 'spanish-voice',
			targetType: 'audio',
			attachmentId: 101,
			site,
			rangeStart: '02:14',
			rangeEnd: '02:48',
			language: 'Spanish',
			label: 'Spanish narration',
			statement:
				'Only the Spanish narration from 02:14 to 02:48 uses a synthetic voice.',
		},
		{
			id: 'cover',
			targetType: 'image',
			attachmentId: 102,
			site,
			label: 'Cover illustration',
			statement: 'The cover illustration came from my sketch.',
		},
		{
			id: 'code-sample',
			targetType: 'code',
			anchor: 'register-sample',
			blockType: 'core/code',
			label: 'Block registration code',
			statement: 'Sample code for registering a block.',
			review: {
				reviewer: 'Courtney',
				date: '2026-12-31',
				environment: 'WordPress 7.2',
				method: 'Save and reopen in block editor',
				limits: 'Tested on WordPress 7.2 only.',
				targetDigest: codeDigest.targetDigest,
				sourceDigest: codeDigest.sourceDigest,
				reviewedTargetKey: codeDigest.targetKey,
			},
		},
		{
			id: 'screenshot',
			targetType: 'image',
			attachmentId: 103,
			site,
			label: 'Account settings screenshot',
			withheld: 'I replaced customer names in the screenshot.',
			privateCanary: 'SECRET_CUSTOMER_ALICE_9941',
		},
	];

	const normalized = contributionEntries( rawContributions );
	const published = publishedContributions( rawContributions );
	assert.equal( published.length, 5 );
	assert.equal( published[ 0 ].level, '0' );
	// Never infer an AI level on Spanish voice, sketch, code, or screenshot.
	assert.equal( published[ 1 ].level, '' );
	assert.equal( published[ 2 ].level, '' );
	assert.equal( published[ 3 ].level, '' );
	assert.equal( published[ 4 ].level, '' );
	assert.equal(
		formatContributionScope( published[ 1 ] ),
		'Spanish, 02:14–02:48'
	);

	// Canary must be stripped at normalization boundary and never appear in exports.
	const serializedNorm = JSON.stringify( normalized );
	assert.equal(
		serializedNorm.includes( 'SECRET_CUSTOMER_ALICE_9941' ),
		false
	);
	const records = collectExportableRecords( [], rawContributions );
	assert.equal(
		exportToCsv( records ).includes( 'SECRET_CUSTOMER_ALICE_9941' ),
		false
	);
	assert.equal(
		exportToJson( records ).includes( 'SECRET_CUSTOMER_ALICE_9941' ),
		false
	);

	// Before edit: code sample review is current.
	assert.equal(
		evaluateReviewState( normalized[ 3 ], targetsBefore, site ).status,
		'reviewed'
	);

	// Edit ONLY the code sample.
	const editedBlocks = originalBlocks.map( ( b ) =>
		b.attributes.anchor === 'register-sample'
			? {
					...b,
					attributes: {
						...b.attributes,
						content:
							'register_block_type( __DIR__ . "/build", array() );',
					},
				}
			: b
	);
	const targetsAfter = await enrichTargets(
		findPostTargets( editedBlocks, 102 )
	);

	const codeState = evaluateReviewState(
		normalized[ 3 ],
		targetsAfter,
		site
	);
	assert.equal( codeState.status, 'changed-content' );
	assert.match( codeState.reason, /linked content changed/i );

	// Other contributions are untouched, and published statement stays intact.
	assert.equal(
		evaluateReviewState( normalized[ 0 ], targetsAfter, site ).status,
		'unchecked'
	);
	assert.equal(
		publishedContributions( normalized )[ 3 ].review.environment,
		'WordPress 7.2'
	);

	// Reverting the code edit restores the reviewed state cleanly.
	const targetsReverted = await enrichTargets(
		findPostTargets( originalBlocks, 102 )
	);
	assert.equal(
		evaluateReviewState( normalized[ 3 ], targetsReverted, site ).status,
		'reviewed'
	);
} );

test( 'review freshness separates unrelated edits, changed source, missing, duplicate anchors, cross-site copies, and external blind spots', async () => {
	const { contributionEntries, findPostTargets } = await loadContributions();
	const { computeTargetDigests, evaluateReviewState } = await loadReview();

	const siteA = 'a'.repeat( 64 );
	const siteB = 'b'.repeat( 64 );
	const blocks = [
		{
			name: 'core/code',
			clientId: 'c1',
			attributes: { anchor: 'sample-a', content: 'echo 1;' },
		},
		{
			name: 'core/paragraph',
			clientId: 'p1',
			attributes: { anchor: 'other', content: 'Unrelated text' },
		},
		{
			name: 'core/image',
			clientId: 'i1',
			attributes: {
				id: 55,
				url: 'https://example.test/v1.png',
				alt: 'Chart',
			},
		},
		{
			name: 'core/embed',
			clientId: 'e1',
			attributes: {
				anchor: 'third-party-chart',
				url: 'https://charts.example.org/embed/1',
			},
		},
	];
	const targets = await enrichTargets( findPostTargets( blocks, 0 ) );
	const codeDigest = await computeTargetDigests(
		targets.find( ( t ) => t.anchor === 'sample-a' )
	);
	const imgDigest = await computeTargetDigests(
		targets.find( ( t ) => t.attachmentId === 55 )
	);

	const [ codeItem, imgItem, embedItem ] = contributionEntries( [
		{
			id: 'code-1',
			targetType: 'code',
			anchor: 'sample-a',
			label: 'Sample A',
			review: {
				reviewer: 'Lee',
				date: '2026-12-01',
				targetDigest: codeDigest.targetDigest,
				sourceDigest: codeDigest.sourceDigest,
				reviewedTargetKey: codeDigest.targetKey,
			},
		},
		{
			id: 'img-1',
			targetType: 'image',
			attachmentId: 55,
			site: siteA,
			label: 'Chart',
			review: {
				reviewer: 'Lee',
				date: '2026-12-01',
				targetDigest: imgDigest.targetDigest,
				sourceDigest: imgDigest.sourceDigest,
				reviewedTargetKey: imgDigest.targetKey,
			},
		},
		{
			id: 'embed-1',
			targetType: 'url',
			anchor: 'third-party-chart',
			label: 'External chart',
			review: {
				reviewer: 'Lee',
				date: '2026-12-01',
				limits: 'Provider can update this chart.',
			},
		},
	] );

	// 1. Unrelated edit keeps code review valid.
	const unrelatedEdited = await enrichTargets(
		findPostTargets(
			blocks.map( ( b ) =>
				b.clientId === 'p1'
					? {
							...b,
							attributes: { ...b.attributes, content: 'Edited' },
						}
					: b
			),
			0
		)
	);
	assert.equal(
		evaluateReviewState( codeItem, unrelatedEdited, siteA ).status,
		'reviewed'
	);

	const { reviewEntry, publishedContributions } = await loadContributions();
	for ( const anchor of [ 'sample-.a', 'sample-aé', '#sample-a' ] ) {
		const imported = { ...codeItem, anchor };
		assert.equal(
			evaluateReviewState( reviewEntry( imported ), targets, siteA ).status,
			'missing'
		);
		assert.equal(
			publishedContributions( [ imported ] )[ 0 ].anchor,
			'sample-a'
		);
		const renamed = await enrichTargets(
			findPostTargets( [
				{
					...blocks[ 0 ],
					attributes: { ...blocks[ 0 ].attributes, anchor },
				},
			] )
		);
		assert.equal(
			evaluateReviewState( codeItem, renamed, siteA ).status,
			'missing',
			anchor
		);
	}
	const longId = 'a'.repeat( 81 );
	assert.equal(
		findPostTargets( [
			{ name: 'core/heading', attributes: { anchor: longId } },
		] ).length,
		0
	);

	// 2. Duplicate anchor triggers ambiguous.
	const duplicated = await enrichTargets(
		findPostTargets(
			[
				...blocks,
				{
					name: 'core/code',
					clientId: 'c2',
					attributes: { anchor: 'sample-a', content: 'echo 2;' },
				},
			],
			0
		)
	);
	assert.equal(
		evaluateReviewState( codeItem, duplicated, siteA ).status,
		'ambiguous'
	);

	// 3. Missing block triggers missing without deleting wording.
	const removed = await enrichTargets(
		findPostTargets(
			blocks.filter( ( b ) => b.clientId !== 'c1' ),
			0
		)
	);
	assert.equal(
		evaluateReviewState( codeItem, removed, siteA ).status,
		'missing'
	);

	// 4. Changed image source URL triggers changed-source.
	const changedSrc = await enrichTargets(
		findPostTargets(
			blocks.map( ( b ) =>
				b.clientId === 'i1'
					? {
							...b,
							attributes: {
								...b.attributes,
								url: 'https://example.test/v2.png',
							},
						}
					: b
			),
			0
		)
	);
	assert.equal(
		evaluateReviewState( imgItem, changedSrc, siteA ).status,
		'changed-source'
	);

	// 5. Cross-site copy with same attachment ID triggers ambiguous.
	assert.equal(
		evaluateReviewState( imgItem, targets, siteB ).status,
		'ambiguous'
	);

	// 6. Media review explicitly discloses same-URL replacement blind spot.
	const imgOk = evaluateReviewState( imgItem, targets, siteA );
	assert.equal( imgOk.status, 'reviewed' );
	assert.match( imgOk.blindSpot, /same URL/i );

	// 7. External embed is always unverifiable with blind spot explanation.
	const embedState = evaluateReviewState( embedItem, targets, siteA );
	assert.equal( embedState.status, 'unverifiable' );
	assert.match( embedState.blindSpot, /remote source|external/i );
} );

test( 'timecode ranges reject inverted, equal, partial, and malformed intervals without affecting neighbors', async () => {
	const { normalizeTimeRange, parseTimecode, publishedContributions } =
		await loadContributions();

	assert.equal( parseTimecode( '02:14' ), 134 );
	assert.equal( parseTimecode( '1:02:48' ), 3768 );
	assert.equal( parseTimecode( '02:75' ), null );
	assert.equal( parseTimecode( '-01:00' ), null );

	assert.deepEqual( normalizeTimeRange( '02:14', '02:48' ), {
		start: '02:14',
		end: '02:48',
		valid: true,
		error: '',
	} );
	assert.equal( normalizeTimeRange( '02:48', '02:14' ).valid, false );
	assert.equal( normalizeTimeRange( '02:14', '02:14' ).valid, false );
	assert.equal( normalizeTimeRange( '02:14', '' ).valid, false );
	assert.equal( normalizeTimeRange( '', '02:48' ).valid, false );
	assert.equal( normalizeTimeRange( '', '' ).valid, true );

	// An invalid range entry stays unpublished while a valid neighboring entry publishes.
	const published = publishedContributions( [
		{
			id: 'bad',
			targetType: 'audio',
			rangeStart: '02:48',
			rangeEnd: '02:14',
			label: 'Broken range',
			statement: 'Should not publish while inverted.',
		},
		{
			id: 'good',
			targetType: 'audio',
			rangeStart: '00:00',
			rangeEnd: '00:12',
			label: 'Opening re-recording',
			statement:
				'I re-recorded the first 12 seconds after the interview.',
		},
	] );
	assert.equal( published.length, 1 );
	assert.equal( published[ 0 ].id, 'good' );
} );

test( 'export enforces snapshot stability, formula neutralization, multilingual UTF-8, and excludes private/editor fields', async () => {
	const {
		beginExportSession,
		collectExportableRecords,
		escapeCsvCell,
		exportToCsv,
		exportToJson,
	} = await loadExport();

	const site = 'f'.repeat( 64 );
	const imageCredits = [
		{ id: 1, site, label: 'Draft only', level: '', note: '' },
		{
			id: 2,
			site,
			label: 'Photo, "hero"',
			level: '0',
			note: 'Line 1\nLine 2 — café 日本語',
			clientId: 'secret-client-id',
		},
	];
	const contributions = [
		{
			id: 'c1',
			digitalSourceType: 'digitalCapture',
			targetType: 'data',
			label: '=SUM(A1:A2)',
			statement: '+cmd|calc',
			withheld: 'Names removed',
			review: {
				reviewer: 'Ana',
				date: '2026-12-31',
				targetDigest: 'd'.repeat( 64 ),
				sourceDigest: 'e'.repeat( 64 ),
			},
		},
	];

	const session = beginExportSession( imageCredits, contributions );
	assert.equal( session.choices.length, 2 );

	// Editing an incomplete draft without completing it leaves selection intact.
	const editedIncomplete = [
		{ ...imageCredits[ 0 ], label: 'Still draft' },
		imageCredits[ 1 ],
	];
	const selected = session.select(
		editedIncomplete,
		contributions,
		new Set( [ 0, 1 ] )
	);
	assert.equal( selected.length, 2 );

	// Completing the earlier draft shifts indices -> session rejects stale selection!
	const completedEarlier = [
		{ ...imageCredits[ 0 ], note: 'Now complete' },
		imageCredits[ 1 ],
	];
	assert.throws(
		() =>
			session.select( completedEarlier, contributions, new Set( [ 0 ] ) ),
		/Review changed credits before exporting/
	);

	// All 8 formula prefixes (including whitespace, invisible BOM/ZWSP, and fullwidth).
	for ( const dangerous of [
		'=1+1',
		'+2+2',
		'-3+3',
		'@SUM(A1)',
		'  =cmd',
		'\uFEFF=cmd',
		'\u200B+cmd',
		'＝1+1',
		'＋1',
		'－1',
		'＠SUM',
	] ) {
		assert.match( escapeCsvCell( dangerous ), /^"'/ );
	}
	assert.equal( escapeCsvCell( 'Plain text' ), '"Plain text"' );

	const csv = exportToCsv( selected );
	const json = exportToJson( selected, {
		includeSchema: true,
		imageCredits,
		contributions,
	} );
	assert.match( csv, /"Photo, ""hero"""/ );
	assert.match( csv, /Line 1\nLine 2 — café 日本語/ );
	assert.match( csv, /"'=SUM\(A1:A2\)"/ );
	assert.match( csv, /"'\+cmd\|calc"/ );
	// JSON preserves unescaped original text.
	const parsedJson = JSON.parse( json );
	assert.equal( 'schemaImageObjects' in parsedJson, false );
	assert.equal( 'digitalSourceTypeUri' in parsedJson.records[ 1 ], false );
	assert.doesNotMatch( csv, /digitalSourceTypeUri|digitalCapture/ );
	assert.doesNotMatch(
		exportToJson( session.select( imageCredits, contributions, [ 0 ] ) ),
		/Ana|SUM/
	);
	assert.equal( parsedJson.records[ 1 ].label, '=SUM(A1:A2)' );
	// Neither CSV nor JSON leaks site key, digests, attachment IDs, or client IDs.
	for ( const secret of [
		site,
		'd'.repeat( 64 ),
		'e'.repeat( 64 ),
		'secret-client-id',
		'Draft only',
	] ) {
		assert.equal( csv.includes( secret ), false );
		assert.equal( json.includes( secret ), false );
	}
	assert.equal( collectExportableRecords( [], [] ).length, 0 );
} );

test( 'Schema.org ImageObject mapping separates creators, per-image licenses, IPTC URIs, and omits post-author fallback', async () => {
	const { toSchemaImageObjects } = await loadStandards();
	const contributions = [
		{
			id: 'photo-jo',
			targetType: 'image',
			label: 'Cover photo',
			contributor: 'Jo',
			statement: 'Jo retains all rights to the cover.',
			license: 'all-rights-reserved',
			digitalSourceType: 'digitalCapture',
		},
		{
			id: 'art-anon',
			targetType: 'image',
			label: 'Header illustration',
			statement: 'Generated from a sketch.',
			license: 'cc-by-4.0',
			digitalSourceType: 'trainedAlgorithmicMedia',
			sourceUrl: 'https://example.org/original-sketch',
			review: {
				reviewer: 'Lee',
				date: '2026-12-31',
			},
		},
		{
			id: 'code-skip',
			targetType: 'code',
			label: 'Code snippet',
			statement: 'Not an image.',
		},
	];

	const objects = toSchemaImageObjects( [], contributions );
	assert.equal( objects.length, 2 );
	assert.deepEqual( objects[ 0 ].creator, { '@type': 'Person', name: 'Jo' } );
	assert.equal( 'license' in objects[ 0 ], false );
	assert.equal(
		objects[ 0 ].digitalSourceType,
		'https://cv.iptc.org/newscodes/digitalsourcetype/digitalCapture'
	);
	// Control: omitted creator MUST NOT fall back to post author or reviewer.
	assert.equal( 'creator' in objects[ 1 ], false );
	assert.equal(
		objects[ 1 ].license,
		'https://creativecommons.org/licenses/by/4.0/'
	);
	assert.equal(
		objects[ 1 ].digitalSourceType,
		'https://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia'
	);
	assert.equal(
		objects[ 1 ].isBasedOn,
		'https://example.org/original-sketch'
	);
	// Human review stays out of Schema.org ImageObject output.
	assert.equal( JSON.stringify( objects ).includes( 'Lee' ), false );
} );

test( 'local inspection handles firefly-habitat.jpg, plain jumb/c2pa text, real JUMBF box, XMP, denied access, cross-origin, and ignored Range headers', async () => {
	const {
		MAX_INSPECT_BYTES,
		detectC2paJumbfBox,
		inspectFilenameHints,
		inspectLocalImage,
		isSameOriginUrl,
		parseXmpMetadata,
	} = await loadInspect();

	// 1. Misleading filename firefly-habitat.jpg must NOT trigger AI hint or infer AIL.
	const firefly = inspectFilenameHints(
		'https://site.test/wp-content/uploads/firefly-habitat.jpg'
	);
	assert.deepEqual( firefly.matches, [] );
	assert.equal( firefly.inferredLevel, '' );
	assert.equal( firefly.advisoryOnly, true );

	// Conservative unambiguous tool name still stays advisory with empty level.
	const mj = inspectFilenameHints( '/uploads/midjourney-banner.png' );
	assert.deepEqual( mj.matches, [ 'Midjourney' ] );
	assert.equal( mj.inferredLevel, '' );

	// 2. Plain text containing "jumb" and "c2pa" is NOT a valid binary JUMBF box.
	const plainBytes = new TextEncoder().encode(
		'JPEG comment mentioning jumb and c2pa in plain ASCII text only.'
	);
	assert.equal( detectC2paJumbfBox( plainBytes ), false );

	// 3. Valid binary JUMBF superbox (jumb -> jumd -> C2PA UUID) is detected, never marked verified.
	const validJumbf = new Uint8Array( 40 );
	const view = new DataView( validJumbf.buffer );
	view.setUint32( 0, 40, false );
	validJumbf.set( [ 0x6a, 0x75, 0x6d, 0x62 ], 4 ); // 'jumb'
	view.setUint32( 8, 32, false );
	validJumbf.set( [ 0x6a, 0x75, 0x6d, 0x64 ], 12 ); // 'jumd'
	validJumbf.set(
		[
			0xd8, 0xfe, 0xc3, 0xd6, 0x1b, 0x0e, 0x48, 0x3c, 0x92, 0x97, 0x58,
			0x28, 0x87, 0x7e, 0xc4, 0x81,
		],
		16
	);
	assert.equal( detectC2paJumbfBox( validJumbf ), true );

	// 4. Embedded XMP packet extraction.
	const xmpSample = `<x:xmpmeta><rdf:RDF><rdf:Description
		iptcExt:DigitalSourceType="https://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia"
		photoshop:Credit="Jo / North Desk"
		xmp:CreatorTool="Illustration Studio">
		<dc:creator><rdf:Seq><rdf:li>Jo</rdf:li></rdf:Seq></dc:creator>
		<xmpRights:UsageTerms><rdf:Alt><rdf:li>CC BY 4.0</rdf:li></rdf:Alt></xmpRights:UsageTerms>
	</rdf:Description></rdf:RDF></x:xmpmeta>`;
	const parsedXmp = parseXmpMetadata( xmpSample );
	assert.equal( parsedXmp.digitalSourceType, 'trainedAlgorithmicMedia' );
	assert.equal( parsedXmp.credit, 'Jo / North Desk' );
	assert.equal( parsedXmp.creator, 'Jo' );
	assert.equal( parsedXmp.usageTerms, 'CC BY 4.0' );
	assert.equal( parsedXmp.creatorTool, 'Illustration Studio' );

	// 5. Same-origin check blocks external hosts and unsafe schemes.
	assert.equal(
		isSameOriginUrl( '/wp-content/uploads/a.jpg', 'https://site.test' ),
		true
	);
	assert.equal(
		isSameOriginUrl( 'https://cdn.other.test/a.jpg', 'https://site.test' ),
		false
	);
	assert.equal(
		isSameOriginUrl( 'javascript:alert(1)', 'https://site.test' ),
		false
	);

	// 6. Cross-origin fetch is refused without calling fetchImpl.
	let fetched = false;
	const cross = await inspectLocalImage( 'https://other.test/a.jpg', {
		pageOrigin: 'https://site.test',
		fetchImpl: () => {
			fetched = true;
		},
	} );
	assert.equal( cross.status, 'blocked-cross-origin' );
	assert.equal( fetched, false );

	// 7. Denied access (403) returns clean status.
	const denied = await inspectLocalImage( '/uploads/private.jpg', {
		pageOrigin: 'https://site.test',
		fetchImpl: async () => ( { status: 403, ok: false } ),
	} );
	assert.equal( denied.status, 'denied' );

	// 8. Ignored Range header (200 OK with 200 KB stream) stops at MAX_INSPECT_BYTES (64 KB).
	let chunksPulled = 0;
	let cancelled = false;
	const bigPayload = new Uint8Array( 200000 );
	const xmpBytes = new TextEncoder().encode( xmpSample );
	bigPayload.set( validJumbf, 0 );
	bigPayload.set( xmpBytes, 64 );
	const stream = new ReadableStream( {
		pull( controller ) {
			const start = chunksPulled * 16384;
			if ( start >= bigPayload.length ) {
				controller.close();
				return;
			}
			chunksPulled++;
			controller.enqueue( bigPayload.subarray( start, start + 16384 ) );
		},
		cancel() {
			cancelled = true;
		},
	} );
	const bounded = await inspectLocalImage( '/uploads/firefly-habitat.jpg', {
		pageOrigin: 'https://site.test',
		fetchImpl: async () => ( {
			status: 200,
			ok: true,
			body: stream,
		} ),
	} );
	assert.equal( bounded.status, 'ok' );
	assert.equal( bounded.rangeHonored, false );
	assert.equal( bounded.bytesRead, MAX_INSPECT_BYTES );
	assert.equal( cancelled, true );
	assert.equal( bounded.c2paContainerFound, true );
	assert.equal( bounded.c2paVerified, false );
	assert.equal( bounded.inferredLevel, '' );
	assert.deepEqual( bounded.filenameHints.matches, [] );
	assert.equal( bounded.xmp.digitalSourceType, 'trainedAlgorithmicMedia' );
} );

test( 'all 36 Coverage.md use cases publish accurately through the shared model and reject their risky near-matches', async () => {
	const {
		contributionEntries,
		formatContributionScope,
		normalizeSafeUrl,
		publishedContributions,
	} = await loadContributions();
	const { evaluateReviewState } = await loadReview();
	const { collectExportableRecords } = await loadExport();

	// 36 distinct fixtures matching every row across the 9 groups of Coverage.md.
	const fixtures = [
		// 1. Audio and video (4)
		{
			id: 'av1',
			targetType: 'audio',
			rangeStart: '00:00',
			rangeEnd: '00:12',
			label: 'Interview opening',
			statement:
				'I re-recorded the first 12 seconds after the interview.',
		},
		{
			id: 'av2',
			targetType: 'audio',
			language: 'Spanish',
			rangeStart: '02:14',
			rangeEnd: '02:48',
			label: 'Spanish narration',
			statement:
				'Only the Spanish narration in this interval uses a synthetic voice.',
		},
		{
			id: 'av3',
			targetType: 'audio',
			label: 'Field recording and theme',
			contributor: 'Jo',
			role: 'Field recording',
			statement: 'Jo recorded the birds. Sam composed the theme.',
		},
		{
			id: 'av4',
			targetType: 'video',
			rangeStart: '01:00',
			rangeEnd: '01:45',
			label: 'Installation demo',
			statement: 'I played the installation at twice its recorded speed.',
		},
		// 2. Reporting (4)
		{
			id: 'rep1',
			targetType: 'block-anchor',
			anchor: 'results',
			location: 'Paragraph 2',
			label: 'Interviewee summary',
			statement: 'I summarized the interviewee’s reply in paragraph two.',
		},
		{
			id: 'rep2',
			targetType: 'block-anchor',
			anchor: 'stat-18',
			location: 'Table 4',
			label: '18% figure',
			sourceLabel: 'Table 4',
			sourceUrl: 'https://example.org/report#table-4',
			statement: 'Table 4 supports the 18% figure.',
		},
		{
			id: 'rep3',
			targetType: 'manual',
			label: 'Archive search scope',
			review: {
				reviewer: 'Author',
				date: '2026-12-31',
				method: 'Searched 2025 archive',
				limits: 'Excluded undated entries.',
			},
		},
		{
			id: 'rep4',
			targetType: 'block-anchor',
			anchor: 'vote-count',
			label: 'Vote count correction',
			sourceLabel: 'Revised minutes',
			sourceUrl: 'https://example.org/minutes-revised',
			statement:
				'The revised minutes list 17 votes. I previously reported 16.',
		},
		// 3. Data (4)
		{
			id: 'dat1',
			targetType: 'block-anchor',
			anchor: 'poll-chart',
			label: 'Survey chart axis',
			statement: 'The axis starts at 40%. Of 50 replies, 24 said yes.',
		},
		{
			id: 'dat2',
			targetType: 'block-anchor',
			anchor: 'results-table',
			label: 'Table cleaning',
			review: {
				reviewer: 'Author',
				date: '2026-12-31',
				method: 'Removed two duplicate rows',
				limits: 'Kept blanks as unknown.',
			},
		},
		{
			id: 'dat3',
			targetType: 'image',
			label: 'Route map',
			contributor: 'Jo',
			role: 'Cartographer',
			withheld: 'I rounded the route endpoints.',
			exactCoordinates: '40.7128,-74.0060',
		},
		{
			id: 'dat4',
			targetType: 'block-anchor',
			anchor: 'rate-calc',
			label: 'Rate calculator example',
			statement: 'Three hours at $20 per hour gives $60 before tax.',
		},
		// 4. Development (4)
		{
			id: 'dev1',
			targetType: 'code',
			anchor: 'reg-block',
			label: 'Registration example',
			statement: 'AI drafted the sample.',
			review: {
				reviewer: 'Author',
				date: '2026-12-31',
				environment: 'WordPress 7.2',
				method: 'Save and reopen',
				limits: 'Checked on WordPress 7.2 only.',
			},
		},
		{
			id: 'dev2',
			targetType: 'code',
			anchor: 'cli-out',
			label: 'Terminal output',
			statement: 'This example omits eight repeated lines.',
		},
		{
			id: 'dev3',
			targetType: 'url',
			label: 'Playground blueprint',
			sourceLabel: 'Demo blueprint',
			sourceUrl: 'https://example.org/blueprint.json',
			statement:
				'The demo uses sample orders and a mock payment service.',
		},
		{
			id: 'dev4',
			targetType: 'block-anchor',
			anchor: 'bench',
			label: 'Benchmark series',
			review: {
				reviewer: 'Author',
				date: '2026-12-31',
				environment: 'PHP 8.2',
				method: 'Median of five warm-cache runs',
				limits: 'Single local machine.',
			},
		},
		// 5. Accessibility (4)
		{
			id: 'a11y1',
			targetType: 'image',
			label: 'Diagram alt text',
			contributor: 'Jo',
			statement: 'Jo wrote the description.',
			review: {
				reviewer: 'Lee',
				date: '2026-12-31',
				method: 'Compared alt text with diagram',
			},
		},
		{
			id: 'a11y2',
			targetType: 'video',
			rangeStart: '00:00',
			rangeEnd: '03:20',
			label: 'Caption speaker names',
			review: {
				reviewer: 'Author',
				date: '2026-12-31',
				method: 'Corrected speaker names through 03:20',
				limits: 'Timing remains unchecked.',
			},
		},
		{
			id: 'a11y3',
			targetType: 'block-anchor',
			anchor: 'intro-es-mx',
			language: 'es-MX',
			label: 'Spanish introduction',
			review: {
				reviewer: 'Ana',
				date: '2026-12-31',
				limits: 'Reviewed es-MX introduction only.',
			},
		},
		{
			id: 'a11y4',
			targetType: 'manual',
			label: 'Dialog focus check',
			review: {
				reviewer: 'Author',
				date: '2026-12-31',
				environment: 'VoiceOver and Safari',
				method: 'Opened and closed dialog via keyboard',
				limits: 'Focus failed to return on close.',
			},
		},
		// 6. Education (4)
		{
			id: 'edu1',
			targetType: 'manual',
			label: 'Advance review copy',
			statement:
				'The publisher supplied an advance copy. Pages refer to that edition.',
		},
		{
			id: 'edu2',
			targetType: 'block-anchor',
			anchor: 'scripture-1',
			label: 'Scripture excerpt',
			statement:
				'The quotation uses the 1917 edition. The commentary is mine.',
		},
		{
			id: 'edu3',
			targetType: 'manual',
			label: 'Workshop adaptation',
			contributor: 'Jo',
			statement:
				'I shortened Jo’s exercise for a 30-minute class. I haven’t taught it yet.',
		},
		{
			id: 'edu4',
			targetType: 'page-slide',
			location: 'Answers 1–5',
			label: 'Quiz answer key',
			statement: 'AI suggested distractors.',
			review: {
				reviewer: 'Lee',
				date: '2026-12-31',
				method: 'Checked answers 1–5',
				limits: 'Not piloted with learners.',
			},
		},
		// 7. Files and interactive media (4)
		{
			id: 'file1',
			targetType: 'page-slide',
			location: 'Slides 1–12',
			label: 'HTML slide alternative',
			sourceLabel: 'HTML version',
			sourceUrl: 'https://example.org/slides-html',
			statement: 'The HTML version covers slides 1–12.',
		},
		{
			id: 'file2',
			targetType: 'page-slide',
			location: 'Columns A–C',
			label: 'Worksheet cells',
			statement:
				'Column C contains projections. Columns A and B contain observations.',
		},
		{
			id: 'file3',
			targetType: 'manual',
			label: '3D vessel model',
			statement:
				'I reconstructed the missing handle and doubled the model scale.',
		},
		{
			id: 'file4',
			targetType: 'url',
			label: 'Third-party chart embed',
			sourceLabel: 'External chart',
			sourceUrl: 'https://charts.example.org/live/9',
			review: {
				reviewer: 'Author',
				date: '2026-12-01',
				limits: 'Provider can update this chart at any time.',
			},
		},
		// 8. People and rights (4)
		{
			id: 'pr1',
			targetType: 'manual',
			label: 'Data and charts',
			contributor: 'Kim',
			role: 'Data curation; Visualization',
			statement: 'Kim collected data and produced the charts.',
		},
		{
			id: 'pr2',
			targetType: 'manual',
			label: 'Sponsor review',
			statement: 'The sponsor saw a draft and had no approval rights.',
		},
		{
			id: 'pr3',
			targetType: 'manual',
			label: 'Product roundup relationships',
			statement:
				'I borrowed A, received B as a gift and earn commission on C.',
		},
		{
			id: 'pr4',
			targetType: 'image',
			label: 'Cover photograph rights',
			contributor: 'Jo',
			license: 'all-rights-reserved',
			statement:
				'The article uses CC BY. Jo retains all rights to the cover.',
		},
		// 9. Privacy and uncertainty (4)
		{
			id: 'priv1',
			targetType: 'image',
			label: 'Customer screenshot',
			withheld: 'I replaced customer names in the screenshot.',
			originalNames: 'Bob Smith',
		},
		{
			id: 'priv2',
			targetType: 'manual',
			label: 'Composite scenario',
			withheld: 'This scenario combines three experiences.',
		},
		{
			id: 'priv3',
			targetType: 'manual',
			label: 'AI workflow stages',
			statement:
				'I used AI for search terms and wrote the conclusion myself.',
		},
		{
			id: 'priv4',
			targetType: 'manual',
			label: 'Sampling limits',
			review: {
				reviewer: 'Author',
				date: '2026-12-31',
				method: 'Checked 4 of 20 entries',
				limits: 'The remaining 16 entries are unchecked.',
			},
		},
	];

	assert.equal( fixtures.length, 36 );
	const entries = contributionEntries( fixtures );
	const published = publishedContributions( fixtures );
	assert.equal( published.length, 36 );

	// Privacy canaries stripped cleanly across all 36 records and exports.
	const { storeCredits } = await import( '../../src/model.js' );
	const allJson = JSON.stringify( [
		entries,
		storeCredits( fixtures ),
		collectExportableRecords( [], fixtures ),
	] );
	assert.equal( allJson.includes( '40.7128,-74.0060' ), false );
	assert.equal( allJson.includes( 'Bob Smith' ), false );

	// Unsafe URLs rejected.
	assert.equal( normalizeSafeUrl( 'javascript:alert(1)' ), '' );

	// Scope checks.
	assert.equal(
		formatContributionScope( published[ 1 ] ),
		'Spanish, 02:14–02:48'
	);
	assert.equal(
		formatContributionScope( published[ 18 ] ),
		'es-MX, #intro-es-mx'
	);
	assert.equal( formatContributionScope( published[ 24 ] ), 'Slides 1–12' );

	// External embed review cannot claim verified current state.
	assert.equal(
		evaluateReviewState( entries[ 27 ], [], '' ).status,
		'unverifiable'
	);

	// No AI level invented for any of the 36 cases (including priv3 mentioning "AI").
	assert.equal(
		published.every( ( item ) => item.level === '' ),
		true
	);

	// All 36 export cleanly with zero private fields.
	const exported = collectExportableRecords( [], fixtures );
	assert.equal( exported.length, 36 );
} );

test( 'group review follows nested edits and ignores editor IDs', async () => {
	const { findPostTargets } = await loadContributions();
	const group = ( content, clientId ) =>
		findPostTargets( [
			{
				name: 'core/group',
				attributes: { anchor: 'demo' },
				innerBlocks: [
					{ name: 'core/code', attributes: { content }, clientId },
				],
			},
		] )[ 0 ];
	assert.equal(
		group( 'old', 'first' ).content,
		group( 'old', 'second' ).content
	);
	assert.notEqual(
		group( 'old', 'first' ).content,
		group( 'new', 'first' ).content
	);
} );

test( 'image anchors count for ambiguity but cannot replace a reviewed passage', async () => {
	const { contributionTargets } = await loadContributions();
	const { evaluateReviewState } = await loadReview();
	const code = {
		name: 'core/code',
		attributes: { anchor: 'demo', content: 'old' },
	};
	const image = { name: 'core/image', attributes: { anchor: 'demo', id: 3 } };
	const discover = ( blocks ) =>
		enrichTargets( contributionTargets( blocks ) );
	const [ target ] = await discover( [ code ] );
	const entry = {
		anchor: 'demo',
		targetType: 'code',
		review: {
			reviewer: 'Lee',
			date: '2026-12-31',
			reviewedTargetKey: target.targetKey,
			targetDigest: target.targetDigest,
			sourceDigest: target.sourceDigest,
		},
	};
	const status = async ( blocks ) =>
		evaluateReviewState( entry, await discover( blocks ), '' ).status;
	assert.equal( await status( [ code ] ), 'reviewed' );
	assert.equal( await status( [ code, image ] ), 'ambiguous' );
	assert.equal( await status( [ image ] ), 'missing' );
} );

test( 'field recording and composition keep separate roles after a credit edit', async () => {
	const { readCredits, storeCredits } = await import( '../../src/model.js' );
	const { beginExportSession } = await loadExport();
	const credits = [
		{
			id: 'birds',
			targetType: 'audio',
			label: 'Birdsong',
			contributor: 'Jo',
			role: 'Field recording',
			statement: 'Jo recorded the birds.',
		},
		{
			id: 'music',
			targetType: 'audio',
			label: 'Theme',
			contributor: 'Sam',
			role: 'Composer',
			statement: 'Sam composed the theme.',
		},
	];
	const saved = readCredits( storeCredits( credits ) );
	const session = beginExportSession( [], saved );
	for ( const [ index, expected ] of credits.entries() ) {
		const selected = session.select( [], saved, [ index ] );
		assert.equal( selected.length, 1 );
		const { contributor, role, statement } = selected[ 0 ];
		assert.equal( contributor, expected.contributor );
		assert.equal( role, expected.role );
		assert.equal( statement, expected.statement );
	}
	const revised = readCredits(
		storeCredits( [
			saved[ 0 ],
			{ ...saved[ 1 ], statement: 'Sam revised the theme.' },
		] )
	);
	assert.throws(
		() => session.select( [], revised, [ 0 ] ),
		/Review changed credits/
	);
	assert.deepEqual(
		beginExportSession( [], revised ).select( [], revised, [ 0 ] ),
		session.select( [], saved, [ 0 ] )
	);
} );

test( 'rewriting contributions preserves numeric AI levels including zero', async () => {
	const { storeCredits, readCredits } = await import( '../../src/model.js' );
	const { publishedContributions } = await loadContributions();
	const entries = [ 0, 1, 2, 3, 4, 5, 6, 7, undefined ].map( ( level ) => ( {
		label: 'Narration',
		level,
	} ) );
	assert.deepEqual(
		publishedContributions( readCredits( storeCredits( entries ) ) ).map(
			( item ) => item.level
		),
		[ '0', '1', '2', '3', '4', '5', '6' ]
	);
} );

test( 'shared image checks follow changes without publishing private source data', async () => {
	const { imageReviewInputs, imageReviewKey, sha256Hex } = await loadReview();
	const { imageEntries, publishedImages } =
		await import( '../../src/model.js' );
	const media = {
		id: 12,
		source_url: 'https://example.org/private.jpg',
		modified_gmt: '2026-12-31',
	};
	const photo = {
		name: 'core/image',
		attributes: { id: 12, alt: 'Photo', url: media.source_url },
	};
	const crop = {
		name: 'core/cover',
		attributes: { ...photo.attributes, focalPoint: { x: 0.2, y: 0.5 } },
	};
	const key = ( blocks, asset = media ) =>
		imageReviewKey(
			12,
			imageReviewInputs( blocks, [ 12 ] ).get( 12 ),
			asset
		);
	assert.equal( imageReviewInputs( [ photo ], [] ).size, 0 );
	assert.equal( imageReviewInputs( [ photo ], [ 13 ] ).size, 0 );
	assert.equal(
		imageReviewInputs( [ photo, crop ], [ 12 ] ).get( 12 ).size,
		2
	);
	const { findPostImages } = await import( '../../src/model.js' );
	const coverOnly = key( [ crop ] );
	const featuredUses = imageReviewInputs( [ crop ], [ 12 ], 12 );
	assert.equal( findPostImages( [ crop ], 12 ).length, 1 );
	assert.equal( featuredUses.size, 1 );
	assert.equal( featuredUses.get( 12 ).size, 2 );
	assert.notEqual(
		imageReviewKey( 12, featuredUses.get( 12 ), media ),
		coverOnly
	);
	for ( const featured of [ 0, 13 ] ) {
		const uses = imageReviewInputs( [ crop ], [ 12 ], featured );
		assert.equal( uses.size, 1 );
		assert.equal( imageReviewKey( 12, uses.get( 12 ), media ), coverOnly );
	}
	const before = key( [ photo, crop ] );
	const withFocus = ( focalPoint ) =>
		key( [
			photo,
			{ ...crop, attributes: { ...crop.attributes, focalPoint } },
		] );
	assert.equal( before, withFocus( { y: 0.5, x: 0.2 } ) );
	assert.notEqual( before, withFocus( { y: 0.5, x: 0 } ) );
	assert.equal(
		before,
		key( [
			crop,
			photo,
			photo,
			{ name: 'core/paragraph', attributes: { content: 'other' } },
		] )
	);
	assert.notEqual(
		before,
		key( [ photo, crop ], { ...media, source_url: 'different' } )
	);
	assert.notEqual(
		before,
		key( [ photo, crop ], { ...media, modified_gmt: '2027-01-01' } )
	);
	assert.notEqual(
		before,
		key( [
			photo,
			{ ...crop, attributes: { ...crop.attributes, alt: 'Changed' } },
		] )
	);
	assert.equal( key( [ photo ], { ...media, id: 11 } ), '' );
	assert.equal( key( [ photo ], null ), '' );
	const imageDigest = await sha256Hex( before );
	const entries = imageEntries( [
		{
			id: 12,
			label: 'Map',
			note: 'By Jo',
			imageDigest,
			url: media.source_url,
		},
	] );
	assert.equal( entries[ 0 ].imageDigest, imageDigest );
	assert.doesNotMatch( JSON.stringify( entries ), /private.jpg/ );
	assert.equal( publishedImages( entries )[ 0 ].note, 'By Jo' );
	assert.doesNotMatch(
		JSON.stringify(
			( await loadExport() ).collectExportableRecords( entries, [] )
		),
		new RegExp( imageDigest )
	);
} );

test( 'only reusable wording travels between posts and refresh preserves local scope', async () => {
	const { creditTemplates, copyTemplate } = await loadContributions();
	const [ source ] = creditTemplates( [
		{
			id: 'workflow',
			label: 'Translation',
			statement: 'Checked by hand',
			contributor: 'Jo',
			role: 'Editor',
			anchor: 'original',
			site: 'a'.repeat( 64 ),
			attachmentId: 42,
			level: '0',
			sourceUrl: 'https://example.org/',
			review: { reviewer: 'Lee', date: '2026-12-31' },
			withheld: 'Local context',
		},
		{ label: 'Draft' },
	] );
	assert.deepEqual( Object.keys( source ), [
		'id',
		'label',
		'statement',
		'contributor',
		'role',
	] );
	const first = copyTemplate( source );
	const second = copyTemplate( source );
	assert.notEqual( first.id, second.id );
	const local = {
		...first,
		targetType: 'audio',
		statement: 'Override',
		rangeStart: '01:00',
		rangeEnd: '01:10',
		level: '2',
	};
	const changed = { ...source, statement: 'Revised' };
	assert.equal( second.statement, 'Checked by hand' );
	assert.deepEqual( copyTemplate( changed, local ), {
		...local,
		statement: 'Revised',
	} );
	assert.equal( local.statement, 'Override' );
} );
