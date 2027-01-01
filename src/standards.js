/**
 * Tested standards mappings backed by primary-source research (04-standards.md).
 * Maps only documented, consumer-supported public fields and never fabricates
 * creator fallbacks, inherited article licenses, or unverified review claims.
 */

import {
	IPTC_DIGITAL_SOURCE_TYPES,
	publishedContributions,
} from './contributions-model.js';
import { LICENSES, publishedImages } from './model.js';

export const STANDARDS_LIMITS = Object.freeze( {
	schemaOrg:
		'Schema.org 30.1 ImageObject documents creditText, creator, license, and digitalSourceType. Scoped human reviews have no documented consumer round-trip property and stay out of Schema.org output.',
	iptc: 'IPTC NewsCodes Digital Source Type URIs are emitted only when explicitly chosen by the author, never inferred from free-text tool names or review notes.',
	c2pa: 'Trail Imprint does not verify C2PA cryptographic signatures or trust lists and never emits verified C2PA badges.',
	credit: 'ANSI/NISO CRediT roles describe contribution types; they do not establish authorship criteria or review verification.',
} );

/**
 * Builds Schema.org 30.1 ImageObject records for published image credits and
 * image contributions.
 *
 * Invariants:
 * - Never falls back to post author when creator is omitted.
 * - Never copies an article license onto an image with no explicit image license.
 * - Never maps free-text notes or review claims to digitalSourceType.
 * - Never emits site keys, digests, attachment IDs, or editor client IDs.
 *
 * @param {Array<Object>} imageCredits  Raw imageCredits attribute.
 * @param {Array<Object>} contributions Raw contributions attribute.
 * @return {Array<Object>} Schema.org ImageObject array.
 */
export function toSchemaImageObjects( imageCredits, contributions ) {
	const objects = [];

	for ( const item of publishedImages( imageCredits ) ) {
		const parts = [ item.label.trim(), item.note.trim() ].filter( Boolean );
		objects.push( {
			'@context': 'https://schema.org',
			'@type': 'ImageObject',
			name: item.label.trim(),
			creditText: parts.join( ' — ' ),
		} );
	}

	for ( const item of publishedContributions( contributions ) ) {
		if ( item.targetType !== 'image' ) {
			continue;
		}
		const obj = {
			'@context': 'https://schema.org',
			'@type': 'ImageObject',
			name: item.label,
		};
		const creditParts = [
			item.contributor,
			item.statement || item.withheld,
		].filter( Boolean );
		obj.creditText =
			creditParts.length > 0 ? creditParts.join( ' — ' ) : item.label;

		if ( item.contributor ) {
			obj.creator = {
				'@type': 'Person',
				name: item.contributor,
			};
		}

		const licenseMeta = item.license ? LICENSES[ item.license ] : null;
		if ( licenseMeta?.url ) {
			obj.license = licenseMeta.url;
		}

		const sourceMeta = item.digitalSourceType
			? IPTC_DIGITAL_SOURCE_TYPES[ item.digitalSourceType ]
			: null;
		if ( sourceMeta?.uri ) {
			obj.digitalSourceType = sourceMeta.uri;
		}

		if ( item.sourceUrl ) {
			obj.isBasedOn = item.sourceUrl;
		}

		objects.push( obj );
	}

	return objects;
}
