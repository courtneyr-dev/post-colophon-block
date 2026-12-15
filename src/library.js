import {
	Button,
	CheckboxControl,
	PanelBody,
	TextControl,
	TextareaControl,
} from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import apiFetch from '@wordpress/api-fetch';
import { useState, useEffect } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { createInstanceId, normalizeDisclosures } from './model';

const scope = 'trail-imprint-post-colophon';
const empty = { id: '', title: '', text: '' };

export default function Library( { selected, onChange } ) {
	const raw = useSelect(
		( select ) => select( 'core/preferences' ).get( scope, 'library' ),
		[]
	);
	const { set } = useDispatch( 'core/preferences' );
	const entries = normalizeDisclosures( raw );
	const [ draft, edit ] = useState( empty );
	const [ removing, confirm ] = useState( '' );
	const [ status, announce ] = useState( '' );
	const [ pending, verify ] = useState( null );
	const [ failed, markFailed ] = useState( false );
	useEffect( () => {
		if ( ! pending ) {
			return;
		}
		let stopped = false;
		let timer;
		const check = async ( remaining ) => {
			try {
				const user = await apiFetch( {
					path: '/wp/v2/users/me?context=edit&_fields=meta',
					cache: 'no-store',
				} );
				if ( stopped ) {
					return;
				}
				const stored =
					user?.meta?.persisted_preferences?.[ scope ]?.library;
				if (
					Array.isArray( stored ) &&
					JSON.stringify( normalizeDisclosures( stored ) ) ===
						JSON.stringify( pending )
				) {
					announce(
						__(
							'Saved to your account.',
							'trail-imprint-post-colophon'
						)
					);
					verify( null );
					return;
				}
			} catch {
				// A failed read cannot confirm WordPress saved the preferences.
			}
			if ( stopped ) {
				return;
			}
			if ( remaining > 0 ) {
				timer = setTimeout( () => check( remaining - 1 ), 2000 );
			} else {
				announce(
					__(
						'Account save unconfirmed. Retry before leaving this editor.',
						'trail-imprint-post-colophon'
					)
				);
				markFailed( true );
				verify( null );
			}
		};
		timer = setTimeout( () => check( 2 ), 3000 );
		return () => {
			stopped = true;
			clearTimeout( timer );
		};
	}, [ pending ] );
	const update = ( next ) => {
		markFailed( false );
		announce(
			__(
				'Saving to your account. Keep this editor open.',
				'trail-imprint-post-colophon'
			)
		);
		set( scope, 'library', next );
		verify( next );
	};
	const save = () => {
		const entry = {
			id: draft.id || createInstanceId(),
			title: draft.title.trim(),
			text: draft.text.trim(),
		};
		update(
			draft.id
				? entries.map( ( item ) =>
						item.id === entry.id ? entry : item
					)
				: [ ...entries, entry ]
		);
		edit( empty );
	};
	const remove = ( id ) => {
		update( entries.filter( ( item ) => item.id !== id ) );
		if ( draft.id === id ) {
			edit( empty );
		}
		confirm( '' );
	};
	const unselect = ( id ) =>
		onChange( selected.filter( ( item ) => item.id !== id ) );
	const missing = selected.filter(
		( item ) => ! entries.some( ( entry ) => entry.id === item.id )
	);
	return (
		<PanelBody
			title={ __( 'Disclosure library', 'trail-imprint-post-colophon' ) }
			initialOpen={ false }
		>
			<p>
				{ __(
					'Only checked entries appear in this block. Library changes never update published posts automatically.',
					'trail-imprint-post-colophon'
				) }
			</p>
			{ entries.map( ( entry ) => {
				const copy = selected.find( ( item ) => item.id === entry.id );
				return (
					<div className="pcb-disclosure-item" key={ entry.id }>
						<CheckboxControl
							label={ entry.title }
							help={ entry.text }
							checked={ !! copy }
							onChange={ ( checked ) =>
								checked
									? onChange( [ ...selected, entry ] )
									: unselect( entry.id )
							}
						/>
						{ copy &&
							( copy.title !== entry.title ||
								copy.text !== entry.text ) && (
								<Button
									variant="secondary"
									onClick={ () =>
										onChange(
											selected.map( ( item ) =>
												item.id === entry.id
													? entry
													: item
											)
										)
									}
								>
									{ __(
										'Update this copy',
										'trail-imprint-post-colophon'
									) }
								</Button>
							) }
						<Button
							variant="tertiary"
							onClick={ () => {
								edit( entry );
								announce( '' );
							} }
						>
							{ sprintf(
								/* translators: %s: Disclosure title. */
								__( 'Edit %s', 'trail-imprint-post-colophon' ),
								entry.title
							) }
						</Button>{ ' ' }
						<Button
							variant="tertiary"
							isDestructive
							onClick={ () => confirm( entry.id ) }
						>
							{ sprintf(
								/* translators: %s: Disclosure title. */
								__(
									'Remove %s',
									'trail-imprint-post-colophon'
								),
								entry.title
							) }
						</Button>
						{ removing === entry.id && (
							<div>
								<Button
									variant="secondary"
									isDestructive
									onClick={ () => remove( entry.id ) }
								>
									{ __(
										'Confirm removal from library',
										'trail-imprint-post-colophon'
									) }
								</Button>
								<Button onClick={ () => confirm( '' ) }>
									{ __(
										'Cancel',
										'trail-imprint-post-colophon'
									) }
								</Button>
							</div>
						) }
					</div>
				);
			} ) }
			{ missing.map( ( item ) => (
				<div key={ item.id }>
					<p>
						{ item.title } —{ ' ' }
						{ __(
							'Saved copy only',
							'trail-imprint-post-colophon'
						) }
					</p>
					<Button
						variant="secondary"
						onClick={ () => unselect( item.id ) }
					>
						{ sprintf(
							/* translators: %s: Disclosure title. */
							__(
								'Remove %s from this post',
								'trail-imprint-post-colophon'
							),
							item.title
						) }
					</Button>
				</div>
			) ) }
			{ entries.length > 0 && (
				<Button
					variant="secondary"
					onClick={ () => onChange( [ ...entries, ...missing ] ) }
				>
					{ __(
						'Use all and refresh copies',
						'trail-imprint-post-colophon'
					) }
				</Button>
			) }
			<hr />
			<p>
				{ draft.id
					? __( 'Edit disclosure', 'trail-imprint-post-colophon' )
					: __( 'New disclosure', 'trail-imprint-post-colophon' ) }
			</p>
			<TextControl
				label={ __(
					'Relationship or topic',
					'trail-imprint-post-colophon'
				) }
				value={ draft.title }
				onChange={ ( title ) => edit( { ...draft, title } ) }
			/>
			<TextareaControl
				label={ __( 'Disclosure text', 'trail-imprint-post-colophon' ) }
				value={ draft.text }
				onChange={ ( text ) => edit( { ...draft, text } ) }
			/>
			<Button
				variant="primary"
				disabled={ ! draft.title.trim() || ! draft.text.trim() }
				onClick={ save }
			>
				{ draft.id
					? __(
							'Save changes to library',
							'trail-imprint-post-colophon'
						)
					: __( 'Add to library', 'trail-imprint-post-colophon' ) }
			</Button>
			{ draft.id && (
				<Button onClick={ () => edit( empty ) }>
					{ __( 'Cancel edit', 'trail-imprint-post-colophon' ) }
				</Button>
			) }
			<p role="status">{ status }</p>
			{ failed && (
				<Button
					variant="secondary"
					onClick={ () => update( [ ...entries ] ) }
				>
					{ __(
						'Retry account save',
						'trail-imprint-post-colophon'
					) }
				</Button>
			) }
		</PanelBody>
	);
}
