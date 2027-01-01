/**
 * Pure domain model for per-contribution provenance records.
 * Zero WordPress runtime imports so the Node test runner executes it directly.
 */

import {
	createInstanceId,
	getLicenseDisplay,
	normalizeLevel,
	normalizeLicense,
} from './model.js';

export const TARGET_TYPES = Object.freeze( [
	'',
	'manual',
	'image',
	'audio',
	'video',
	'code',
	'block-anchor',
	'page-slide',
	'url',
] );

export const IPTC_DIGITAL_SOURCE_TYPES = Object.freeze( {
	trainedAlgorithmicMedia: Object.freeze( {
		uri: 'https://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia',
		label: 'Trained algorithmic media (AI-generated)',
	} ),
	compositeSynthetic: Object.freeze( {
		uri: 'https://cv.iptc.org/newscodes/digitalsourcetype/compositeSynthetic',
		label: 'Composite containing synthetic elements',
	} ),
	compositeWithTrainedAlgorithmicMedia: Object.freeze( {
		uri: 'https://cv.iptc.org/newscodes/digitalsourcetype/compositeWithTrainedAlgorithmicMedia',
		label: 'Composite with trained algorithmic media',
	} ),
	digitalCapture: Object.freeze( {
		uri: 'https://cv.iptc.org/newscodes/digitalsourcetype/digitalCapture',
		label: 'Original digital capture',
	} ),
	humanEdits: Object.freeze( {
		uri: 'https://cv.iptc.org/newscodes/digitalsourcetype/humanEdits',
		label: 'Human-edited media',
	} ),
} );

export const VALID_DIGITAL_SOURCE_TYPES = Object.freeze( [
	'',
	...Object.keys( IPTC_DIGITAL_SOURCE_TYPES ),
] );

/**
 * ANSI/NISO Z39.104-2022 CRediT 14 contributor roles offered as suggestions.
 * Authors may also enter plain custom roles.
 */
export const CREDIT_ROLES = Object.freeze( [
	'Conceptualization',
	'Data curation',
	'Formal analysis',
	'Funding acquisition',
	'Investigation',
	'Methodology',
	'Project administration',
	'Resources',
	'Software',
	'Supervision',
	'Validation',
	'Visualization',
	'Writing – original draft',
	'Writing – review & editing',
] );

const ALLOWED_BLOCK_TYPES = new Set( [
	'core/image',
	'core/audio',
	'core/video',
	'core/cover',
	'core/media-text',
	'core/code',
	'core/preformatted',
	'core/embed',
	'core/paragraph',
	'core/heading',
	'core/quote',
	'core/table',
	'core/list',
	'core/group',
	'core/file',
] );

/**
 * Converts unknown input into a plain string.
 *
 * @param {unknown} value Raw input.
 * @return {string} String value or empty string.
 */
function asString( value ) {
	return typeof value === 'string' ? value : '';
}

/**
 * Normalizes a 64-character lowercase SHA-256 hex digest.
 *
 * @param {unknown} raw Raw digest string.
 * @return {string} Lowercase hex digest or empty string.
 */
export function normalizeSha256( raw ) {
	const value = asString( raw ).trim().toLowerCase();
	return /^[a-f0-9]{64}$/.test( value ) ? value : '';
}

/**
 * Normalizes a contribution target type against the allowlist.
 *
 * @param {unknown} raw Raw target type.
 * @return {string} Allowlisted target type or empty string.
 */
export function normalizeTargetType( raw ) {
	const value = asString( raw ).trim();
	return TARGET_TYPES.includes( value ) ? value : '';
}

/**
 * Normalizes an explicit IPTC Digital Source Type key.
 *
 * @param {unknown} raw Raw key.
 * @return {string} Valid key or empty string.
 */
export function normalizeDigitalSourceType( raw ) {
	const value = asString( raw ).trim();
	return VALID_DIGITAL_SOURCE_TYPES.includes( value ) ? value : '';
}

/**
 * Normalizes an HTML block anchor ID without its leading `#`.
 *
 * @param {unknown} raw Raw anchor value.
 * @return {string} Safe anchor string or empty string.
 */
export function normalizeAnchor( raw ) {
	return asString( raw )
		.trim()
		.replace( /^#+/, '' )
		.replace( /[^A-Za-z0-9_-]/g, '' )
		.slice( 0, 80 );
}

/**
 * Normalizes an external or internal reference URL strictly to http/https.
 *
 * @param {unknown} raw Raw URL string.
 * @return {string} Safe URL string or empty string.
 */
export function normalizeSafeUrl( raw ) {
	const value = asString( raw ).trim();
	if ( ! value ) {
		return '';
	}
	for ( let i = 0; i < value.length; i++ ) {
		const code = value.charCodeAt( i );
		if ( code <= 31 || code === 127 ) {
			return '';
		}
	}
	try {
		const parsed = new URL( value );
		if (
			parsed.username ||
			parsed.password ||
			( parsed.protocol !== 'http:' && parsed.protocol !== 'https:' )
		) {
			return '';
		}
		return parsed.href;
	} catch {
		return '';
	}
}

/**
 * Parses an MM:SS or HH:MM:SS timecode into non-negative whole seconds.
 *
 * @param {unknown} raw Raw timecode string.
 * @return {number|null} Seconds or null when invalid.
 */
export function parseTimecode( raw ) {
	const value = asString( raw ).trim();
	if ( ! value ) {
		return null;
	}
	const parts = value.split( ':' );
	if ( parts.length !== 2 && parts.length !== 3 ) {
		return null;
	}
	if ( ! parts.every( ( part ) => /^\d{1,2}$/.test( part ) ) ) {
		return null;
	}
	const nums = parts.map( Number );
	if ( parts.length === 2 ) {
		const [ mins, secs ] = nums;
		if ( secs >= 60 ) {
			return null;
		}
		return mins * 60 + secs;
	}
	const [ hours, mins, secs ] = nums;
	if ( mins >= 60 || secs >= 60 ) {
		return null;
	}
	return hours * 3600 + mins * 60 + secs;
}

/**
 * Formats non-negative seconds as MM:SS or HH:MM:SS.
 *
 * @param {number} seconds Whole non-negative seconds.
 * @return {string} Formatted timecode.
 */
export function formatTimecode( seconds ) {
	const total = Math.max( 0, Math.floor( seconds ) );
	const hours = Math.floor( total / 3600 );
	const mins = Math.floor( ( total % 3600 ) / 60 );
	const secs = total % 60;
	const pad = ( n ) => String( n ).padStart( 2, '0' );
	return hours > 0
		? `${ pad( hours ) }:${ pad( mins ) }:${ pad( secs ) }`
		: `${ pad( mins ) }:${ pad( secs ) }`;
}

/**
 * Validates a time interval and rejects malformed, empty, or inverted ranges.
 *
 * @param {unknown} startRaw Start timecode.
 * @param {unknown} endRaw   End timecode.
 * @return {{ start: string, end: string, valid: boolean, error: string }} Validation result.
 */
export function normalizeTimeRange( startRaw, endRaw ) {
	const startText = asString( startRaw ).trim();
	const endText = asString( endRaw ).trim();
	if ( ! startText && ! endText ) {
		return { start: '', end: '', valid: true, error: '' };
	}
	const startSec = parseTimecode( startText );
	const endSec = parseTimecode( endText );
	if ( startSec === null || endSec === null || endSec <= startSec ) {
		return {
			start: startText,
			end: endText,
			valid: false,
			error: 'invalid-range',
		};
	}
	return {
		start: formatTimecode( startSec ),
		end: formatTimecode( endSec ),
		valid: true,
		error: '',
	};
}

/**
 * Validates an ISO calendar date (YYYY-MM-DD).
 *
 * @param {unknown} raw Raw date string.
 * @return {string} Valid YYYY-MM-DD date or empty string.
 */
export function normalizeIsoDate( raw ) {
	const value = asString( raw ).trim();
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec( value );
	if ( ! match ) {
		return '';
	}
	const year = Number( match[ 1 ] );
	const month = Number( match[ 2 ] );
	const day = Number( match[ 3 ] );
	const date = new Date( Date.UTC( year, month - 1, day ) );
	if (
		date.getUTCFullYear() !== year ||
		date.getUTCMonth() !== month - 1 ||
		date.getUTCDate() !== day
	) {
		return '';
	}
	return value;
}

/**
 * Normalizes a contribution's scoped human review record.
 *
 * @param {unknown} raw Raw review object.
 * @return {Object} Sanitized review object.
 */
export function normalizeContributionReview( raw ) {
	const source = raw && typeof raw === 'object' ? raw : {};
	return {
		reviewer: asString( source.reviewer ).trim(),
		date: normalizeIsoDate( source.date ),
		environment: asString( source.environment ).trim(),
		method: asString( source.method ).trim(),
		limits: asString( source.limits ).trim(),
		targetDigest: normalizeSha256( source.targetDigest ),
		sourceDigest: normalizeSha256( source.sourceDigest ),
		reviewedTargetKey: asString( source.reviewedTargetKey )
			.trim()
			.slice( 0, 120 ),
	};
}

/**
 * Returns true when a review carries at least one public human-review detail.
 *
 * @param {Object} review Normalized review object.
 * @return {boolean} Whether any public review detail exists.
 */
export function hasReviewDetails( review ) {
	if ( ! review || typeof review !== 'object' ) {
		return false;
	}
	return Boolean(
		review.reviewer ||
		review.date ||
		review.environment ||
		review.method ||
		review.limits
	);
}

/**
 * Keep imported anchor IDs exact for matching without changing saved markup.
 *
 * @param {Object} item Stored contribution.
 * @return {Object} Editor review entry.
 */
export function reviewEntry( item ) {
	const [ entry ] = contributionEntries( [ item ] );
	return { ...entry, anchor: asString( item.anchor ) };
}

/**
 * Normalizes all editable contribution records while stripping unknown fields.
 * Never retains editor client IDs or unallowlisted private keys.
 *
 * @param {unknown} raw Raw `contributions` attribute array.
 * @return {Array<Object>} Sanitized editable entries.
 */
export function contributionEntries( raw ) {
	if ( ! Array.isArray( raw ) ) {
		return [];
	}
	const seenIds = new Set();
	return raw
		.filter( ( item ) => item && typeof item === 'object' )
		.map( ( item ) => {
			let id = asString( item.id )
				.trim()
				.replace( /[^A-Za-z0-9_-]/g, '' )
				.slice( 0, 64 );
			if ( ! id || seenIds.has( id ) ) {
				id = createInstanceId();
			}
			seenIds.add( id );
			const range = normalizeTimeRange( item.rangeStart, item.rangeEnd );
			const blockType = asString( item.blockType ).trim();
			return {
				id,
				targetType: normalizeTargetType( item.targetType ),
				attachmentId:
					Number.isSafeInteger( item.attachmentId ) &&
					item.attachmentId > 0
						? item.attachmentId
						: 0,
				site: normalizeSha256( item.site ),
				anchor: normalizeAnchor( item.anchor ),
				blockType: ALLOWED_BLOCK_TYPES.has( blockType )
					? blockType
					: '',
				rangeStart: range.start,
				rangeEnd: range.end,
				language: asString( item.language ).trim(),
				location: asString( item.location ).trim(),
				label: asString( item.label ),
				statement: asString( item.statement ),
				contributor: asString( item.contributor ),
				role: asString( item.role ),
				level: normalizeLevel( item.level ),
				digitalSourceType: normalizeDigitalSourceType(
					item.digitalSourceType
				),
				sourceLabel: asString( item.sourceLabel ),
				sourceUrl: normalizeSafeUrl( item.sourceUrl ),
				license: normalizeLicense( item.license ),
				licenseCustom: asString( item.licenseCustom ),
				withheld: asString( item.withheld ),
				libraryId: asString( item.libraryId )
					.trim()
					.replace( /[^A-Za-z0-9_-]/g, '' )
					.slice( 0, 64 ),
				libraryVersion: asString( item.libraryVersion )
					.trim()
					.slice( 0, 64 ),
				review: normalizeContributionReview( item.review ),
			};
		} );
}

/**
 * Checks whether a normalized contribution entry has enough public wording to display.
 * Rejects entries with malformed or inverted time ranges so broken ranges never publish.
 *
 * @param {Object} entry Normalized contribution entry.
 * @return {boolean} True when publishable.
 */
export function isPublishableContribution( entry ) {
	if ( ! entry || ! entry.label.trim() ) {
		return false;
	}
	const range = normalizeTimeRange( entry.rangeStart, entry.rangeEnd );
	if ( ! range.valid ) {
		return false;
	}
	const hasLicense =
		getLicenseDisplay( entry.license, entry.licenseCustom ) !== null;
	return Boolean(
		entry.statement.trim() ||
		entry.level !== '' ||
		entry.contributor.trim() ||
		entry.role.trim() ||
		entry.withheld.trim() ||
		entry.sourceUrl ||
		hasLicense ||
		hasReviewDetails( entry.review )
	);
}

/**
 * Returns publishable contributions with trimmed public fields.
 *
 * @param {unknown} raw Raw `contributions` attribute array.
 * @return {Array<Object>} Publishable entries.
 */
export function publishedContributions( raw ) {
	return contributionEntries( raw )
		.filter( isPublishableContribution )
		.map( ( item ) => ( {
			...item,
			label: item.label.trim(),
			statement: item.statement.trim(),
			contributor: item.contributor.trim(),
			role: item.role.trim(),
			sourceLabel: item.sourceLabel.trim(),
			licenseCustom: item.licenseCustom.trim(),
			withheld: item.withheld.trim(),
		} ) );
}

/**
 * Formats a concise human-readable scope summary for a contribution.
 *
 * @param {Object} item Normalized contribution entry.
 * @return {string} Scope summary or empty string.
 */
export function formatContributionScope( item ) {
	const range = normalizeTimeRange( item.rangeStart, item.rangeEnd );
	const parts = [];
	if ( item.language ) {
		parts.push( item.language );
	}
	if ( range.valid && range.start && range.end ) {
		parts.push( `${ range.start }–${ range.end }` );
	}
	if ( item.location ) {
		parts.push( item.location );
	}
	if ( item.anchor ) {
		parts.push( `#${ item.anchor }` );
	}
	return parts.join( ', ' );
}

/**
 * Discovers linkable targets across the editor block tree (images, audio, video,
 * code blocks, embeds, and any anchored block). Editor-only: clientIds and raw
 * content never enter block attributes.
 *
 * @param {Array<Object>} blocks     Block editor tree.
 * @param {number}        featuredId Featured media attachment ID.
 * @return {Array<Object>} Discovered target descriptors.
 */
export function findPostTargets( blocks, featuredId ) {
	const targets = [];

	if ( Number.isSafeInteger( featuredId ) && featuredId > 0 ) {
		targets.push( {
			targetType: 'image',
			blockType: 'featured',
			attachmentId: featuredId,
			anchor: '',
			label: '',
			url: '',
			content: `featured:${ featuredId }`,
			source: `attachment:${ featuredId }`,
			clientId: '',
			verifiable: true,
		} );
	}

	function nestedContent( children = [] ) {
		return children
			.filter(
				( child ) => child.name !== 'post-colophon-block/colophon'
			)
			.map( ( child ) => [
				child.name,
				child.attributes,
				nestedContent( child.innerBlocks ),
			] );
	}

	function blockText( value ) {
		// Gutenberg returns RichTextData after parsing saved content.
		return typeof value?.text === 'string' &&
			typeof value.toString === 'function' &&
			value.toString !== Object.prototype.toString
			? String( value )
			: asString( value );
	}

	function extractText( a ) {
		return [ a.content, a.value, a.citation, a.caption, a.alt, a.mediaAlt ]
			.map( blockText )
			.filter( ( v ) => v.trim() !== '' )
			.join( '\n' )
			.trim();
	}

	function visit( list ) {
		for ( const block of list || [] ) {
			const { name, attributes: a = {}, innerBlocks, clientId } = block;
			const normalized = normalizeAnchor( a.anchor );
			const anchor = normalized === a.anchor ? normalized : '';
			const cid = typeof clientId === 'string' ? clientId : '';

			if (
				name === 'core/image' ||
				( name === 'core/cover' && a.backgroundType !== 'video' )
			) {
				const id = Number.isSafeInteger( a.id ) && a.id > 0 ? a.id : 0;
				if ( id || anchor ) {
					targets.push( {
						targetType: 'image',
						blockType: name,
						attachmentId: id,
						anchor,
						label: asString( a.alt ).trim(),
						url: asString( a.url ).trim(),
						content: [
							id,
							asString( a.alt ).trim(),
							blockText( a.caption ).trim(),
						].join( '|' ),
						source: [ id, asString( a.url ).trim() ].join( '|' ),
						clientId: cid,
						verifiable: Boolean( id ),
					} );
				}
			} else if (
				name === 'core/media-text' &&
				a.mediaType === 'image'
			) {
				const id =
					Number.isSafeInteger( a.mediaId ) && a.mediaId > 0
						? a.mediaId
						: 0;
				if ( id || anchor ) {
					targets.push( {
						targetType: 'image',
						blockType: name,
						attachmentId: id,
						anchor,
						label: asString( a.mediaAlt ).trim(),
						url: asString( a.mediaUrl ).trim(),
						content: [ id, asString( a.mediaAlt ).trim() ].join(
							'|'
						),
						source: [ id, asString( a.mediaUrl ).trim() ].join(
							'|'
						),
						clientId: cid,
						verifiable: Boolean( id ),
					} );
				}
			} else if ( name === 'core/audio' ) {
				const id = Number.isSafeInteger( a.id ) && a.id > 0 ? a.id : 0;
				targets.push( {
					targetType: 'audio',
					blockType: name,
					attachmentId: id,
					anchor,
					label: blockText( a.caption ).trim() || anchor,
					url: asString( a.src ).trim(),
					content: [
						id,
						asString( a.src ).trim(),
						blockText( a.caption ).trim(),
					].join( '|' ),
					source: [ id, asString( a.src ).trim() ].join( '|' ),
					clientId: cid,
					verifiable: Boolean( id || anchor ),
				} );
			} else if (
				name === 'core/video' ||
				( name === 'core/cover' && a.backgroundType === 'video' )
			) {
				const id = Number.isSafeInteger( a.id ) && a.id > 0 ? a.id : 0;
				const src = asString( a.src || a.url ).trim();
				const tracks = Array.isArray( a.tracks )
					? JSON.stringify( a.tracks )
					: '';
				targets.push( {
					targetType: 'video',
					blockType: name,
					attachmentId: id,
					anchor,
					label: blockText( a.caption ).trim() || anchor,
					url: src,
					content: [
						id,
						src,
						blockText( a.caption ).trim(),
						tracks,
					].join( '|' ),
					source: [ id, src ].join( '|' ),
					clientId: cid,
					verifiable: Boolean( id || anchor ),
				} );
			} else if ( name === 'core/code' || name === 'core/preformatted' ) {
				const text = blockText( a.content );
				targets.push( {
					targetType: 'code',
					blockType: name,
					attachmentId: 0,
					anchor,
					label: anchor || text.split( '\n' )[ 0 ].slice( 0, 48 ),
					url: '',
					content: text,
					source: [ name, anchor ].join( '|' ),
					clientId: cid,
					verifiable: Boolean( anchor ),
				} );
			} else if ( name === 'core/embed' ) {
				const url = asString( a.url ).trim();
				targets.push( {
					targetType: 'url',
					blockType: name,
					attachmentId: 0,
					anchor,
					label: anchor || url,
					url,
					content: url,
					source: url,
					clientId: cid,
					verifiable: false,
				} );
			} else if ( anchor ) {
				const text = extractText( a );
				const children = nestedContent( innerBlocks );
				targets.push( {
					targetType: 'block-anchor',
					blockType: ALLOWED_BLOCK_TYPES.has( name ) ? name : '',
					attachmentId: 0,
					anchor,
					label: `#${ anchor }`,
					url: asString( a.url || a.href ).trim(),
					content: children.length
						? JSON.stringify( [ a, children ] )
						: text || JSON.stringify( a ),
					source: [
						name,
						anchor,
						asString( a.url || a.href ).trim(),
					].join( '|' ),
					clientId: cid,
					verifiable: true,
				} );
			}

			visit( innerBlocks );
		}
	}

	visit( blocks );
	return targets;
}

/**
 * Keep image collisions for review checks without offering image-only links.
 *
 * @param {Array<Object>} blocks Editor blocks.
 * @return {Array<Object>} Targets for contribution reviews.
 */
export function contributionTargets( blocks ) {
	const targets = findPostTargets( blocks );
	const anchors = new Set(
		targets
			.filter( ( t ) => t.targetType !== 'image' && t.anchor )
			.map( ( t ) => t.anchor )
	);
	return targets.filter( ( t ) =>
		t.targetType === 'image'
			? anchors.has( t.anchor )
			: t.anchor || t.attachmentId
	);
}

export function reusableWording( item ) {
	const [ entry ] = contributionEntries( [ item ] );
	if ( ! entry || ! entry.label.trim() || ! entry.statement.trim() ) {
		return null;
	}
	const { label, statement, contributor, role } = entry;
	return { label, statement, contributor, role };
}

export function creditTemplates( raw ) {
	return contributionEntries( raw ).flatMap( ( item ) => {
		const wording = reusableWording( item );
		return wording ? [ { id: item.id, ...wording } ] : [];
	} );
}

export function copyTemplate( template, current = {} ) {
	const wording = reusableWording( template );
	if ( ! wording ) {
		return current;
	}
	return {
		...current,
		...wording,
		id: current.id || createInstanceId(),
		targetType: current.targetType || 'manual',
		libraryId: template.id,
	};
}
