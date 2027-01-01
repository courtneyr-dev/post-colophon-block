/**
 * Snapshot-bound local JSON and CSV export of selected public provenance records.
 * Strictly excludes private, editor-only, duplicate, and incomplete entries.
 * Zero WordPress runtime imports.
 */

import {
	IPTC_DIGITAL_SOURCE_TYPES,
	formatContributionScope,
	publishedContributions,
} from './contributions-model.js';
import {
	DEFAULT_LABELS,
	formatLevelText,
	getLicenseDisplay,
	publishedImages,
} from './model.js';

export const EXPORT_COLUMNS = Object.freeze( [
	'recordType',
	'label',
	'scope',
	'contributor',
	'role',
	'ailLevel',
	'ailText',
	'statement',
	'withheld',
	'sourceLabel',
	'sourceUrl',
	'license',
	'digitalSourceTypeUri',
	'reviewer',
	'reviewDate',
	'reviewEnvironment',
	'reviewMethod',
	'reviewLimits',
] );

/**
 * Collects strictly public, publishable rows from image credits and contributions.
 *
 * @param {Array<Object>} imageCredits  Raw `imageCredits` attribute.
 * @param {Array<Object>} contributions Raw `contributions` attribute.
 * @param {Object}        labels        Normalized labels map.
 * @return {Array<Object>} Frozen public export records.
 */
export function collectExportableRecords(
	imageCredits,
	contributions,
	labels = DEFAULT_LABELS
) {
	const rows = [];

	for ( const item of publishedImages( imageCredits ) ) {
		rows.push(
			Object.freeze( {
				recordType: 'image',
				label: item.label.trim(),
				scope: '',
				contributor: '',
				role: '',
				ailLevel: item.level,
				ailText: formatLevelText( item.level, labels, true ),
				statement: item.note.trim(),
				withheld: '',
				sourceLabel: '',
				sourceUrl: '',
				license: '',
				digitalSourceTypeUri: '',
				reviewer: '',
				reviewDate: '',
				reviewEnvironment: '',
				reviewMethod: '',
				reviewLimits: '',
			} )
		);
	}

	for ( const item of publishedContributions( contributions ) ) {
		const license = getLicenseDisplay(
			item.license,
			item.licenseCustom,
			labels
		);
		const iptc = item.digitalSourceType
			? IPTC_DIGITAL_SOURCE_TYPES[ item.digitalSourceType ]
			: null;
		rows.push(
			Object.freeze( {
				recordType: item.targetType || 'contribution',
				label: item.label,
				scope: formatContributionScope( item ),
				contributor: item.contributor,
				role: item.role,
				ailLevel: item.level,
				ailText: formatLevelText( item.level, labels, true ),
				statement: item.statement,
				withheld: item.withheld,
				sourceLabel: item.sourceLabel,
				sourceUrl: item.sourceUrl,
				license: license ? license.label : '',
				digitalSourceTypeUri: iptc ? iptc.uri : '',
				reviewer: item.review.reviewer,
				reviewDate: item.review.date,
				reviewEnvironment: item.review.environment,
				reviewMethod: item.review.method,
				reviewLimits: item.review.limits,
			} )
		);
	}

	return Object.freeze( rows );
}

/**
 * Starts a snapshot-bound export selection session so completing an earlier
 * draft cannot silently shift selected row indices.
 *
 * @param {Array<Object>} imageCredits  Current image credits.
 * @param {Array<Object>} contributions Current contributions.
 * @param {Object}        labels        Labels map.
 * @return {{ choices: ReadonlyArray<Object>, snapshot: string, select: function }} Session object.
 */
export function beginExportSession(
	imageCredits,
	contributions,
	labels = DEFAULT_LABELS
) {
	const choices = collectExportableRecords(
		imageCredits,
		contributions,
		labels
	);
	const snapshot = JSON.stringify( choices );

	return {
		choices,
		snapshot,
		select( currentImageCredits, currentContributions, selectedIndices ) {
			const live = JSON.stringify(
				collectExportableRecords(
					currentImageCredits,
					currentContributions,
					labels
				)
			);
			if ( live !== snapshot ) {
				throw new Error( 'Review changed credits before exporting' );
			}
			const chosen =
				selectedIndices instanceof Set
					? selectedIndices
					: new Set( selectedIndices || [] );
			return choices.filter( ( _, index ) => chosen.has( index ) );
		},
	};
}

/**
 * Escapes one CSV cell per RFC 4180 and neutralizes spreadsheet formulas,
 * including fullwidth operators and leading whitespace or invisible markers.
 *
 * @param {unknown} raw Raw cell value.
 * @return {string} Safe quoted CSV cell.
 */
export function escapeCsvCell( raw ) {
	const value = typeof raw === 'string' ? raw : String( raw ?? '' );
	const formulaPrefix =
		/^[\s\u200b-\u200f\u202a-\u202e\u2060\ufeff]*[=+@＝＋＠－-]/u;
	const guard = formulaPrefix.test( value ) ? "'" : '';
	return `"${ guard }${ value.replaceAll( '"', '""' ) }"`;
}

/**
 * Serializes selected public records to RFC 4180 CSV with CRLF line endings.
 *
 * @param {Array<Object>} rows Selected public export records.
 * @return {string} CSV document.
 */
export function exportToCsv( rows ) {
	const header = EXPORT_COLUMNS.join( ',' );
	const lines = ( Array.isArray( rows ) ? rows : [] ).map( ( row ) =>
		EXPORT_COLUMNS.map( ( col ) => escapeCsvCell( row[ col ] ?? '' ) ).join(
			','
		)
	);
	return [ header, ...lines ].join( '\r\n' ) + '\r\n';
}

/**
 * Serializes selected public records to JSON without CSV formula escaping.
 *
 * @param {Array<Object>} rows    Selected public export records.
 * @return {string} Formatted JSON string.
 */
export function exportToJson( rows ) {
	const payload = {
		format: 'trail-imprint-public-records/v1',
		records: Array.isArray( rows ) ? rows : [],
	};
	return JSON.stringify( payload, null, 2 ) + '\n';
}
