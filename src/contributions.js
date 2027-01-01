import { beginExportSession, exportToCsv, exportToJson } from './export';
import {
	InspectorControls,
	store as blockEditorStore,
} from '@wordpress/block-editor';
import {
	Button,
	CheckboxControl,
	PanelBody,
	TextControl,
	TextareaControl,
	SelectControl,
} from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { useEffect, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { createInstanceId, VALID_LICENSES } from './model';
import {
	contributionTargets,
	normalizeTimeRange,
	normalizeSafeUrl,
	contributionEntries,
	reviewEntry,
	isPublishableContribution,
} from './contributions-model';
import {
	computeTargetDigests,
	evaluateReviewState,
	matchTargetsForContribution,
	sha256Hex,
	targetKeyFor,
} from './review-state';

function Scope( { items, update, levels, licenses } ) {
	const { blocks, siteUrl } = useSelect(
		( select ) => ( {
			blocks: select( blockEditorStore ).getBlocks(),
			siteUrl: select( 'core' )?.getSite?.()?.url,
		} ),
		[]
	);
	const [ live, setLive ] = useState( null );
	const key = JSON.stringify( contributionTargets( blocks ) );
	useEffect( () => {
		let active = true;
		const targets = JSON.parse( key );
		Promise.all( [
			sha256Hex( siteUrl || '' ),
			Promise.all(
				targets.map( async ( t ) => ( {
					...t,
					...( await computeTargetDigests( t ) ),
				} ) )
			),
		] ).then( ( [ site, results ] ) => {
			if ( active ) {
				setLive( {
					key,
					siteUrl,
					site: siteUrl ? site : '',
					targets: results,
				} );
			}
		} );
		return () => {
			active = false;
		};
	}, [ key, siteUrl ] );
	const ready = live?.key === key && live.siteUrl === siteUrl;
	const targets = ready ? live.targets : [];
	const site = ready ? live.site : '';
	const choices = Array.from(
		new Map(
			targets
				.filter( ( t ) => t.targetType !== 'image' )
				.map( ( t ) => [ targetKeyFor( t ), t ] )
		).values()
	);
	return items.map( ( item, index ) => {
		const entry = reviewEntry( item );
		const change = ( patch ) => {
			if (
				! patch.review &&
				Object.keys( patch ).some( ( name ) =>
					[
						'sourceUrl',
						'rangeStart',
						'rangeEnd',
						'language',
						'location',
					].includes( name )
				)
			) {
				patch.review = {
					...item.review,
					targetDigest: '',
					sourceDigest: '',
				};
			}
			update( index, patch );
		};
		const review = item.review || {};
		const field = ( name, label, type = 'text' ) => (
			<TextControl
				label={ label }
				type={ type }
				value={ item[ name ] || '' }
				onChange={ ( v ) => change( { [ name ]: v } ) }
			/>
		);
		const reviewField = ( name, label, type = 'text' ) => (
			<TextControl
				label={ label }
				type={ type }
				value={ review[ name ] || '' }
				onChange={ ( v ) =>
					change( {
						review: {
							...review,
							[ name ]: v,
							targetDigest: '',
							sourceDigest: '',
						},
					} )
				}
			/>
		);
		const matches = matchTargetsForContribution( entry, targets );
		const target = matches[ 0 ];
		const linked =
			entry.anchor || entry.attachmentId ? targetKeyFor( entry ) : '';
		const canClassify =
			! linked &&
			[ '', 'manual', 'image', 'url', 'page-slide' ].includes(
				entry.targetType
			);
		const foreign =
			entry.attachmentId > 0 && ( ! site || site !== entry.site );
		const state = evaluateReviewState( entry, targets, site );
		const messages = {
			unchecked: __(
				'No review recorded.',
				'trail-imprint-post-colophon'
			),
			missing: __(
				'Linked content is missing. Your credit stays public.',
				'trail-imprint-post-colophon'
			),
			ambiguous: __(
				'Check the link manually. The site or matching blocks differ.',
				'trail-imprint-post-colophon'
			),
			unverifiable: __(
				'To track changes, link one local item, add a reviewer and date, then confirm the review.',
				'trail-imprint-post-colophon'
			),
			'changed-content': __(
				'The credited content changed. Review it again.',
				'trail-imprint-post-colophon'
			),
			'changed-source': __(
				'The credited source changed. Review it again.',
				'trail-imprint-post-colophon'
			),
			reviewed: __(
				'The linked block matches the recorded review.',
				'trail-imprint-post-colophon'
			),
		};
		const canConfirm =
			ready &&
			! foreign &&
			matches.length === 1 &&
			target.verifiable &&
			entry.review.date &&
			entry.review.reviewer &&
			normalizeTimeRange( item.rangeStart, item.rangeEnd ).valid;
		return (
			<PanelBody
				key={ item.id }
				initialOpen={ false }
				title={
					item.label ||
					sprintf(
						/* translators: %d: Position in the list of credits. */
						__( 'Credit %d', 'trail-imprint-post-colophon' ),
						index + 1
					)
				}
			>
				<SelectControl
					label={ __(
						'Linked content',
						'trail-imprint-post-colophon'
					) }
					disabled={ ! ready }
					value={
						foreign || ( linked && ! target ) ? 'unknown' : linked
					}
					options={ [
						{
							value: '',
							label: __(
								'Manual description',
								'trail-imprint-post-colophon'
							),
						},
						...( foreign || ( linked && ! target )
							? [
									{
										value: 'unknown',
										label: __(
											'Relink this credit',
											'trail-imprint-post-colophon'
										),
									},
								]
							: [] ),
						...choices.map( ( t ) => ( {
							value: targetKeyFor( t ),
							label: [
								t.blockType,
								t.anchor || t.attachmentId,
								t.label,
							]
								.filter( Boolean )
								.join( ' · ' ),
						} ) ),
					] }
					onChange={ ( v ) => {
						const next = choices.find(
							( t ) => targetKeyFor( t ) === v
						);
						change( {
							targetType: next?.targetType || 'manual',
							blockType: next?.blockType || '',
							anchor: next?.anchor || '',
							attachmentId: next?.attachmentId || 0,
							site: next?.attachmentId ? site : '',
							review: {
								...review,
								targetDigest: '',
								sourceDigest: '',
								reviewedTargetKey: '',
							},
						} );
					} }
				/>
				{ canClassify && (
					<SelectControl
						label={ __(
							'Unlinked credit type',
							'trail-imprint-post-colophon'
						) }
						help={ __(
							'Set the type in JSON and CSV downloads. This does not link or verify the credit.',
							'trail-imprint-post-colophon'
						) }
						value={ entry.targetType || 'manual' }
						options={ [
							{
								value: 'manual',
								label: __(
									'Manual description',
									'trail-imprint-post-colophon'
								),
							},
							{
								value: 'image',
								label: __(
									'Image',
									'trail-imprint-post-colophon'
								),
							},
							{
								value: 'url',
								label: __(
									'URL',
									'trail-imprint-post-colophon'
								),
							},
							{
								value: 'page-slide',
								label: __(
									'Page or slide',
									'trail-imprint-post-colophon'
								),
							},
						] }
						onChange={ ( targetType ) => change( { targetType } ) }
					/>
				) }
				{ field(
					'location',
					__(
						'Page, slide or passage',
						'trail-imprint-post-colophon'
					)
				) }
				{ field(
					'language',
					__( 'Language', 'trail-imprint-post-colophon' )
				) }
				{ [ 'manual', 'audio', 'video', '' ].includes(
					entry.targetType
				) ||
				item.rangeStart ||
				item.rangeEnd ? (
					<>
						{ field(
							'rangeStart',
							__(
								'Start (mm:ss or hh:mm:ss)',
								'trail-imprint-post-colophon'
							)
						) }
						{ field(
							'rangeEnd',
							__(
								'End (mm:ss or hh:mm:ss)',
								'trail-imprint-post-colophon'
							)
						) }
					</>
				) : null }
				<SelectControl
					label={ __(
						'AI involvement for this credit',
						'trail-imprint-post-colophon'
					) }
					value={ entry.level }
					options={ levels }
					onChange={ ( level ) => change( { level } ) }
				/>
				{ field(
					'contributor',
					__( 'Contributor', 'trail-imprint-post-colophon' )
				) }
				{ field( 'role', __( 'Role', 'trail-imprint-post-colophon' ) ) }
				{ field(
					'withheld',
					__(
						'Public explanation of withheld details',
						'trail-imprint-post-colophon'
					)
				) }
				{ field(
					'sourceUrl',
					__( 'Public source URL', 'trail-imprint-post-colophon' ),
					'url'
				) }
				{ item.sourceUrl && ! normalizeSafeUrl( item.sourceUrl ) && (
					<p role="alert">
						{ __(
							'Only valid HTTP or HTTPS links appear in the credit.',
							'trail-imprint-post-colophon'
						) }
					</p>
				) }
				{ field(
					'sourceLabel',
					__( 'Source link text', 'trail-imprint-post-colophon' )
				) }
				<SelectControl
					label={ __( 'Reuse terms', 'trail-imprint-post-colophon' ) }
					value={ entry.license }
					options={ VALID_LICENSES.map( ( value ) => ( {
						value,
						label: value
							? licenses[ value ]
							: __( 'Not shown', 'trail-imprint-post-colophon' ),
					} ) ) }
					onChange={ ( license ) => change( { license } ) }
				/>
				{ entry.license === 'custom' &&
					field(
						'licenseCustom',
						__( 'Custom terms', 'trail-imprint-post-colophon' )
					) }
				{ reviewField(
					'reviewer',
					__( 'Reviewed by', 'trail-imprint-post-colophon' )
				) }
				{ reviewField(
					'date',
					__( 'Review date', 'trail-imprint-post-colophon' ),
					'date'
				) }
				{ reviewField(
					'environment',
					__( 'Review environment', 'trail-imprint-post-colophon' )
				) }
				{ reviewField(
					'method',
					__( 'Review method', 'trail-imprint-post-colophon' )
				) }
				{ reviewField(
					'limits',
					__( 'Review limits', 'trail-imprint-post-colophon' )
				) }
				<p role="status">
					{ ready && messages[ state.status ] }{ ' ' }
					{ ( entry.attachmentId > 0 ||
						entry.targetType === 'audio' ||
						entry.targetType === 'video' ) &&
						__(
							'Replacing a file at the same URL can go undetected.',
							'trail-imprint-post-colophon'
						) }
					{ entry.sourceUrl && (
						<>
							{ ' ' }
							{ __(
								'Check the source link manually. Its contents can change without a new URL.',
								'trail-imprint-post-colophon'
							) }
						</>
					) }
				</p>
				<Button
					variant="secondary"
					disabled={ ! canConfirm }
					onClick={ () =>
						change( {
							review: {
								...review,
								reviewedTargetKey: target.targetKey,
								targetDigest: target.targetDigest,
								sourceDigest: target.sourceDigest,
							},
						} )
					}
				>
					{ __(
						'Confirm human review',
						'trail-imprint-post-colophon'
					) }
				</Button>
			</PanelBody>
		);
	} );
}

export default function Contributions( { value, onChange, levels, licenses } ) {
	const items = Array.isArray( value )
		? value.filter( ( v ) => v && typeof v === 'object' )
		: [];
	function update( index, patch ) {
		onChange(
			items.map( ( item, i ) =>
				i === index ? { ...item, ...patch } : item
			)
		);
	}
	return (
		<>
			{ items.length > 0 && (
				<InspectorControls>
					<Scope
						items={ items }
						update={ update }
						levels={ levels }
						licenses={ licenses }
					/>
				</InspectorControls>
			) }
			{ items.map( ( item, index ) => (
				<fieldset key={ item.id }>
					<legend>
						{ sprintf(
							/* translators: %d: Position in the list of credits. */
							__( 'Credit %d', 'trail-imprint-post-colophon' ),
							index + 1
						) }
					</legend>
					<TextControl
						label={ __(
							'Credit label',
							'trail-imprint-post-colophon'
						) }
						value={ item.label || '' }
						onChange={ ( label ) => update( index, { label } ) }
					/>
					<TextareaControl
						label={ __(
							'Public statement',
							'trail-imprint-post-colophon'
						) }
						value={ item.statement || '' }
						onChange={ ( statement ) =>
							update( index, { statement } )
						}
					/>
					{ ! normalizeTimeRange( item.rangeStart, item.rangeEnd )
						.valid ? (
						<p role="alert">
							{ __(
								'Enter both times in the sidebar with the end after the start. This credit is hidden until corrected.',
								'trail-imprint-post-colophon'
							) }
						</p>
					) : (
						! isPublishableContribution(
							contributionEntries( [ item ] )[ 0 ]
						) && (
							<p>
								{ __(
									'Add a label and a statement or credit details to publish. Set the scope in the block sidebar.',
									'trail-imprint-post-colophon'
								) }
							</p>
						)
					) }
					<Button
						isDestructive
						variant="link"
						onClick={ () =>
							onChange( items.filter( ( _, i ) => i !== index ) )
						}
					>
						{ __( 'Remove credit', 'trail-imprint-post-colophon' ) }
					</Button>
				</fieldset>
			) ) }
			<Button
				variant="secondary"
				onClick={ () =>
					onChange( [
						...items,
						{ id: createInstanceId(), targetType: 'manual' },
					] )
				}
			>
				{ __( 'Add a contribution', 'trail-imprint-post-colophon' ) }
			</Button>
		</>
	);
}

function DownloadChoices( { session, images, items } ) {
	const [ selected, setSelected ] = useState( [] );
	function download( format ) {
		const rows = session.select( images, items, selected );
		const json = format === 'json';
		const blob = new Blob(
			[ json ? exportToJson( rows ) : exportToCsv( rows ) ],
			{
				type: json
					? 'application/json;charset=utf-8'
					: 'text/csv;charset=utf-8',
			}
		);
		const url = URL.createObjectURL( blob );
		const link = document.createElement( 'a' );
		link.href = url;
		link.download = 'trail-imprint.' + format;
		document.body.appendChild( link );
		link.click();
		link.remove();
		window.setTimeout( () => URL.revokeObjectURL( url ), 1000 );
	}
	return (
		<>
			<p>
				{ __(
					'Select public credits to download, including attribution, sources, terms and review details. Editing a public credit clears the selection.',
					'trail-imprint-post-colophon'
				) }
			</p>
			{ session.choices.map( ( row, index ) => (
				<CheckboxControl
					key={ index }
					label={ [
						index + 1,
						row.label,
						row.scope,
						row.statement,
						row.contributor,
						row.ailText,
					]
						.filter( Boolean )
						.join( ' · ' ) }
					checked={ selected.includes( index ) }
					onChange={ ( checked ) =>
						setSelected(
							checked
								? [ ...selected, index ]
								: selected.filter( ( i ) => i !== index )
						)
					}
				/>
			) ) }
			<Button
				variant="secondary"
				disabled={ ! selected.length }
				onClick={ () => download( 'json' ) }
			>
				{ __( 'Download JSON', 'trail-imprint-post-colophon' ) }
			</Button>
			<Button
				variant="secondary"
				disabled={ ! selected.length }
				onClick={ () => download( 'csv' ) }
			>
				{ __( 'Download CSV', 'trail-imprint-post-colophon' ) }
			</Button>
		</>
	);
}

export function ExportPanel( { images, items, labels } ) {
	const session = beginExportSession( images, items, labels );
	if ( ! session.choices.length ) {
		return null;
	}
	return (
		<PanelBody
			title={ __(
				'Download public credits',
				'trail-imprint-post-colophon'
			) }
			initialOpen={ false }
		>
			<DownloadChoices
				key={ session.snapshot }
				session={ session }
				images={ images }
				items={ items }
			/>
		</PanelBody>
	);
}
