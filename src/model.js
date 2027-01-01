/**
 * Pure domain model for Trail Imprint – Post Colophon.
 * Zero WordPress runtime imports so the Node test runner executes it directly.
 */

export const AIL_SCALE_URL =
	'https://danielmiessler.com/blog/ai-influence-level-ail';

/**
 * AI Influence Level (AIL) v2.0 by Daniel Miessler, levels 0 to 6.
 * `label` is the level name; `rule` is the plain-language test for it.
 */
export const AIL_LEVELS = Object.freeze( {
	0: Object.freeze( {
		label: 'Human created, no AI involved',
		rule: 'Nothing in the text came from an AI.',
	} ),
	1: Object.freeze( {
		label: 'Human created, minor AI assistance',
		rule: 'An AI only tidied the text (proofreading, grammar, transcript cleanup).',
	} ),
	2: Object.freeze( {
		label: 'Human created, major AI augmentation',
		rule: 'An AI added to text a human wrote.',
	} ),
	3: Object.freeze( {
		label: 'AI created, human full structure',
		rule: 'An AI wrote it inside a structure a human fully laid out.',
	} ),
	4: Object.freeze( {
		label: 'AI created, human basic idea',
		rule: 'An AI wrote it from a basic idea a human brought.',
	} ),
	5: Object.freeze( {
		label: 'AI created, human request',
		rule: 'A human asked for it, and the AI came up with the idea.',
	} ),
	6: Object.freeze( {
		label: 'AI initiated, no human involvement',
		rule: 'Nobody asked; the AI decided the piece should exist.',
	} ),
} );

/** Allowed level values. The empty string means "not shown". */
export const VALID_LEVELS = Object.freeze( [
	'',
	'0',
	'1',
	'2',
	'3',
	'4',
	'5',
	'6',
] );

export const LICENSES = Object.freeze( {
	'cc-by-4.0': Object.freeze( {
		label: 'CC BY 4.0',
		url: 'https://creativecommons.org/licenses/by/4.0/',
	} ),
	'cc-by-sa-4.0': Object.freeze( {
		label: 'CC BY-SA 4.0',
		url: 'https://creativecommons.org/licenses/by-sa/4.0/',
	} ),
	'cc-by-nc-4.0': Object.freeze( {
		label: 'CC BY-NC 4.0',
		url: 'https://creativecommons.org/licenses/by-nc/4.0/',
	} ),
	'cc-by-nd-4.0': Object.freeze( {
		label: 'CC BY-ND 4.0',
		url: 'https://creativecommons.org/licenses/by-nd/4.0/',
	} ),
	'cc0-1.0': Object.freeze( {
		label: 'CC0 1.0',
		url: 'https://creativecommons.org/publicdomain/zero/1.0/',
	} ),
	'all-rights-reserved': Object.freeze( {
		label: 'All rights reserved',
		url: '',
	} ),
	custom: Object.freeze( {
		label: 'Custom',
		url: '',
	} ),
} );

export const VALID_LICENSES = Object.freeze( [
	'',
	...Object.keys( LICENSES ),
] );

export const VALID_HEADING_LEVELS = Object.freeze( [ 2, 3, 4 ] );

export const DEFAULT_HEADING = 'How this post was made';

export function disclosureTypes( suggestions, entries ) {
	const choices = new Map();
	for ( const label of [
		...suggestions,
		...entries.map( ( item ) => item.type ),
	] ) {
		if ( typeof label !== 'string' || ! label.trim() ) {
			continue;
		}
		const key = label.trim().toLowerCase();
		if ( ! choices.has( key ) ) {
			choices.set( key, label.trim() );
		}
	}
	return Array.from( choices.values() );
}

export function disclosureDetails( item, labels = DEFAULT_LABELS ) {
	return [
		item.type,
		item.organization,
		item.role,
		item.status,
		item.start && `${ labels.startDate } ${ item.start }`,
		item.end && `${ labels.endDate } ${ item.end }`,
	]
		.filter( Boolean )
		.join( ' · ' );
}

export function normalizeDisclosures( raw ) {
	const seen = new Set();
	const result = [];
	for ( const item of Array.isArray( raw ) ? raw : [] ) {
		if (
			! item ||
			typeof item.id !== 'string' ||
			! /^[a-z0-9-]+$/i.test( item.id ) ||
			seen.has( item.id ) ||
			typeof item.title !== 'string' ||
			! item.title.trim() ||
			typeof item.text !== 'string' ||
			! item.text.trim()
		) {
			continue;
		}
		seen.add( item.id );
		const details = {};
		for ( const key of [
			'type',
			'organization',
			'role',
			'status',
			'start',
			'end',
		] ) {
			if ( typeof item[ key ] === 'string' && item[ key ].trim() ) {
				details[ key ] = item[ key ].trim();
			}
		}
		result.push( {
			...details,
			id: item.id,
			title: item.title.trim(),
			text: item.text.trim(),
		} );
	}
	return result;
}

export const REVIEW_FIELDS = [
	'reviewer',
	'reviewDate',
	'testedVersion',
	'verifiedSteps',
];

/**
 * English fallback strings for everything save() prints that isn't an attribute
 * the author typed. The editor copies the current locale's strings into the
 * `labels` attribute once at insert, so saved markup never depends on locale
 * data loaded later. Templates use sprintf-style positional placeholders.
 */
export const DEFAULT_LABELS = Object.freeze( {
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
	level0: AIL_LEVELS[ 0 ].label,
	level1: AIL_LEVELS[ 1 ].label,
	level2: AIL_LEVELS[ 2 ].label,
	level3: AIL_LEVELS[ 3 ].label,
	level4: AIL_LEVELS[ 4 ].label,
	level5: AIL_LEVELS[ 5 ].label,
	level6: AIL_LEVELS[ 6 ].label,
	hintText: 'Text',
	hintMedia: 'Media',
	hintFormat: '%1$s AIL %2$s',
	levelFormat: 'AIL %1$s: %2$s',
	levelFormatExpanded: 'AI Influence Level (AIL) %1$s: %2$s',
	summary: 'Show details',
	scaleLink: 'About the AI Influence Level scale',
	allRightsReserved: 'All rights reserved',
} );

export const LABEL_KEYS = Object.freeze( Object.keys( DEFAULT_LABELS ) );

/**
 * Fills a sprintf-style template. Supports `%1$s`-style positional and plain
 * `%s` placeholders, and `%%` for a literal percent sign. Kept here, free of
 * locale data, so save() output depends only on attributes.
 *
 * @param {string}        template Template string.
 * @param {Array<string>} args     Replacement values.
 * @return {string} Filled string.
 */
export function formatTemplate( template, args ) {
	let next = 0;
	return String( template ).replace(
		/%(?:(\d+)\$)?([sd%])/g,
		( match, position, type ) => {
			if ( type === '%' ) {
				return '%';
			}
			const index = position ? Number( position ) - 1 : next++;
			return index >= 0 && index < args.length
				? String( args[ index ] )
				: '';
		}
	);
}

/**
 * Merges a stored labels object over the English defaults. Only known keys
 * with non-empty string values are kept.
 *
 * @param {unknown} raw Stored `labels` attribute.
 * @return {Object<string, string>} Complete labels map.
 */
export function normalizeLabels( raw ) {
	const source = raw && typeof raw === 'object' ? raw : {};
	const labels = {};
	for ( const key of LABEL_KEYS ) {
		const value = source[ key ];
		labels[ key ] =
			typeof value === 'string' && value.trim() !== ''
				? value
				: DEFAULT_LABELS[ key ];
	}
	return labels;
}

/**
 * Normalizes an AIL level to `''` or `'0'`–`'6'`.
 * Anything outside the allowlist becomes `''` so an unset or bad value never claims a level.
 *
 * @param {unknown} raw Raw level value.
 * @return {string} Valid level string or empty string.
 */
export function normalizeLevel( raw ) {
	let candidate = '';
	if ( typeof raw === 'string' ) {
		candidate = raw.trim();
	} else if ( typeof raw === 'number' && Number.isInteger( raw ) ) {
		candidate = String( raw );
	}

	if ( candidate !== '' && VALID_LEVELS.includes( candidate ) ) {
		return candidate;
	}

	return '';
}

/**
 * Normalizes a license key against the allowlist.
 *
 * @param {unknown} raw Raw license key.
 * @return {string} Valid license key or empty string.
 */
export function normalizeLicense( raw ) {
	if ( typeof raw === 'string' && VALID_LICENSES.includes( raw ) ) {
		return raw;
	}

	return '';
}

/**
 * Normalizes the heading level attribute strictly to 2, 3, or 4.
 *
 * @param {unknown} raw Raw heading level.
 * @return {number} Valid heading level.
 */
export function normalizeHeadingLevel( raw ) {
	const parsed =
		typeof raw === 'number' ||
		( typeof raw === 'string' && raw.trim() !== '' )
			? Number( raw )
			: NaN;

	if (
		Number.isInteger( parsed ) &&
		VALID_HEADING_LEVELS.includes( parsed )
	) {
		return parsed;
	}

	return 2;
}

/**
 * Normalizes a block instance ID to safe identifier characters.
 *
 * @param {unknown} raw Raw instance identifier.
 * @return {string} Sanitized identifier or empty string.
 */
export function normalizeInstanceId( raw ) {
	if ( typeof raw !== 'string' ) {
		return '';
	}

	return raw
		.trim()
		.replace( /[^A-Za-z0-9_-]/g, '' )
		.slice( 0, 64 );
}

/**
 * Generates a unique safe identifier for a block instance.
 *
 * @return {string} Safe unique identifier.
 */
export function createInstanceId() {
	const cryptoApi =
		typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;

	if ( cryptoApi && typeof cryptoApi.randomUUID === 'function' ) {
		return cryptoApi.randomUUID().replace( /-/g, '' ).slice( 0, 12 );
	}

	const timePart = Date.now().toString( 36 );
	const randPart = Math.random().toString( 36 ).slice( 2, 8 );
	return `${ timePart }${ randPart }`;
}

/**
 * Strips HTML tags and whitespace entities to determine visible text.
 *
 * @param {unknown} raw Raw HTML or plain text string.
 * @return {string} Plain normalized text.
 */
export function stripHtmlTags( raw ) {
	if ( typeof raw !== 'string' ) {
		return '';
	}

	return raw
		.replace( /<br\s*\/?>/gi, ' ' )
		.replace( /<[^>]*>/g, '' )
		.replace( /&nbsp;|&#160;|&#x0*a0;/gi, ' ' )
		.replace( /\s+/g, ' ' )
		.trim();
}

/**
 * Checks whether a rich-text value has visible text after tag stripping.
 *
 * @param {unknown} raw Raw rich-text string.
 * @return {boolean} True when the value has visible text.
 */
export function hasVisibleText( raw ) {
	return stripHtmlTags( raw ).length > 0;
}

/**
 * Returns the English label for a level, or `''` when the level is unset or invalid.
 *
 * @param {unknown} level Raw level.
 * @return {string} Level label.
 */
export function getLevelLabel( level ) {
	const safe = normalizeLevel( level );
	return safe === '' ? '' : AIL_LEVELS[ safe ].label;
}

/**
 * Returns the English rule line for a level, or `''` when unset.
 *
 * @param {unknown} level Raw level.
 * @return {string} Level rule.
 */
export function getLevelRule( level ) {
	const safe = normalizeLevel( level );
	return safe === '' ? '' : AIL_LEVELS[ safe ].rule;
}

/**
 * Formats the row text for a level, e.g. `AIL 2: Human created, major AI augmentation`,
 * or with `expanded` set, `AI Influence Level (AIL) 2: ...`.
 * Returns `''` for an unset level so nothing ever reads "AIL 0" by default.
 *
 * @param {unknown} level    Raw level.
 * @param {Object}  labels   Labels map (see DEFAULT_LABELS); missing keys fall back to English.
 * @param {boolean} expanded Whether to spell out the acronym.
 * @return {string} Row text or empty string.
 */
export function formatLevelText( level, labels, expanded = false ) {
	const safe = normalizeLevel( level );
	if ( safe === '' ) {
		return '';
	}

	const map = normalizeLabels( labels );
	return formatTemplate(
		expanded ? map.levelFormatExpanded : map.levelFormat,
		[ safe, map[ `level${ safe }` ] ]
	);
}

/**
 * Builds the level hints shown inside a collapsed `<summary>`,
 * e.g. `[ 'Text AIL 2', 'Media AIL 4' ]`.
 *
 * @param {unknown} textLevel  Raw text level.
 * @param {unknown} mediaLevel Raw media level.
 * @param {Object}  labels     Labels map; missing keys fall back to English.
 * @return {Array<string>} Hint parts, empty when neither level is set.
 */
export function getSummaryHintParts( textLevel, mediaLevel, labels ) {
	const map = normalizeLabels( labels );
	const parts = [];
	const safeText = normalizeLevel( textLevel );
	const safeMedia = normalizeLevel( mediaLevel );

	if ( safeText !== '' ) {
		parts.push(
			formatTemplate( map.hintFormat, [ map.hintText, safeText ] )
		);
	}
	if ( safeMedia !== '' ) {
		parts.push(
			formatTemplate( map.hintFormat, [ map.hintMedia, safeMedia ] )
		);
	}

	return parts;
}

/**
 * Joins the summary hint parts as plain text, e.g. `Text AIL 2 · Media AIL 4`.
 *
 * @param {unknown} textLevel  Raw text level.
 * @param {unknown} mediaLevel Raw media level.
 * @param {Object}  labels     Labels map.
 * @return {string} Hint text or empty string.
 */
export function getSummaryHint( textLevel, mediaLevel, labels ) {
	return getSummaryHintParts( textLevel, mediaLevel, labels ).join( ' · ' );
}

/**
 * Resolves the license for display.
 * For `custom`, `label` is the author's rich-text HTML value.
 *
 * @param {unknown} license       Raw license key.
 * @param {unknown} licenseCustom Raw custom license rich text.
 * @param {Object}  labels        Labels map; supplies "All rights reserved".
 * @return {{ key: string, label: string, url: string } | null} License display data or null.
 */
export function getLicenseDisplay( license, licenseCustom, labels ) {
	const key = normalizeLicense( license );
	if ( key === '' ) {
		return null;
	}

	if ( key === 'custom' ) {
		return hasVisibleText( licenseCustom )
			? { key, label: licenseCustom, url: '' }
			: null;
	}

	if ( key === 'all-rights-reserved' ) {
		return {
			key,
			label: normalizeLabels( labels ).allRightsReserved,
			url: '',
		};
	}

	return { key, label: LICENSES[ key ].label, url: LICENSES[ key ].url };
}

/**
 * Normalizes every attribute the save function reads.
 *
 * @param {Object} attributes Raw block attributes.
 * @return {Object} Sanitized attributes.
 */
export function normalizeAttributes( attributes ) {
	const raw = attributes && typeof attributes === 'object' ? attributes : {};
	const asString = ( value ) => ( typeof value === 'string' ? value : '' );
	const collapsible = raw.collapsible === true;

	return {
		instanceId: normalizeInstanceId( raw.instanceId ),
		heading: asString( raw.heading ).trim(),
		headingLevel: normalizeHeadingLevel( raw.headingLevel ),
		textLevel: normalizeLevel( raw.textLevel ),
		mediaLevel: normalizeLevel( raw.mediaLevel ),
		mediaNote: asString( raw.mediaNote ),
		imageCredits: publishedImages( raw.imageCredits ),
		disclosures: normalizeDisclosures( raw.disclosures ),
		reviewer: asString( raw.reviewer ).trim(),
		reviewDate: asString( raw.reviewDate ).trim(),
		testedVersion: asString( raw.testedVersion ).trim(),
		verifiedSteps: asString( raw.verifiedSteps ).trim(),
		processNote: asString( raw.processNote ),
		sourcesNote: asString( raw.sourcesNote ),
		license: normalizeLicense( raw.license ),
		licenseCustom: asString( raw.licenseCustom ).trim(),
		linkScale: raw.linkScale === true,
		labels: normalizeLabels( raw.labels ),
		collapsible,
		startOpen: collapsible && raw.startOpen === true,
	};
}

/**
 * Reports which rows have content to render.
 *
 * @param {Object} attributes Raw or normalized block attributes.
 * @return {{ text: boolean, media: boolean, sources: boolean, license: boolean, process: boolean, disclosures: boolean, review: boolean, any: boolean }} Visible rows.
 */
export function getVisibleRows( attributes ) {
	const safe = normalizeAttributes( attributes );
	const rows = {
		text: safe.textLevel !== '',
		media:
			safe.mediaLevel !== '' ||
			hasVisibleText( safe.mediaNote ) ||
			safe.imageCredits.length > 0,
		sources: hasVisibleText( safe.sourcesNote ),
		license: getLicenseDisplay( safe.license, safe.licenseCustom ) !== null,
		disclosures: safe.disclosures.length > 0,
		review: REVIEW_FIELDS.some( ( key ) => safe[ key ] !== '' ),
		process: hasVisibleText( safe.processNote ),
	};
	rows.any = Object.values( rows ).some( Boolean );
	return rows;
}

export function findPostImages( blocks, featuredId ) {
	const images = new Map();
	function add( id, alt, clientId ) {
		if ( ! Number.isSafeInteger( id ) || id <= 0 ) {
			return;
		}
		const image = images.get( id ) || { id, alt: '' };
		if ( ! image.alt && typeof alt === 'string' ) {
			image.alt = alt.trim();
		}
		if ( ! image.clientId && typeof clientId === 'string' ) {
			image.clientId = clientId;
		}
		images.set( id, image );
	}
	add( featuredId );
	function visit( list ) {
		for ( const {
			name,
			attributes: a = {},
			innerBlocks,
			clientId,
		} of list || [] ) {
			if (
				name === 'core/image' ||
				( name === 'core/cover' && a.backgroundType !== 'video' )
			) {
				add( a.id, a.alt, clientId );
			} else if (
				name === 'core/media-text' &&
				a.mediaType === 'image'
			) {
				add( a.mediaId, a.mediaAlt, clientId );
			}
			visit( innerBlocks );
		}
	}
	visit( blocks );
	return Array.from( images.values() );
}

export function imageEntries( value ) {
	if ( ! Array.isArray( value ) ) {
		return [];
	}
	const string = ( field ) => ( typeof field === 'string' ? field : '' );
	return value
		.filter( ( item ) => item && typeof item === 'object' )
		.map( ( item ) => ( {
			id: Number.isSafeInteger( item.id ) && item.id > 0 ? item.id : 0,
			site: /^[a-f0-9]{64}$/.test( string( item.site ) ) ? item.site : '',
			label: string( item.label ),
			level: normalizeLevel( item.level ),
			note: string( item.note ),
			...( /^[a-f0-9]{64}$/.test( string( item.imageDigest ) )
				? { imageDigest: item.imageDigest }
				: {} ),
		} ) );
}

export function duplicateImages( entries ) {
	const seen = new Set();
	const duplicates = new Set();
	for ( const entry of entries ) {
		if ( ! entry.id || ! entry.site || ! hasImageCredit( entry ) ) {
			continue;
		}
		const key = entry.site + ':' + entry.id;
		if ( seen.has( key ) ) {
			duplicates.add( entry );
		}
		seen.add( key );
	}
	return duplicates;
}

function hasImageCredit( entry ) {
	return entry.label.trim() && ( entry.level !== '' || entry.note.trim() );
}

export function publishedImages( value ) {
	const entries = imageEntries( value );
	const duplicates = duplicateImages( entries );
	return entries.filter(
		( item ) => hasImageCredit( item ) && ! duplicates.has( item )
	);
}

export function linkedImage( item, images, site ) {
	if ( ! site || item.site !== site || ! item.id ) {
		return undefined;
	}
	return images.find( ( image ) => image.id === item.id );
}

// WordPress filters comment attributes as HTML for Authors. Escape plain text
// once at the storage boundary, leaving legacy and literal entity text intact.
function mapCreditText( record, transform ) {
	const copy = { ...record };
	for ( const [ key, value ] of Object.entries( copy ) ) {
		if ( typeof value === 'string' ) {
			copy[ key ] = transform( value );
		} else if ( key === 'review' && value && typeof value === 'object' ) {
			copy.review = mapCreditText( value, transform );
		}
	}
	return copy;
}

function escapeCredits( entries ) {
	return entries.map( ( entry ) => ( {
		...mapCreditText( entry, ( text ) =>
			text
				.replaceAll( '&', '&amp;' )
				.replaceAll( '<', '&lt;' )
				.replaceAll( '>', '&gt;' )
		),
		escapedText: true,
	} ) );
}

export function storeImageCredits( entries ) {
	return escapeCredits( imageEntries( entries ) );
}

// Keep partially typed URLs, dates and times editable without copying arbitrary
// imported properties into the next block comment.
const creditFields = [
	'id',
	'targetType',
	'site',
	'anchor',
	'blockType',
	'rangeStart',
	'rangeEnd',
	'language',
	'location',
	'label',
	'statement',
	'contributor',
	'role',
	'level',
	'digitalSourceType',
	'sourceLabel',
	'sourceUrl',
	'license',
	'licenseCustom',
	'withheld',
	'libraryId',
	'libraryVersion',
];
const reviewFields = [
	'reviewer',
	'date',
	'environment',
	'method',
	'limits',
	'targetDigest',
	'sourceDigest',
	'reviewedTargetKey',
];

function textFields( record, fields ) {
	const result = {};
	for ( const field of fields ) {
		if ( typeof record[ field ] === 'string' ) {
			result[ field ] = record[ field ];
		}
	}
	return result;
}

export function storeCredits( entries ) {
	return escapeCredits(
		entries
			.filter( ( item ) => item && typeof item === 'object' )
			.map( ( item ) => {
				const credit = textFields( item, creditFields );
				if ( typeof item.level === 'number' ) {
					credit.level = normalizeLevel( item.level );
				}
				if (
					Number.isSafeInteger( item.attachmentId ) &&
					item.attachmentId > 0
				) {
					credit.attachmentId = item.attachmentId;
				}
				if ( item.review && typeof item.review === 'object' ) {
					credit.review = textFields( item.review, reviewFields );
				}
				return credit;
			} )
	);
}

export function readCredits( entries ) {
	if ( ! Array.isArray( entries ) ) {
		return [];
	}
	return entries.map( ( entry ) => {
		if ( entry?.escapedText !== true ) {
			return entry;
		}
		const copy = mapCreditText( entry, ( text ) =>
			text
				.replaceAll( '&lt;', '<' )
				.replaceAll( '&gt;', '>' )
				.replaceAll( '&amp;', '&' )
		);
		delete copy.escapedText;
		return copy;
	} );
}
