/**
 * Pure domain model for Post Colophon Block.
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
 * Formats the row text for a level, e.g. `AIL 2: Human created, major AI augmentation`.
 * Returns `''` for an unset level so nothing ever reads "AIL 0" by default.
 *
 * @param {unknown}                level  Raw level.
 * @param {Object<string, string>} labels Optional map of level to translated label.
 * @return {string} Row text or empty string.
 */
export function formatLevelText( level, labels ) {
	const safe = normalizeLevel( level );
	if ( safe === '' ) {
		return '';
	}

	const label =
		labels && typeof labels[ safe ] === 'string'
			? labels[ safe ]
			: AIL_LEVELS[ safe ].label;

	return `AIL ${ safe }: ${ label }`;
}

/**
 * Builds the short level hint shown inside a collapsed `<summary>`,
 * e.g. `Text AIL 2 · Media AIL 4`.
 *
 * @param {unknown} textLevel  Raw text level.
 * @param {unknown} mediaLevel Raw media level.
 * @param {Object}  words      Optional translated `{ text, media }` prefixes.
 * @return {string} Hint text or empty string when neither level is set.
 */
export function getSummaryHint( textLevel, mediaLevel, words ) {
	const textWord = words && words.text ? words.text : 'Text';
	const mediaWord = words && words.media ? words.media : 'Media';
	const parts = [];
	const safeText = normalizeLevel( textLevel );
	const safeMedia = normalizeLevel( mediaLevel );

	if ( safeText !== '' ) {
		parts.push( `${ textWord } AIL ${ safeText }` );
	}
	if ( safeMedia !== '' ) {
		parts.push( `${ mediaWord } AIL ${ safeMedia }` );
	}

	return parts.join( ' · ' );
}

/**
 * Resolves the license for display.
 *
 * @param {unknown} license       Raw license key.
 * @param {unknown} licenseCustom Raw custom license text.
 * @return {{ key: string, label: string, url: string } | null} License display data or null.
 */
export function getLicenseDisplay( license, licenseCustom ) {
	const key = normalizeLicense( license );
	if ( key === '' ) {
		return null;
	}

	if ( key === 'custom' ) {
		const text =
			typeof licenseCustom === 'string' ? licenseCustom.trim() : '';
		return text ? { key, label: text, url: '' } : null;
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
		processNote: asString( raw.processNote ),
		sourcesNote: asString( raw.sourcesNote ),
		license: normalizeLicense( raw.license ),
		licenseCustom: asString( raw.licenseCustom ).trim(),
		linkScale: raw.linkScale === true,
		collapsible,
		startOpen: collapsible && raw.startOpen === true,
	};
}

/**
 * Reports which rows have content to render.
 *
 * @param {Object} attributes Raw or normalized block attributes.
 * @return {{ text: boolean, media: boolean, sources: boolean, license: boolean, process: boolean, any: boolean }} Visible rows.
 */
export function getVisibleRows( attributes ) {
	const safe = normalizeAttributes( attributes );
	const rows = {
		text: safe.textLevel !== '',
		media: safe.mediaLevel !== '' || hasVisibleText( safe.mediaNote ),
		sources: hasVisibleText( safe.sourcesNote ),
		license: getLicenseDisplay( safe.license, safe.licenseCustom ) !== null,
		process: hasVisibleText( safe.processNote ),
	};
	rows.any = Object.values( rows ).some( Boolean );
	return rows;
}
