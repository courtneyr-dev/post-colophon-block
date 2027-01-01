/**
 * Scoped human-review freshness evaluator.
 * Uses SHA-256 digests so raw post content or private strings never enter block attributes.
 * Zero WordPress runtime imports.
 */

import { hasReviewDetails, normalizeTimeRange } from './contributions-model.js';

/**
 * Computes a lowercase SHA-256 hex digest using Web Crypto.
 * Returns an empty string when subtle crypto is unavailable.
 *
 * @param {string} text Input string.
 * @return {Promise<string>} 64-char hex digest or empty string.
 */
export async function sha256Hex( text ) {
	const subtle =
		typeof globalThis !== 'undefined'
			? globalThis.crypto?.subtle
			: undefined;
	if ( ! subtle || typeof TextEncoder === 'undefined' ) {
		return '';
	}
	try {
		const bytes = new TextEncoder().encode( String( text ?? '' ) );
		const digest = await subtle.digest( 'SHA-256', bytes );
		return Array.from( new Uint8Array( digest ), ( byte ) =>
			byte.toString( 16 ).padStart( 2, '0' )
		).join( '' );
	} catch {
		return '';
	}
}

/**
 * Builds the canonical target key for a contribution or discovered target.
 *
 * @param {Object} item Contribution or target descriptor.
 * @return {string} Canonical target key or empty string.
 */
export function targetKeyFor( item ) {
	if ( ! item ) {
		return '';
	}
	if ( item.anchor ) {
		return `anchor:${ item.anchor }`;
	}
	if ( item.attachmentId > 0 ) {
		return `attachment:${ item.attachmentId }`;
	}
	if ( item.sourceUrl ) {
		return `url:${ item.sourceUrl }`;
	}
	return '';
}

/**
 * Computes content and source SHA-256 digests for a discovered post target.
 *
 * @param {Object} target Discovered target from findPostTargets().
 * @return {Promise<{ targetKey: string, targetDigest: string, sourceDigest: string, verifiable: boolean }>} Digests.
 */
export async function computeTargetDigests( target ) {
	if ( ! target ) {
		return {
			targetKey: '',
			targetDigest: '',
			sourceDigest: '',
			verifiable: false,
		};
	}
	const [ targetDigest, sourceDigest ] = await Promise.all( [
		sha256Hex( target.content || '' ),
		sha256Hex( target.source || '' ),
	] );
	return {
		targetKey: targetKeyFor( target ),
		targetDigest,
		sourceDigest,
		verifiable: Boolean(
			target.verifiable && targetDigest && sourceDigest
		),
	};
}

/**
 * Finds all discovered post targets matching a contribution's link fields.
 *
 * @param {Object}        contribution Normalized contribution.
 * @param {Array<Object>} targets      Discovered targets (optionally annotated with targetDigest/sourceDigest).
 * @return {Array<Object>} Matching targets.
 */
export function matchTargetsForContribution( contribution, targets ) {
	const list = Array.isArray( targets ) ? targets : [];
	if ( contribution.anchor ) {
		return list.filter(
			( target ) => target.anchor === contribution.anchor
		);
	}
	if ( contribution.attachmentId > 0 ) {
		return list.filter(
			( target ) => target.attachmentId === contribution.attachmentId
		);
	}
	return [];
}

/**
 * Evaluates a contribution's scoped human review state against live post targets.
 * Never mutates saved attributes or infers human approval from machine checks.
 *
 * Possible statuses:
 * - 'unchecked'       : no human review recorded yet
 * - 'reviewed'        : recorded review matches current target & source digests
 * - 'changed-content' : credited block/content changed since review
 * - 'changed-source'  : linked source or attachment metadata changed since review
 * - 'missing'         : linked block anchor or attachment no longer exists in post
 * - 'ambiguous'       : cross-site copy, duplicate anchor, or conflicting occurrences
 * - 'unverifiable'    : external URL, manual/page-slide target, invalid range, or no digests
 *
 * @param {Object}        contribution Normalized contribution entry.
 * @param {Array<Object>} targets      Discovered targets enriched with targetDigest/sourceDigest.
 * @param {string}        currentSite  Current site SHA-256 key (or empty string).
 * @return {{ status: string, reason: string, blindSpot: string }} Review status result.
 */
export function evaluateReviewState( contribution, targets, currentSite ) {
	const review = contribution?.review || {};
	if ( ! hasReviewDetails( review ) ) {
		return {
			status: 'unchecked',
			reason: 'No human review recorded for this contribution yet.',
			blindSpot: '',
		};
	}

	const range = normalizeTimeRange(
		contribution.rangeStart,
		contribution.rangeEnd
	);
	if ( ! range.valid ) {
		return {
			status: 'unverifiable',
			reason: 'Time range is incomplete or reversed. Fix the start and end timecodes before treating this review as current.',
			blindSpot: 'Invalid time ranges cannot scope a review reliably.',
		};
	}

	if (
		contribution.targetType === 'url' ||
		contribution.targetType === 'manual' ||
		contribution.targetType === 'page-slide'
	) {
		return {
			status: 'unverifiable',
			reason: 'Manual descriptions, page or slide references, and external embeds cannot be checked automatically.',
			blindSpot:
				'An unchanged external URL or manual note does not prove the remote source stayed the same. Confirm manually and note your review date.',
		};
	}

	const hasLocalLink = Boolean(
		contribution.anchor || contribution.attachmentId > 0
	);
	if ( ! hasLocalLink ) {
		return {
			status: 'unverifiable',
			reason: 'This review is not linked to a block anchor or post attachment.',
			blindSpot:
				'Link a block anchor or attachment to receive change reminders when that item is edited.',
		};
	}

	if (
		contribution.attachmentId > 0 &&
		currentSite &&
		contribution.site !== currentSite
	) {
		return {
			status: 'ambiguous',
			reason: 'This attachment link belongs to another site. Manually relink it and confirm the review before treating it as current.',
			blindSpot:
				'Matching attachment IDs across sites can refer to completely different files.',
		};
	}

	if ( contribution.attachmentId > 0 && ! currentSite ) {
		return {
			status: 'unverifiable',
			reason: 'Site identity is unavailable in this editor session, so attachment identity cannot be verified.',
			blindSpot: 'Confirm attachment links in the secure post editor.',
		};
	}

	const matches = matchTargetsForContribution( contribution, targets );
	if ( matches.length === 0 ) {
		return {
			status: 'missing',
			reason: 'The linked block or attachment is no longer in this post. Your published credit stays intact until you edit or remove it.',
			blindSpot: '',
		};
	}

	if ( contribution.anchor && matches.length > 1 ) {
		return {
			status: 'ambiguous',
			reason: `More than one block uses anchor #${ contribution.anchor }. Make the anchor unique and recheck this review.`,
			blindSpot:
				'Duplicate HTML anchors make it ambiguous which block the reviewer verified.',
		};
	}

	const verifiableMatches = matches.filter( ( item ) => item.verifiable );
	if ( verifiableMatches.length === 0 ) {
		return {
			status: 'unverifiable',
			reason: 'The linked block points to an external or unverifiable resource.',
			blindSpot:
				'External embeds and URLs can change on the provider side without changing this post.',
		};
	}

	const contentDigests = new Set(
		verifiableMatches.map( ( item ) => item.targetDigest ).filter( Boolean )
	);
	const sourceDigests = new Set(
		verifiableMatches.map( ( item ) => item.sourceDigest ).filter( Boolean )
	);

	// For a shared attachment used multiple times (e.g. featured + gallery), ignore
	// the bare featured sentinel if a block occurrence provides richer alt/caption data.
	const blockMatches = verifiableMatches.filter(
		( item ) => item.blockType !== 'featured'
	);
	const primary = blockMatches.length > 0 ? blockMatches : verifiableMatches;
	const primaryContentDigests = new Set(
		primary.map( ( item ) => item.targetDigest ).filter( Boolean )
	);
	const primarySourceDigests = new Set(
		primary.map( ( item ) => item.sourceDigest ).filter( Boolean )
	);

	if ( primaryContentDigests.size > 1 || primarySourceDigests.size > 1 ) {
		return {
			status: 'ambiguous',
			reason: 'Multiple occurrences of this target have different content or sources. Review each occurrence manually.',
			blindSpot: '',
		};
	}

	const currentTargetDigest =
		primary[ 0 ]?.targetDigest || Array.from( contentDigests )[ 0 ] || '';
	const currentSourceDigest =
		primary[ 0 ]?.sourceDigest || Array.from( sourceDigests )[ 0 ] || '';

	if (
		! review.reviewer ||
		! review.date ||
		! review.reviewedTargetKey ||
		! review.targetDigest ||
		! review.sourceDigest ||
		! currentTargetDigest ||
		! currentSourceDigest
	) {
		return {
			status: 'unverifiable',
			reason: 'This review has no saved content fingerprint yet. Confirm the review in the editor to track future edits.',
			blindSpot:
				'A file replaced in place at the same URL without changing attachment metadata cannot be detected automatically.',
		};
	}

	const expectedKey = targetKeyFor( contribution );
	if (
		review.reviewedTargetKey &&
		expectedKey &&
		review.reviewedTargetKey !== expectedKey
	) {
		return {
			status: 'changed-source',
			reason: 'The linked target changed since this review was recorded. Check the new target and confirm your review.',
			blindSpot: '',
		};
	}

	if ( currentSourceDigest !== review.sourceDigest ) {
		return {
			status: 'changed-source',
			reason: 'The linked source or media URL changed since this review was recorded. Check it and confirm your review again.',
			blindSpot: '',
		};
	}

	if ( currentTargetDigest !== review.targetDigest ) {
		return {
			status: 'changed-content',
			reason: 'The linked content changed since this review was recorded. Check the updated block and confirm your review again.',
			blindSpot: '',
		};
	}

	const isMediaTarget =
		contribution.attachmentId > 0 ||
		contribution.targetType === 'image' ||
		contribution.targetType === 'audio' ||
		contribution.targetType === 'video';

	return {
		status: 'reviewed',
		reason: 'Linked content and source match the recorded review.',
		blindSpot: isMediaTarget
			? 'A file overwritten in place at the same URL without changing attachment metadata cannot be detected automatically.'
			: '',
	};
}

export function imageReviewInputs( blocks, creditedIds, featuredId ) {
	const byId = new Map();
	const wanted = new Set( creditedIds );
	if ( ! wanted.size ) {
		return byId;
	}
	function visit( list ) {
		for ( const { name, attributes: attrs = {}, innerBlocks } of list ||
			[] ) {
			const media =
				name === 'core/media-text' && attrs.mediaType === 'image';
			if (
				media ||
				name === 'core/image' ||
				( name === 'core/cover' && attrs.backgroundType !== 'video' )
			) {
				const id = media ? attrs.mediaId : attrs.id;
				if (
					wanted.has( id ) &&
					Number.isSafeInteger( id ) &&
					id > 0
				) {
					const values = byId.get( id ) || new Set();
					const focus = attrs.focalPoint;
					values.add(
						JSON.stringify(
							[
								media ? attrs.mediaUrl : attrs.url,
								media ? attrs.mediaAlt : attrs.alt,
								attrs.caption,
								focus && { x: focus.x, y: focus.y },
								attrs.aspectRatio,
								attrs.scale,
							].map( ( value ) => value || '' )
						)
					);
					byId.set( id, values );
				}
			}
			visit( innerBlocks );
		}
	}
	if (
		Number.isSafeInteger( featuredId ) &&
		featuredId > 0 &&
		wanted.has( featuredId )
	) {
		byId.set( featuredId, new Set( [ 'featured' ] ) );
	}
	visit( blocks );
	return byId;
}

export function imageReviewKey( id, values, media ) {
	if ( ! media?.source_url || media.id !== id ) {
		return '';
	}
	return JSON.stringify( [
		id,
		media.source_url,
		media.modified_gmt || '',
		media.alt_text || '',
		Array.from( values || [] ).sort(),
	] );
}
