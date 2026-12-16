import { __ } from '@wordpress/i18n';
import { LICENSES } from './model';

/**
 * Returns translated AIL level labels keyed by level.
 *
 * @return {Object<string, string>} Level labels.
 */
export function getLevelLabels() {
	return {
		0: __( 'Human created, no AI involved', 'trail-imprint-post-colophon' ),
		1: __(
			'Human created, minor AI assistance',
			'trail-imprint-post-colophon'
		),
		2: __(
			'Human created, major AI augmentation',
			'trail-imprint-post-colophon'
		),
		3: __(
			'AI created, human full structure',
			'trail-imprint-post-colophon'
		),
		4: __( 'AI created, human basic idea', 'trail-imprint-post-colophon' ),
		5: __( 'AI created, human request', 'trail-imprint-post-colophon' ),
		6: __(
			'AI initiated, no human involvement',
			'trail-imprint-post-colophon'
		),
	};
}

/**
 * Returns translated AIL rule lines keyed by level.
 *
 * @return {Object<string, string>} Level rules.
 */
export function getLevelRules() {
	return {
		0: __(
			'Nothing in the text came from an AI.',
			'trail-imprint-post-colophon'
		),
		1: __(
			'An AI only tidied the text (proofreading, grammar, transcript cleanup).',
			'trail-imprint-post-colophon'
		),
		2: __(
			'An AI added to text a human wrote.',
			'trail-imprint-post-colophon'
		),
		3: __(
			'An AI wrote it inside a structure a human fully laid out.',
			'trail-imprint-post-colophon'
		),
		4: __(
			'An AI wrote it from a basic idea a human brought.',
			'trail-imprint-post-colophon'
		),
		5: __(
			'A human asked for it, and the AI came up with the idea.',
			'trail-imprint-post-colophon'
		),
		6: __(
			'Nobody asked; the AI decided the piece should exist.',
			'trail-imprint-post-colophon'
		),
	};
}

/**
 * Returns translated row labels.
 *
 * @return {{ text: string, media: string, sources: string, license: string }} Row labels.
 */
export function getRowLabels() {
	return {
		text: __( 'Text', 'trail-imprint-post-colophon' ),
		media: __( 'Images and media', 'trail-imprint-post-colophon' ),
		sources: __( 'Tools and sources', 'trail-imprint-post-colophon' ),
		license: __( 'License', 'trail-imprint-post-colophon' ),
	};
}

/**
 * Captures the current locale's strings for the `labels` attribute.
 * The editor calls this once when a block is inserted; save() only reads the
 * stored copy, so later locale changes can't alter saved markup.
 *
 * @return {Object<string, string>} Labels keyed like DEFAULT_LABELS in model.js.
 */
export function getLocaleLabels() {
	const rows = getRowLabels();
	const levels = getLevelLabels();
	// Kses strips tag-like text from block attributes for users without
	// unfiltered_html but keeps it escaped in the markup, which would fail
	// validation, so angle brackets never enter stored labels.
	return stripAngleBrackets( {
		rowText: rows.text,
		rowMedia: rows.media,
		rowSources: rows.sources,
		reviewer: __( 'Reviewed by', 'trail-imprint-post-colophon' ),
		reviewDate: __( 'Review date', 'trail-imprint-post-colophon' ),
		startDate: __( 'Start date', 'trail-imprint-post-colophon' ),
		endDate: __( 'End date', 'trail-imprint-post-colophon' ),
		testedVersion: __(
			'WordPress version tested',
			'trail-imprint-post-colophon'
		),
		verifiedSteps: __(
			'What the reviewer verified',
			'trail-imprint-post-colophon'
		),
		rowLicense: rows.license,
		level0: levels[ 0 ],
		level1: levels[ 1 ],
		level2: levels[ 2 ],
		level3: levels[ 3 ],
		level4: levels[ 4 ],
		level5: levels[ 5 ],
		level6: levels[ 6 ],
		/* translators: Prefix for the text level in the collapsed summary, as in "Text AIL 2". */
		hintText: __( 'Text', 'trail-imprint-post-colophon' ),
		/* translators: Prefix for the images and media level in the collapsed summary, as in "Media AIL 4". */
		hintMedia: __( 'Media', 'trail-imprint-post-colophon' ),
		/* translators: Collapsed summary hint. 1: "Text" or "Media", 2: AIL level number from 0 to 6. */
		hintFormat: __( '%1$s AIL %2$s', 'trail-imprint-post-colophon' ),
		/* translators: Level row text after the first use of the acronym. 1: AIL level number from 0 to 6, 2: level name. */
		levelFormat: __( 'AIL %1$s: %2$s', 'trail-imprint-post-colophon' ),
		/* translators: Level row text on first use, spelling out the acronym. 1: AIL level number from 0 to 6, 2: level name. */
		levelFormatExpanded: __(
			'AI Influence Level (AIL) %1$s: %2$s',
			'trail-imprint-post-colophon'
		),
		/* translators: Text of the control that opens a collapsed colophon. */
		summary: __( 'Show details', 'trail-imprint-post-colophon' ),
		scaleLink: __(
			'About the AI Influence Level scale',
			'trail-imprint-post-colophon'
		),
		allRightsReserved: __(
			'All rights reserved',
			'trail-imprint-post-colophon'
		),
	} );
}

/**
 * Removes `<` and `>` from every label value.
 *
 * @param {Object<string, string>} labels Captured labels.
 * @return {Object<string, string>} Labels without angle brackets.
 */
function stripAngleBrackets( labels ) {
	return Object.fromEntries(
		Object.entries( labels ).map( ( [ key, value ] ) => [
			key,
			String( value ).replace( /[<>]/g, '' ),
		] )
	);
}

/**
 * Returns license option labels for the editor select. Creative Commons names stay as published.
 *
 * @return {Object<string, string>} License labels keyed by license key.
 */
export function getLicenseLabels() {
	return {
		'cc-by-4.0': LICENSES[ 'cc-by-4.0' ].label,
		'cc-by-sa-4.0': LICENSES[ 'cc-by-sa-4.0' ].label,
		'cc-by-nc-4.0': LICENSES[ 'cc-by-nc-4.0' ].label,
		'cc-by-nd-4.0': LICENSES[ 'cc-by-nd-4.0' ].label,
		'cc0-1.0': LICENSES[ 'cc0-1.0' ].label,
		'all-rights-reserved': __(
			'All rights reserved',
			'trail-imprint-post-colophon'
		),
		custom: __( 'Custom', 'trail-imprint-post-colophon' ),
	};
}
