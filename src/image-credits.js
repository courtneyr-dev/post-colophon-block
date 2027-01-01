import { imageReviewInputs, imageReviewKey, sha256Hex } from './review-state';
import {
	Button,
	PanelBody,
	SelectControl,
	TextControl,
	TextareaControl,
} from '@wordpress/components';
import { store as blockEditorStore } from '@wordpress/block-editor';
import { useEffect, useMemo, useRef, useState } from '@wordpress/element';
import { useDispatch, useSelect } from '@wordpress/data';
import { __, sprintf } from '@wordpress/i18n';
import {
	duplicateImages,
	findPostImages,
	formatLevelText,
	imageEntries,
	linkedImage,
} from './model';

export function ImageList( { entries, labels } ) {
	if ( ! entries.length ) {
		return null;
	}
	return (
		<ul className="pcb-image-credits">
			{ entries.map( ( item, index ) => (
				<li key={ index } data-ail-image={ item.level || undefined }>
					<strong>{ item.label.trim() }</strong>
					{ ' — ' }
					{ formatLevelText( item.level, labels, true ) }
					{ item.level && item.note.trim() ? '. ' : '' }
					{ item.note.trim() }
				</li>
			) ) }
		</ul>
	);
}

function useSiteKey() {
	const [ site, setSite ] = useState( null );
	useEffect( () => {
		const { origin, pathname } = window.location;
		const admin = pathname.lastIndexOf( '/wp-admin/' );
		if ( admin < 0 || ! window.crypto?.subtle ) {
			setSite( '' );
			return;
		}
		const bytes = new TextEncoder().encode(
			origin + pathname.slice( 0, admin )
		);
		window.crypto.subtle.digest( 'SHA-256', bytes ).then(
			( digest ) =>
				setSite(
					Array.from( new Uint8Array( digest ), ( byte ) =>
						byte.toString( 16 ).padStart( 2, '0' )
					).join( '' )
				),
			() => setSite( '' )
		);
	}, [] );
	return site;
}

function imageTitle( item, index ) {
	return item.id
		? sprintf(
				/* translators: %d: WordPress attachment ID. */
				__( 'Media #%d', 'trail-imprint-post-colophon' ),
				item.id
			)
		: sprintf(
				/* translators: %d: position in the image list. */
				__( 'Manual image %d', 'trail-imprint-post-colophon' ),
				index + 1
			);
}

export function ImageFields( { value, onChange, labels } ) {
	const entries = imageEntries( value );
	return entries.map( ( item, index ) => {
		const update = ( patch ) =>
			onChange(
				entries.map( ( entry, i ) =>
					i === index ? { ...entry, ...patch } : entry
				)
			);
		return (
			<fieldset className="pcb-image-fields" key={ index }>
				<legend>{ imageTitle( item, index ) }</legend>
				<TextControl
					label={ __(
						'Public image name',
						'trail-imprint-post-colophon'
					) }
					value={ item.label }
					onChange={ ( label ) => update( { label } ) }
					__next40pxDefaultSize
				/>

				{ item.level !== '' && (
					<p className="pcb-level">
						{ formatLevelText( item.level, labels, true ) }
					</p>
				) }
				<TextareaControl
					label={ __(
						'How you made this image, tools and credits',
						'trail-imprint-post-colophon'
					) }
					value={ item.note }
					onChange={ ( note ) => update( { note } ) }
				/>
			</fieldset>
		);
	} );
}

function ImageReview( { item, values, update } ) {
	const media = useSelect(
		( select ) => select( 'core' )?.getMedia?.( item.id ),
		[ item.id ]
	);
	const key = imageReviewKey( item.id, values, media );
	const [ result, setResult ] = useState( null );
	useEffect( () => {
		if ( ! key ) {
			return;
		}
		let active = true;
		sha256Hex( key ).then( ( digest ) => {
			if ( active ) {
				setResult( { key, digest } );
			}
		} );
		return () => {
			active = false;
		};
	}, [ key ] );
	const digest = result?.key === key ? result.digest : '';
	const same = digest && digest === item.imageDigest;
	let message;
	if ( ! digest ) {
		message = __(
			'Image comparison unavailable. Check the file manually.',
			'trail-imprint-post-colophon'
		);
	} else if ( same ) {
		message = __(
			'Image details match your last check.',
			'trail-imprint-post-colophon'
		);
	} else if ( item.imageDigest ) {
		message = __(
			'Image content or source changed. Check this credit again.',
			'trail-imprint-post-colophon'
		);
	} else {
		message = __(
			'Check the image before recording a comparison.',
			'trail-imprint-post-colophon'
		);
	}
	return (
		<>
			<p role="status">{ message }</p>
			{ values?.size > 1 && (
				<p>
					{ __(
						'This image has different uses. Review each one before confirming the shared credit.',
						'trail-imprint-post-colophon'
					) }
				</p>
			) }
			{ digest && ! same && (
				<Button
					variant="secondary"
					onClick={ () => update( { imageDigest: digest } ) }
				>
					{ __(
						'I checked all uses of this image',
						'trail-imprint-post-colophon'
					) }
				</Button>
			) }
		</>
	);
}

export function ImagePanel( { value, onChange, options } ) {
	const entries = imageEntries( value );
	const duplicates = duplicateImages( entries );
	const focusIndex = useRef( null );
	const site = useSiteKey();
	const { selectBlock } = useDispatch( blockEditorStore );
	const { blocks, featured } = useSelect( ( select ) => {
		const featuredId =
			select( 'core/editor' )?.getEditedPostAttribute?.(
				'featured_media'
			);
		return {
			blocks: select( blockEditorStore ).getBlocks(),
			featured: featuredId,
		};
	}, [] );
	const images = useMemo(
		() => findPostImages( blocks, featured ),
		[ blocks, featured ]
	);
	const reviewIds = JSON.stringify(
		entries.map( ( item ) => item.id ).filter( Boolean )
	);
	const reviewInputs = useMemo(
		() => imageReviewInputs( blocks, JSON.parse( reviewIds ), featured ),
		[ blocks, reviewIds, featured ]
	);
	const available = site
		? images.filter(
				( image ) =>
					! entries.some(
						( entry ) =>
							entry.site === site && entry.id === image.id
					)
			)
		: [];
	const relinkable = site
		? images.filter(
				( image ) =>
					! entries.some(
						( entry ) =>
							entry.site === site &&
							entry.id === image.id &&
							( entry.label || entry.note || entry.level )
					)
			)
		: [];
	const choices = ( candidates ) => [
		{
			value: '',
			label: __( 'Select an image', 'trail-imprint-post-colophon' ),
		},
		...candidates.map( ( { id, alt } ) => ( {
			value: String( id ),
			label:
				'#' +
				id +
				' ' +
				( id === featured
					? __( 'Featured image', 'trail-imprint-post-colophon' )
					: alt ),
		} ) ),
	];
	const add = ( selected ) => {
		focusIndex.current = entries.length;
		onChange( [
			...entries,
			...selected.map( ( { id } ) => ( {
				id,
				site: id ? site : '',
				label: '',
				level: '',
				note: '',
			} ) ),
		] );
	};
	return (
		<PanelBody
			title={ __( 'Image disclosures', 'trail-imprint-post-colophon' ) }
			initialOpen={ false }
		>
			<p>
				{ __(
					'Write image names and notes in the block. Set each AI level here. Readers see entries with a name and either a level or a note.',
					'trail-imprint-post-colophon'
				) }
			</p>
			{ entries.length > 0 && (
				<p>
					{ __(
						'A file replaced at the same URL without a metadata change may go undetected. Reload the editor to check updated media details.',
						'trail-imprint-post-colophon'
					) }
				</p>
			) }
			{ site === '' && (
				<p>
					{ __(
						'Site identity is unavailable. Use manual credits until you can confirm links in the secure post editor.',
						'trail-imprint-post-colophon'
					) }
				</p>
			) }
			{ available.length > 0 && (
				<SelectControl
					label={ __(
						'Choose a post image',
						'trail-imprint-post-colophon'
					) }
					value=""
					options={ choices( available ) }
					onChange={ ( id ) => {
						if ( id ) {
							add( [ { id: Number( id ) } ] );
						}
					} }
					__next40pxDefaultSize
				/>
			) }
			{ available.length > 0 && (
				<Button variant="secondary" onClick={ () => add( available ) }>
					{ __(
						'Add remaining post images',
						'trail-imprint-post-colophon'
					) }
				</Button>
			) }
			{ entries.map( ( item, index ) => {
				const image = linkedImage( item, images, site );
				const update = ( patch ) =>
					onChange(
						entries.map( ( entry, i ) =>
							i === index ? { ...entry, ...patch } : entry
						)
					);
				return (
					<fieldset
						key={ index }
						tabIndex={ -1 }
						ref={ ( node ) => {
							if ( node && focusIndex.current === index ) {
								focusIndex.current = null;
								node.focus();
							}
						} }
					>
						<legend>{ imageTitle( item, index ) }</legend>
						{ duplicates.has( item ) && (
							<p role="status">
								{ __(
									'This image already has a credit. Readers see the first complete entry. Combine the wording or remove a duplicate.',
									'trail-imprint-post-colophon'
								) }
							</p>
						) }
						{ image && (
							<ImageReview
								item={ item }
								values={ reviewInputs.get( item.id ) }
								update={ update }
							/>
						) }
						{ image && item.id === featured && (
							<p>
								{ __(
									'Featured image',
									'trail-imprint-post-colophon'
								) }
							</p>
						) }
						{ image?.alt && <p>{ image.alt }</p> }
						{ image?.clientId && (
							<Button
								variant="secondary"
								onClick={ () => selectBlock( image.clientId ) }
							>
								{ __(
									'Select first use in post',
									'trail-imprint-post-colophon'
								) }
							</Button>
						) }
						{ item.id > 0 && site !== null && ! image && (
							<p>
								{ __(
									'This image link is missing or belongs to another site. Relink it and check the image again.',
									'trail-imprint-post-colophon'
								) }
							</p>
						) }
						{ ! image && relinkable.length > 0 && (
							<SelectControl
								label={ __(
									'Relink to a post image',
									'trail-imprint-post-colophon'
								) }
								value=""
								options={ choices( relinkable ) }
								onChange={ ( id ) => {
									if ( id ) {
										const selected = Number( id );
										if (
											! relinkable.some(
												( candidate ) =>
													candidate.id === selected
											)
										) {
											return;
										}
										const kept = entries.filter(
											( entry ) =>
												entry.site !== site ||
												entry.id !== selected
										);
										focusIndex.current =
											kept.indexOf( item );
										onChange(
											kept.map( ( entry ) =>
												entry === item
													? {
															...entry,
															id: selected,
															imageDigest: '',
															site,
														}
													: entry
											)
										);
									}
								} }
								__next40pxDefaultSize
							/>
						) }
						<SelectControl
							label={ __(
								'Image AI level',
								'trail-imprint-post-colophon'
							) }
							value={ item.level }
							options={ options }
							onChange={ ( level ) => update( { level } ) }
							__next40pxDefaultSize
						/>
						<Button
							variant="secondary"
							isDestructive
							onClick={ () =>
								onChange(
									entries.filter( ( _, i ) => i !== index )
								)
							}
						>
							{ __(
								'Remove image disclosure',
								'trail-imprint-post-colophon'
							) }
						</Button>
					</fieldset>
				);
			} ) }
			<Button variant="secondary" onClick={ () => add( [ { id: 0 } ] ) }>
				{ __( 'Add image manually', 'trail-imprint-post-colophon' ) }
			</Button>
		</PanelBody>
	);
}
