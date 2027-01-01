/**
 * Optional editor-local inspection of same-origin image filenames, embedded XMP,
 * and binary C2PA JUMBF container markers.
 *
 * Hard invariants:
 * - Explicit author action only (never upload hooks, never front-end scans).
 * - Strictly same-origin fetches with bounded 64 KiB stream reads even if a server
 *   ignores the Range header.
 * - Never guesses an AIL level, never claims C2PA signature verification, and never
 *   treats natural words like "firefly-habitat.jpg" or plain "jumb"/"c2pa" text as proof.
 */

import { IPTC_DIGITAL_SOURCE_TYPES } from './contributions-model.js';

export const MAX_INSPECT_BYTES = 65536;

// Unambiguous generator tool markers only; excludes natural English words like "firefly".
const CONSERVATIVE_FILENAME_PATTERNS = Object.freeze( [
	{ regex: /(?:^|[^a-z0-9])midjourney(?:[^a-z0-9]|$)/i, label: 'Midjourney' },
	{
		regex: /(?:^|[^a-z0-9])dall[-_]?e(?:[-_]?[23])?(?:[^a-z0-9]|$)/i,
		label: 'DALL-E',
	},
	{
		regex: /(?:^|[^a-z0-9])stable[-_]?diffusion(?:[^a-z0-9]|$)/i,
		label: 'Stable Diffusion',
	},
	{ regex: /(?:^|[^a-z0-9])comfyui(?:[^a-z0-9]|$)/i, label: 'ComfyUI' },
	{
		regex: /(?:^|[^a-z0-9])adobe[-_]?firefly(?:[^a-z0-9]|$)/i,
		label: 'Adobe Firefly',
	},
	{ regex: /(?:^|[^a-z0-9])ideogram(?:[^a-z0-9]|$)/i, label: 'Ideogram' },
] );

// C2PA manifest store JUMBF UUID (C2PA 2.2 section 11): d8fec3d6-1b0e-483c-9297-5828877ec481
const C2PA_JUMBF_UUID = new Uint8Array( [
	0xd8, 0xfe, 0xc3, 0xd6, 0x1b, 0x0e, 0x48, 0x3c, 0x92, 0x97, 0x58, 0x28,
	0x87, 0x7e, 0xc4, 0x81,
] );

/**
 * Checks whether targetUrl shares an exact http/https origin with pageOrigin.
 *
 * @param {string} targetUrl  Candidate URL.
 * @param {string} pageOrigin Editor page origin (e.g. window.location.origin).
 * @return {boolean} True when strictly same-origin http/https.
 */
export function isSameOriginUrl( targetUrl, pageOrigin ) {
	if ( typeof targetUrl !== 'string' || typeof pageOrigin !== 'string' ) {
		return false;
	}
	try {
		const base = new URL( pageOrigin );
		if ( base.protocol !== 'http:' && base.protocol !== 'https:' ) {
			return false;
		}
		const resolved = new URL( targetUrl, base.origin );
		return (
			( resolved.protocol === 'http:' ||
				resolved.protocol === 'https:' ) &&
			resolved.origin === base.origin
		);
	} catch {
		return false;
	}
}

/**
 * Decodes basic XML entities inside extracted XMP strings.
 *
 * @param {string} value Raw XML attribute or text value.
 * @return {string} Plain text.
 */
function decodeXmlEntities( value ) {
	return String( value )
		.replaceAll( '&amp;', '&' )
		.replaceAll( '&lt;', '<' )
		.replaceAll( '&gt;', '>' )
		.replaceAll( '&quot;', '"' )
		.replaceAll( '&apos;', "'" )
		.trim();
}

/**
 * Extracts advisory metadata fields from an embedded `<x:xmpmeta>` packet.
 * Returns null when no XMP packet exists.
 *
 * @param {string} rawText Latin-1 or UTF-8 decoded file bytes.
 * @return {Object|null} Extracted XMP fields or null.
 */
export function parseXmpMetadata( rawText ) {
	if ( typeof rawText !== 'string' ) {
		return null;
	}
	const packetMatch =
		/<x:xmpmeta\b[\s\S]*?<\/x:xmpmeta>/i.exec( rawText ) ||
		/<rdf:RDF\b[\s\S]*?<\/rdf:RDF>/i.exec( rawText );
	if ( ! packetMatch ) {
		return null;
	}
	const xml = packetMatch[ 0 ];

	const attr = ( name ) => {
		const re = new RegExp(
			`${ name }\\s*=\\s*(?:"([^"]*)"|'([^']*)')`,
			'i'
		);
		const m = re.exec( xml );
		return m ? decodeXmlEntities( m[ 1 ] ?? m[ 2 ] ?? '' ) : '';
	};

	const elem = ( name ) => {
		const re = new RegExp(
			`<${ name }\\b[^>]*>([\\s\\S]*?)</${ name }>`,
			'i'
		);
		const m = re.exec( xml );
		if ( ! m ) {
			return '';
		}
		const li = /<rdf:li\b[^>]*>([\s\S]*?)<\/rdf:li>/i.exec( m[ 1 ] );
		const inner = li ? li[ 1 ] : m[ 1 ].replace( /<[^>]*>/g, ' ' );
		return decodeXmlEntities( inner.replace( /\s+/g, ' ' ) );
	};

	const rawSourceUri =
		attr( '(?:iptcExt|Iptc4xmpExt):DigitalSourceType' ) ||
		elem( '(?:iptcExt|Iptc4xmpExt):DigitalSourceType' );

	let digitalSourceType = '';
	for ( const key of Object.keys( IPTC_DIGITAL_SOURCE_TYPES ) ) {
		if ( rawSourceUri && rawSourceUri.endsWith( `/${ key }` ) ) {
			digitalSourceType = key;
			break;
		}
	}

	const fields = {
		digitalSourceType,
		digitalSourceTypeUri: rawSourceUri,
		credit: attr( 'photoshop:Credit' ) || elem( 'photoshop:Credit' ),
		creator: elem( 'dc:creator' ) || attr( 'dc:creator' ),
		usageTerms:
			elem( 'xmpRights:UsageTerms' ) || attr( 'xmpRights:UsageTerms' ),
		creatorTool: attr( 'xmp:CreatorTool' ) || elem( 'xmp:CreatorTool' ),
	};

	return Object.values( fields ).some( Boolean ) ? fields : null;
}

/**
 * Checks whether raw binary bytes contain a valid JUMBF superbox (`jumb` -> `jumd`)
 * carrying the C2PA manifest store UUID or label.
 * Plain ASCII occurrences of "jumb" or "c2pa" in text or comments return false.
 *
 * @param {Uint8Array} bytes Leading file bytes.
 * @return {boolean} True only when a valid binary JUMBF C2PA box header is present.
 */
export function detectC2paJumbfBox( bytes ) {
	if ( ! ( bytes instanceof Uint8Array ) || bytes.length < 32 ) {
		return false;
	}
	const view = new DataView(
		bytes.buffer,
		bytes.byteOffset,
		bytes.byteLength
	);
	const readTag = ( offset ) =>
		String.fromCharCode(
			bytes[ offset ],
			bytes[ offset + 1 ],
			bytes[ offset + 2 ],
			bytes[ offset + 3 ]
		);

	for ( let i = 4; i <= bytes.length - 28; i++ ) {
		if ( readTag( i ) !== 'jumb' ) {
			continue;
		}
		const jumbSize = view.getUint32( i - 4, false );
		if ( jumbSize < 32 ) {
			continue;
		}
		// Immediately inside a valid JUMBF superbox sits a 'jumd' description box.
		const descOffset = i + 4;
		if ( descOffset + 24 > bytes.length ) {
			continue;
		}
		const jumdSize = view.getUint32( descOffset, false );
		if ( jumdSize < 24 || jumdSize > jumbSize - 8 ) {
			continue;
		}
		if ( readTag( descOffset + 4 ) !== 'jumd' ) {
			continue;
		}
		// Compare the 16-byte JUMBF type UUID at descOffset + 8 against C2PA's UUID.
		let uuidMatches = true;
		for ( let j = 0; j < 16; j++ ) {
			if ( bytes[ descOffset + 8 + j ] !== C2PA_JUMBF_UUID[ j ] ) {
				uuidMatches = false;
				break;
			}
		}
		if ( uuidMatches ) {
			return true;
		}
	}
	return false;
}

/**
 * Checks a filename for conservative, unambiguous generator markers.
 * Never treats natural words like "firefly-habitat.jpg" as AI evidence and
 * never infers an AIL level.
 *
 * @param {string} filenameOrUrl Basename or URL.
 * @return {{ matches: Array<string>, advisoryOnly: true, inferredLevel: '' }} Hint result.
 */
export function inspectFilenameHints( filenameOrUrl ) {
	const raw = typeof filenameOrUrl === 'string' ? filenameOrUrl : '';
	const clean = raw.split( /[?#]/ )[ 0 ].split( '/' ).pop() || '';
	const matches = [];
	for ( const { regex, label } of CONSERVATIVE_FILENAME_PATTERNS ) {
		if ( regex.test( clean ) ) {
			matches.push( label );
		}
	}
	return {
		matches,
		advisoryOnly: true,
		inferredLevel: '',
	};
}

/**
 * Reads at most `limit` bytes from a Fetch Response even if the server ignored
 * the Range header and returned a much larger stream.
 *
 * @param {Response} response Fetch response.
 * @param {number}   limit    Maximum byte cap.
 * @return {Promise<Uint8Array>} Bounded bytes.
 */
async function readBoundedBytes( response, limit ) {
	if ( response.body && typeof response.body.getReader === 'function' ) {
		const reader = response.body.getReader();
		const chunks = [];
		let total = 0;
		try {
			while ( total < limit ) {
				const { done, value } = await reader.read();
				if ( done || ! value ) {
					break;
				}
				const needed = limit - total;
				const slice =
					value.byteLength > needed
						? value.subarray( 0, needed )
						: value;
				chunks.push( slice );
				total += slice.byteLength;
				if ( total >= limit ) {
					await reader.cancel().catch( () => {} );
					break;
				}
			}
		} finally {
			reader.releaseLock?.();
		}
		const merged = new Uint8Array( total );
		let offset = 0;
		for ( const chunk of chunks ) {
			merged.set( chunk, offset );
			offset += chunk.byteLength;
		}
		return merged;
	}
	const buf = await response.arrayBuffer();
	return new Uint8Array( buf.slice( 0, limit ) );
}

/**
 * Inspects a same-origin image file on explicit author request using bounded reads.
 *
 * @param {string} url     Image URL.
 * @param {Object} options Options (`pageOrigin`, `fetchImpl`, `maxBytes`).
 * @return {Promise<Object>} Advisory inspection report.
 */
export async function inspectLocalImage( url, options = {} ) {
	const pageOrigin =
		options.pageOrigin ??
		( typeof window !== 'undefined' ? window.location.origin : '' );
	const fetchImpl =
		options.fetchImpl ??
		( typeof globalThis !== 'undefined' ? globalThis.fetch : undefined );
	const filenameHints = inspectFilenameHints( url );

	if ( ! isSameOriginUrl( url, pageOrigin ) ) {
		return {
			status: 'blocked-cross-origin',
			bytesRead: 0,
			rangeHonored: false,
			xmp: null,
			c2paContainerFound: false,
			c2paVerified: false,
			filenameHints,
			inferredLevel: '',
			notice: 'External image URLs are not fetched by the editor. Write your disclosure from your own knowledge.',
		};
	}

	if ( typeof fetchImpl !== 'function' ) {
		return {
			status: 'unavailable',
			bytesRead: 0,
			rangeHonored: false,
			xmp: null,
			c2paContainerFound: false,
			c2paVerified: false,
			filenameHints,
			inferredLevel: '',
			notice: 'Local inspection is unavailable in this environment.',
		};
	}

	try {
		const maxBytes = Math.min(
			options.maxBytes || MAX_INSPECT_BYTES,
			MAX_INSPECT_BYTES
		);
		const response = await fetchImpl( url, {
			redirect: 'error',
			credentials: 'same-origin',
			headers: { Range: `bytes=0-${ maxBytes - 1 }` },
		} );
		if ( response.status === 401 || response.status === 403 ) {
			return {
				status: 'denied',
				bytesRead: 0,
				rangeHonored: false,
				xmp: null,
				c2paContainerFound: false,
				c2paVerified: false,
				filenameHints,
				inferredLevel: '',
				notice: 'Access to the image file was denied. Enter your disclosure manually.',
			};
		}
		if ( ! response.ok && response.status !== 206 ) {
			return {
				status: 'missing',
				bytesRead: 0,
				rangeHonored: false,
				xmp: null,
				c2paContainerFound: false,
				c2paVerified: false,
				filenameHints,
				inferredLevel: '',
				notice: 'The image file could not be read locally.',
			};
		}
		const bytes = await readBoundedBytes( response, maxBytes );
		const text = new TextDecoder( 'latin1' ).decode( bytes );
		const xmp = parseXmpMetadata( text );
		const c2paContainerFound = detectC2paJumbfBox( bytes );
		const rangeHonored = response.status === 206;

		let notice =
			'No embedded XMP or C2PA container bytes found in the leading 64 KB. Metadata may be stripped or absent; this does not prove human creation.';
		if ( xmp || c2paContainerFound || filenameHints.matches.length > 0 ) {
			notice =
				'Advisory metadata only. Confirm in your own words. Embedded metadata and filenames never set an AI level or prove signature verification.';
		}

		return {
			status: 'ok',
			bytesRead: bytes.byteLength,
			rangeHonored,
			xmp,
			c2paContainerFound,
			c2paVerified: false,
			filenameHints,
			inferredLevel: '',
			notice,
		};
	} catch {
		return {
			status: 'error',
			bytesRead: 0,
			rangeHonored: false,
			xmp: null,
			c2paContainerFound: false,
			c2paVerified: false,
			filenameHints,
			inferredLevel: '',
			notice: 'Local inspection could not read the image.',
		};
	}
}
