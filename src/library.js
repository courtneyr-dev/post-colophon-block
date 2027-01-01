import {
	creditTemplates,
	reusableWording,
	copyTemplate,
} from './contributions-model';
import {
	Button,
	CheckboxControl,
	PanelBody,
	SelectControl,
	TextControl,
	TextareaControl,
} from '@wordpress/components';
import { getLocaleLabels } from './i18n';
import { useDispatch, useSelect } from '@wordpress/data';
import apiFetch from '@wordpress/api-fetch';
import { useState, useEffect } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import {
	createInstanceId,
	disclosureTypes,
	disclosureDetails,
	normalizeDisclosures,
} from './model';

const scope = 'trail-imprint-post-colophon';
const empty = { id: '', title: '', text: '' };

function controlTitle( entries, entry ) {
	const matches = entries.filter( ( item ) => item.title === entry.title );
	if ( matches.length === 1 ) {
		return entry.title;
	}
	const sameRole = matches.filter( ( item ) => item.role === entry.role );
	const title = entry.role
		? `${ entry.title } — ${ entry.role }`
		: entry.title;
	return sameRole.length === 1
		? title
		: `${ title } (${ sameRole.indexOf( entry ) + 1 })`;
}

function useAccountLibrary( key, normalize ) {
	const raw = useSelect(
		( select ) => select( 'core/preferences' ).get( scope, key ),
		[ key ]
	);
	const { set } = useDispatch( 'core/preferences' );
	const entries = normalize( raw );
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
					user?.meta?.persisted_preferences?.[ scope ]?.[ key ];
				if (
					Array.isArray( stored ) &&
					JSON.stringify( normalize( stored ) ) ===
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
	}, [ pending, key, normalize ] );
	const update = ( next ) => {
		markFailed( false );
		announce(
			__(
				'Saving to your account. Keep this editor open.',
				'trail-imprint-post-colophon'
			)
		);
		set( scope, key, next );
		verify( next );
	};
	return { entries, update, status, failed, announce };
}

export default function Library( { selected, onChange, clientId } ) {
	const { entries, update, status, failed, announce } = useAccountLibrary(
		'library',
		normalizeDisclosures
	);
	const [ draft, edit ] = useState( empty );
	const [ removing, confirm ] = useState( '' );
	const types = disclosureTypes(
		[
			__( 'Board service and leadership', 'trail-imprint-post-colophon' ),
			__( 'Employment', 'trail-imprint-post-colophon' ),
			__( 'Clients and consulting', 'trail-imprint-post-colophon' ),
			__( 'Advisory roles', 'trail-imprint-post-colophon' ),
			__( 'Membership and volunteering', 'trail-imprint-post-colophon' ),
			__( 'Sponsorships and grants', 'trail-imprint-post-colophon' ),
			__(
				'Affiliate links and referrals',
				'trail-imprint-post-colophon'
			),
			__(
				'Gifts, travel and review copies',
				'trail-imprint-post-colophon'
			),
			__( 'Ownership and investments', 'trail-imprint-post-colophon' ),
			__( 'Personal relationships', 'trail-imprint-post-colophon' ),
			__(
				'Project contributions and maintainership',
				'trail-imprint-post-colophon'
			),
		],
		entries
	);
	const detailLabels = getLocaleLabels();
	const invalidDates = draft.start && draft.end && draft.end < draft.start;
	const listId = 'pcb-types-' + clientId;
	const save = () => {
		const [ entry ] = normalizeDisclosures( [
			{
				...draft,
				id: draft.id || createInstanceId(),
				title: draft.title.trim(),
				text: draft.text.trim(),
			},
		] );
		if ( ! entry || invalidDates ) {
			return;
		}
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
				const label = controlTitle( entries, entry );
				const copy = selected.find( ( item ) => item.id === entry.id );
				return (
					<div className="pcb-disclosure-item" key={ entry.id }>
						<CheckboxControl
							label={ label }
							help={ [
								disclosureDetails( entry, detailLabels ),
								entry.text,
							]
								.filter( Boolean )
								.join( ' — ' ) }
							checked={ !! copy }
							onChange={ ( checked ) =>
								checked
									? onChange( [ ...selected, entry ] )
									: unselect( entry.id )
							}
						/>
						{ copy &&
							JSON.stringify( copy ) !==
								JSON.stringify( entry ) && (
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
								label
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
								label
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
						{ controlTitle( missing, item ) } —{ ' ' }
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
							controlTitle( missing, item )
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
				label={ __( 'Disclosure type', 'trail-imprint-post-colophon' ) }
				list={ listId }
				value={ draft.type || '' }
				onChange={ ( type ) => edit( { ...draft, type } ) }
				help={ __(
					'Choose a suggestion or type your own. Saved types appear as suggestions in your library.',
					'trail-imprint-post-colophon'
				) }
			/>
			<datalist id={ listId }>
				{ types.map( ( type ) => (
					<option key={ type } value={ type } />
				) ) }
			</datalist>
			<TextControl
				label={ __(
					'Relationship or topic',
					'trail-imprint-post-colophon'
				) }
				value={ draft.title }
				onChange={ ( title ) => edit( { ...draft, title } ) }
			/>
			<TextControl
				label={ __( 'Organization', 'trail-imprint-post-colophon' ) }
				value={ draft.organization || '' }
				onChange={ ( organization ) =>
					edit( { ...draft, organization } )
				}
			/>
			<TextControl
				label={ __( 'Role', 'trail-imprint-post-colophon' ) }
				value={ draft.role || '' }
				onChange={ ( role ) => edit( { ...draft, role } ) }
			/>
			<SelectControl
				label={ __(
					'Relationship status',
					'trail-imprint-post-colophon'
				) }
				value={ draft.status || '' }
				options={ [
					{
						label: __( 'Not shown', 'trail-imprint-post-colophon' ),
						value: '',
					},
					...Array.from(
						new Set(
							[
								__( 'Current', 'trail-imprint-post-colophon' ),
								__( 'Former', 'trail-imprint-post-colophon' ),
								draft.status,
							].filter( Boolean )
						)
					).map( ( label ) => ( { label, value: label } ) ),
				] }
				onChange={ ( nextStatus ) =>
					edit( { ...draft, status: nextStatus } )
				}
			/>
			<TextControl
				type="date"
				label={ __( 'Start date', 'trail-imprint-post-colophon' ) }
				value={ draft.start || '' }
				onChange={ ( start ) => edit( { ...draft, start } ) }
			/>
			<TextControl
				type="date"
				label={ __( 'End date', 'trail-imprint-post-colophon' ) }
				value={ draft.end || '' }
				onChange={ ( end ) => edit( { ...draft, end } ) }
			/>
			{ invalidDates && (
				<p role="alert">
					{ __(
						'End date must be on or after the start date.',
						'trail-imprint-post-colophon'
					) }
				</p>
			) }
			<TextareaControl
				label={ __( 'Disclosure text', 'trail-imprint-post-colophon' ) }
				value={ draft.text }
				onChange={ ( text ) => edit( { ...draft, text } ) }
			/>
			<Button
				variant="primary"
				disabled={
					!! invalidDates ||
					! draft.title.trim() ||
					! draft.text.trim()
				}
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

function wordingSummary( item ) {
	return [ item.label, item.statement, item.contributor, item.role ]
		.filter( Boolean )
		.join( ' · ' );
}

export function CreditLibrary( { items, onChange } ) {
	const { entries, update, status, failed } = useAccountLibrary(
		'credits',
		creditTemplates
	);
	const [ selected, choose ] = useState( [] );
	const [ confirming, confirmAction ] = useState( '' );
	const chosen = entries.filter( ( entry ) =>
		selected.includes( JSON.stringify( entry ) )
	);
	function action( key, label, apply ) {
		const active = confirming === key;
		return (
			<>
				<Button
					variant="secondary"
					onClick={ () => {
						if ( ! active ) {
							confirmAction( key );
							return;
						}
						confirmAction( '' );
						apply();
					} }
				>
					{ active
						? sprintf(
								/* translators: %s: Action requiring confirmation. */
								__(
									'Confirm: %s',
									'trail-imprint-post-colophon'
								),
								label
							)
						: label }
				</Button>
				{ active && (
					<Button
						variant="tertiary"
						onClick={ () => confirmAction( '' ) }
					>
						{ __( 'Cancel', 'trail-imprint-post-colophon' ) }
					</Button>
				) }
			</>
		);
	}
	return (
		<PanelBody
			title={ __( 'Reusable credits', 'trail-imprint-post-colophon' ) }
			initialOpen={ false }
		>
			<p>
				{ __(
					'Save a label, public statement, contributor and role to your account. Add selected copies to this post, then set scope, sources, terms, AI levels and review details separately.',
					'trail-imprint-post-colophon'
				) }
			</p>
			{ entries.map( ( entry, index ) => {
				const key = JSON.stringify( entry );
				return (
					<fieldset key={ entry.id }>
						<legend>
							{ index + 1 }. { entry.label }
						</legend>
						<CheckboxControl
							label={ wordingSummary( entry ) }
							checked={ selected.includes( key ) }
							onChange={ ( checked ) =>
								choose(
									checked
										? [ ...selected, key ]
										: selected.filter(
												( value ) => value !== key
											)
								)
							}
						/>
						{ action(
							'remove' + key,
							__(
								'Remove from reusable credits',
								'trail-imprint-post-colophon'
							),
							() =>
								update(
									entries.filter(
										( row ) => row.id !== entry.id
									)
								)
						) }
					</fieldset>
				);
			} ) }
			{ entries.length > 0 && (
				<Button
					variant="secondary"
					disabled={ ! chosen.length }
					onClick={ () => {
						onChange( [
							...items,
							...chosen.map( ( entry ) => copyTemplate( entry ) ),
						] );
						choose( [] );
					} }
				>
					{ __(
						'Add selected copies',
						'trail-imprint-post-colophon'
					) }
				</Button>
			) }
			{ items.map( ( item, index ) => {
				const wording = reusableWording( item );
				const source = entries.find(
					( entry ) => entry.id === item?.libraryId
				);
				if ( ! wording && ! source ) {
					return null;
				}
				const key = JSON.stringify( [ index, item, source ] );
				return (
					<fieldset key={ item.id || index }>
						<legend>
							{ sprintf(
								/* translators: %d: Position in the current post. */
								__(
									'Post credit %d',
									'trail-imprint-post-colophon'
								),
								index + 1
							) }
						</legend>
						<p>
							{ wordingSummary(
								reusableWording( item ) || {
									label: String( item.label || '' ),
									statement: String( item.statement || '' ),
								}
							) }
						</p>
						{ wording && (
							<Button
								variant="secondary"
								onClick={ () => {
									const entry = {
										id: createInstanceId(),
										...wording,
									};
									update( [ ...entries, entry ] );
									onChange(
										items.map( ( row, i ) =>
											i === index
												? {
														...row,
														libraryId: entry.id,
													}
												: row
										)
									);
								} }
							>
								{ __(
									'Save as new reusable credit',
									'trail-imprint-post-colophon'
								) }
							</Button>
						) }
						{ source &&
							JSON.stringify( wording ) !==
								JSON.stringify( reusableWording( source ) ) && (
								<>
									<p>
										{ __(
											'Account wording differs. Refresh replaces all four wording fields in this post. Updating the account leaves other posts unchanged.',
											'trail-imprint-post-colophon'
										) }
									</p>
									<p>{ wordingSummary( source ) }</p>
									{ action(
										'refresh' + key,
										__(
											'Refresh this copy',
											'trail-imprint-post-colophon'
										),
										() =>
											onChange(
												items.map( ( row, i ) =>
													i === index
														? copyTemplate(
																source,
																row
															)
														: row
												)
											)
									) }
									{ wording &&
										action(
											'update' + key,
											__(
												'Update account wording',
												'trail-imprint-post-colophon'
											),
											() =>
												update(
													entries.map( ( row ) =>
														row.id === source.id
															? {
																	id: source.id,
																	...wording,
																}
															: row
													)
												)
										) }
								</>
							) }
					</fieldset>
				);
			} ) }
			<p role="status">{ status }</p>
			{ failed && (
				<Button
					variant="secondary"
					onClick={ () => update( [ ...entries ] ) }
				>
					{ __( 'Retry credit save', 'trail-imprint-post-colophon' ) }
				</Button>
			) }
		</PanelBody>
	);
}
