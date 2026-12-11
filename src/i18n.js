import { __ } from '@wordpress/i18n';
import { LICENSES, getLicenseDisplay } from './model';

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
 * Returns translated prefixes for the collapsed summary hint.
 *
 * @return {{ text: string, media: string }} Hint prefixes.
 */
export function getHintWords() {
	return {
		text: __( 'Text', 'post-colophon-block' ),
		media: __( 'Media', 'post-colophon-block' ),
	};
}

/**
 * Returns translated license option labels. Creative Commons names stay as published.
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

/**
 * Resolves the license display data with a translated label.
 *
 * @param {unknown} license       Raw license key.
 * @param {unknown} licenseCustom Raw custom license text.
 * @return {{ key: string, label: string, url: string } | null} License display data.
 */
export function getLocalizedLicense( license, licenseCustom ) {
	const display = getLicenseDisplay( license, licenseCustom );
	if ( ! display || display.key === 'custom' ) {
		return display;
	}

	return { ...display, label: getLicenseLabels()[ display.key ] };
}
