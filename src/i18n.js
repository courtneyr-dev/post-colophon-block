import { __ } from '@wordpress/i18n';
import { LICENSES } from './model';

/**
 * Returns translated AIL level labels keyed by level.
 *
 * @return {Object<string, string>} Level labels.
 */
export function getLevelLabels() {
	return {
		0: __( 'Human created, no AI involved', 'post-colophon-block' ),
		1: __( 'Human created, minor AI assistance', 'post-colophon-block' ),
		2: __( 'Human created, major AI augmentation', 'post-colophon-block' ),
		3: __( 'AI created, human full structure', 'post-colophon-block' ),
		4: __( 'AI created, human basic idea', 'post-colophon-block' ),
		5: __( 'AI created, human request', 'post-colophon-block' ),
		6: __( 'AI initiated, no human involvement', 'post-colophon-block' ),
	};
}

/**
 * Returns translated AIL rule lines keyed by level.
 *
 * @return {Object<string, string>} Level rules.
 */
export function getLevelRules() {
	return {
		0: __( 'Nothing in the text came from an AI.', 'post-colophon-block' ),
		1: __(
			'An AI only tidied the text (proofreading, grammar, transcript cleanup).',
			'post-colophon-block'
		),
		2: __( 'An AI added to text a human wrote.', 'post-colophon-block' ),
		3: __(
			'An AI wrote it inside a structure a human fully laid out.',
			'post-colophon-block'
		),
		4: __(
			'An AI wrote it from a basic idea a human brought.',
			'post-colophon-block'
		),
		5: __(
			'A human asked for it, and the AI came up with the idea.',
			'post-colophon-block'
		),
		6: __(
			'Nobody asked; the AI decided the piece should exist.',
			'post-colophon-block'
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
		text: __( 'Text', 'post-colophon-block' ),
		media: __( 'Images and media', 'post-colophon-block' ),
		sources: __( 'Tools and sources', 'post-colophon-block' ),
		license: __( 'License', 'post-colophon-block' ),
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
		rowLicense: rows.license,
		level0: levels[ 0 ],
		level1: levels[ 1 ],
		level2: levels[ 2 ],
		level3: levels[ 3 ],
		level4: levels[ 4 ],
		level5: levels[ 5 ],
		level6: levels[ 6 ],
		/* translators: Prefix for the text level in the collapsed summary, as in "Text AIL 2". */
		hintText: __( 'Text', 'post-colophon-block' ),
		/* translators: Prefix for the images and media level in the collapsed summary, as in "Media AIL 4". */
		hintMedia: __( 'Media', 'post-colophon-block' ),
		/* translators: Collapsed summary hint. 1: "Text" or "Media", 2: AIL level number from 0 to 6. */
		hintFormat: __( '%1$s AIL %2$s', 'post-colophon-block' ),
		/* translators: Level row text after the first use of the acronym. 1: AIL level number from 0 to 6, 2: level name. */
		levelFormat: __( 'AIL %1$s: %2$s', 'post-colophon-block' ),
		/* translators: Level row text on first use, spelling out the acronym. 1: AIL level number from 0 to 6, 2: level name. */
		levelFormatExpanded: __(
			'AI Influence Level (AIL) %1$s: %2$s',
			'post-colophon-block'
		),
		/* translators: Text of the control that opens a collapsed colophon. */
		summary: __( 'Show details', 'post-colophon-block' ),
		scaleLink: __(
			'About the AI Influence Level scale',
			'post-colophon-block'
		),
		allRightsReserved: __( 'All rights reserved', 'post-colophon-block' ),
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
			'post-colophon-block'
		),
		custom: __( 'Custom', 'post-colophon-block' ),
	};
}
