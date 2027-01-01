import Contributions, { ExportPanel } from './contributions';
import { ImageFields, ImageList, ImagePanel } from './image-credits';
import Library, { CreditLibrary } from './library';
import {
	InspectorControls,
	RichText,
	store as blockEditorStore,
	useBlockProps,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	TextControl,
	TextareaControl,
	ToggleControl,
} from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { useEffect } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import {
	getLevelLabels,
	getLevelRules,
	getLicenseLabels,
	getLocaleLabels,
} from './i18n';
import {
	publishedImages,
	readCredits,
	storeCredits,
	storeImageCredits,
	VALID_HEADING_LEVELS,
	VALID_LEVELS,
	VALID_LICENSES,
	createInstanceId,
	REVIEW_FIELDS,
	disclosureDetails,
	formatLevelText,
	getLicenseDisplay,
	normalizeDisclosures,
	normalizeHeadingLevel,
	normalizeLabels,
	normalizeInstanceId,
	normalizeLevel,
	normalizeLicense,
} from './model';

const BLOCK_NAME = 'post-colophon-block/colophon';
const NOTE_FORMATS = [ 'core/bold', 'core/italic', 'core/link' ];

/**
 * Collects colophon instance IDs that appear before the target block in document order.
 *
 * @param {Array<Object>} blocks         Editor block tree.
 * @param {string}        targetClientId Current block clientId.
 * @return {Set<string>} Preceding instance IDs.
 */
function findPrecedingInstanceIds( blocks, targetClientId ) {
	const seen = new Set();
	let foundTarget = false;

	function walk( list ) {
		if ( ! Array.isArray( list ) ) {
			return;
		}
		for ( const block of list ) {
			if ( foundTarget ) {
				return;
			}
			if ( block.clientId === targetClientId ) {
				foundTarget = true;
				return;
			}
			if ( block.name === BLOCK_NAME ) {
				const id = normalizeInstanceId( block.attributes?.instanceId );
				if ( id ) {
					seen.add( id );
				}
			}
			walk( block.innerBlocks );
		}
	}

	walk( blocks );
	return seen;
}

/**
 * Collects every colophon instance ID except the current block's.
 *
 * @param {Array<Object>} blocks          Editor block tree.
 * @param {string}        excludeClientId Current block clientId.
 * @param {Set<string>}   [acc]           Accumulator.
 * @return {Set<string>} Other instance IDs.
 */
function collectOtherInstanceIds( blocks, excludeClientId, acc = new Set() ) {
	if ( ! Array.isArray( blocks ) ) {
		return acc;
	}
	for ( const block of blocks ) {
		if ( block.name === BLOCK_NAME && block.clientId !== excludeClientId ) {
			const id = normalizeInstanceId( block.attributes?.instanceId );
			if ( id ) {
				acc.add( id );
			}
		}
		collectOtherInstanceIds( block.innerBlocks, excludeClientId, acc );
	}
	return acc;
}

/**
 * Builds select options for an AIL level control.
 *
 * @param {Object<string, string>} labels Translated level labels.
 * @return {Array<{label: string, value: string}>} Options.
 */
function getLevelOptions( labels ) {
	return VALID_LEVELS.map( ( value ) => ( {
		value,
		label:
			value === ''
				? __( 'Not shown', 'trail-imprint-post-colophon' )
				: formatLevelText( value, labels ),
	} ) );
}

/**
 * Editor component for Trail Imprint – Post Colophon.
 *
 * @param {Object}                 props               Block editor props.
 * @param {Object}                 props.attributes    Block attributes.
 * @param {function(Object): void} props.setAttributes Attribute setter.
 * @param {string}                 props.clientId      Block client ID.
 * @param {boolean}                props.isSelected    Whether the block is selected.
 * @return {Object} Block editor UI.
 */
export default function Edit( {
	attributes,
	setAttributes,
	clientId,
	isSelected,
} ) {
	const {
		instanceId = '',
		hasInitialized = false,
		heading = '',
		headingLevel = 2,
		textLevel = '',
		mediaLevel = '',
		mediaNote = '',
		processNote = '',
		sourcesNote = '',
		license = '',
		licenseCustom = '',
		linkScale = false,
		collapsible = false,
		startOpen = false,
		labels,
	} = attributes;

	const { __unstableMarkLastChangeAsPersistent: finishTyping } =
		useDispatch( blockEditorStore );
	const imageCredits = readCredits( attributes.imageCredits );
	const contributions = readCredits( attributes.contributions );
	const credits = publishedImages( imageCredits );
	const disclosures = normalizeDisclosures( attributes.disclosures );
	const safeTextLevel = normalizeLevel( textLevel );
	const safeMediaLevel = normalizeLevel( mediaLevel );
	const safeLicense = normalizeLicense( license );
	const safeHeadingLevel = normalizeHeadingLevel( headingLevel );
	const levelLabels = getLevelLabels();
	const levelRules = getLevelRules();
	const licenseLabels = getLicenseLabels();
	const levelOptions = getLevelOptions( levelLabels );
	// The canvas previews the stored labels so it matches what save() prints.
	const savedLabels = normalizeLabels( labels );
	const licenseDisplay = getLicenseDisplay(
		safeLicense,
		licenseCustom,
		savedLabels
	);
	const previewTextLevel = formatLevelText(
		safeTextLevel,
		savedLabels,
		true
	);
	const previewMediaLevel = formatLevelText(
		safeMediaLevel,
		savedLabels,
		previewTextLevel === ''
	);
	const needsLabels =
		! labels ||
		typeof labels !== 'object' ||
		Object.keys( labels ).length === 0;

	const blockProps = useBlockProps( {
		className: collapsible
			? 'pcb pcb--collapsible pcb-editor'
			: 'pcb pcb-editor',
	} );

	const { hasPrecedingDuplicate, otherIdsKey } = useSelect(
		( select ) => {
			const normalized = normalizeInstanceId( instanceId );
			const blocks = select( blockEditorStore ).getBlocks();
			const preceding = normalized
				? findPrecedingInstanceIds( blocks, clientId )
				: new Set();
			return {
				hasPrecedingDuplicate: Boolean(
					normalized && preceding.has( normalized )
				),
				otherIdsKey: Array.from(
					collectOtherInstanceIds( blocks, clientId )
				).join( ',' ),
			};
		},
		[ clientId, instanceId ]
	);

	// On insert: give the block a unique, stable instance ID (again after
	// duplication), a translated default heading, and a copy of the current
	// locale's strings in `labels`. save() reads that copy and never calls
	// __(), so a later locale change can't invalidate the saved markup.
	useEffect( () => {
		const normalized = normalizeInstanceId( instanceId );
		const needsNewId = ! normalized || hasPrecedingDuplicate;
		if ( ! needsNewId && hasInitialized ) {
			return;
		}

		const patch = { hasInitialized: true };
		if ( ! hasInitialized ) {
			if ( heading === '' ) {
				patch.heading = __(
					'How this post was made',
					'trail-imprint-post-colophon'
				);
			}
			if ( needsLabels ) {
				patch.labels = getLocaleLabels();
			}
		}
		if ( needsNewId ) {
			const taken = new Set(
				otherIdsKey ? otherIdsKey.split( ',' ) : []
			);
			let nextId = createInstanceId();
			while ( nextId === normalized || taken.has( nextId ) ) {
				nextId = createInstanceId();
			}
			patch.instanceId = nextId;
		}
		setAttributes( patch );
	}, [
		instanceId,
		hasInitialized,
		hasPrecedingDuplicate,
		otherIdsKey,
		heading,
		needsLabels,
		setAttributes,
	] );

	const notShownText = __(
		'Not shown. Choose a level in the AI involvement panel.',
		'trail-imprint-post-colophon'
	);

	return (
		<>
			<InspectorControls>
				<ExportPanel
					images={ imageCredits }
					items={ contributions }
					labels={ savedLabels }
				/>
				<PanelBody
					title={ __(
						'AI involvement',
						'trail-imprint-post-colophon'
					) }
					initialOpen={ true }
				>
					<SelectControl
						label={ __(
							'Text level',
							'trail-imprint-post-colophon'
						) }
						value={ safeTextLevel }
						options={ levelOptions }
						help={
							safeTextLevel !== ''
								? levelRules[ safeTextLevel ]
								: __(
										'Nothing about AI involvement in the text is shown.',
										'trail-imprint-post-colophon'
									)
						}
						onChange={ ( next ) =>
							setAttributes( {
								textLevel: normalizeLevel( next ),
							} )
						}
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					/>
					<SelectControl
						label={ __(
							'Images and media level',
							'trail-imprint-post-colophon'
						) }
						value={ safeMediaLevel }
						options={ levelOptions }
						help={
							safeMediaLevel !== ''
								? levelRules[ safeMediaLevel ]
								: __(
										'No overall media level is shown.',
										'trail-imprint-post-colophon'
									)
						}
						onChange={ ( next ) =>
							setAttributes( {
								mediaLevel: normalizeLevel( next ),
							} )
						}
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					/>
					<ToggleControl
						label={ __(
							'Link to the AIL scale',
							'trail-imprint-post-colophon'
						) }
						help={ __(
							'Adds the link "About the AI Influence Level scale" to Daniel Miessler’s page that defines the levels.',
							'trail-imprint-post-colophon'
						) }
						checked={ Boolean( linkScale ) }
						onChange={ ( next ) =>
							setAttributes( { linkScale: Boolean( next ) } )
						}
						__nextHasNoMarginBottom
					/>
				</PanelBody>
				<ImagePanel
					value={ imageCredits }
					options={ levelOptions }
					onChange={ ( next ) =>
						setAttributes( {
							imageCredits: storeImageCredits( next ),
						} )
					}
				/>

				<PanelBody
					title={ __( 'License', 'trail-imprint-post-colophon' ) }
					initialOpen={ false }
				>
					<SelectControl
						label={ __( 'License', 'trail-imprint-post-colophon' ) }
						value={ safeLicense }
						options={ VALID_LICENSES.map( ( value ) => ( {
							value,
							label:
								value === ''
									? __(
											'Not shown',
											'trail-imprint-post-colophon'
										)
									: licenseLabels[ value ],
						} ) ) }
						help={
							safeLicense === 'custom'
								? __(
										'Type the license text in the block.',
										'trail-imprint-post-colophon'
									)
								: __(
										'Creative Commons licenses link to their deed page.',
										'trail-imprint-post-colophon'
									)
						}
						onChange={ ( next ) =>
							setAttributes( {
								license: normalizeLicense( next ),
							} )
						}
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					/>
				</PanelBody>

				<PanelBody
					title={ __( 'Display', 'trail-imprint-post-colophon' ) }
					initialOpen={ false }
				>
					<SelectControl
						label={ __(
							'Heading level',
							'trail-imprint-post-colophon'
						) }
						value={ String( safeHeadingLevel ) }
						options={ VALID_HEADING_LEVELS.map( ( level ) => ( {
							value: String( level ),
							label: sprintf(
								/* translators: %d: HTML heading level (2, 3, or 4). */
								__(
									'Heading %d',
									'trail-imprint-post-colophon'
								),
								level
							),
						} ) ) }
						onChange={ ( next ) =>
							setAttributes( {
								headingLevel: normalizeHeadingLevel( next ),
							} )
						}
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					/>
					<ToggleControl
						label={ __(
							'Let readers collapse this',
							'trail-imprint-post-colophon'
						) }
						help={ __(
							'Readers get a native disclosure they can open and close. The editor always shows the colophon open so you can edit it.',
							'trail-imprint-post-colophon'
						) }
						checked={ Boolean( collapsible ) }
						onChange={ ( next ) =>
							setAttributes( {
								collapsible: Boolean( next ),
								startOpen: next ? startOpen : false,
							} )
						}
						__nextHasNoMarginBottom
					/>
					{ collapsible && (
						<ToggleControl
							label={ __(
								'Start open',
								'trail-imprint-post-colophon'
							) }
							checked={ Boolean( startOpen ) }
							onChange={ ( next ) =>
								setAttributes( { startOpen: Boolean( next ) } )
							}
							__nextHasNoMarginBottom
						/>
					) }
				</PanelBody>
				<PanelBody
					title={ __(
						'Human review',
						'trail-imprint-post-colophon'
					) }
					initialOpen={ false }
				>
					{ REVIEW_FIELDS.map( ( key ) => {
						const Control =
							key === 'verifiedSteps'
								? TextareaControl
								: TextControl;
						return (
							<Control
								key={ key }
								label={ savedLabels[ key ] }
								{ ...( key === 'reviewDate'
									? { type: 'date' }
									: {} ) }
								value={ attributes[ key ] || '' }
								onChange={ ( value ) =>
									setAttributes( { [ key ]: value } )
								}
							/>
						);
					} ) }
				</PanelBody>
				<CreditLibrary
					items={ contributions }
					onChange={ ( next ) => {
						// Keep a library action separate from typing in the same attribute.
						finishTyping?.();
						setAttributes( {
							contributions: storeCredits( next ),
						} );
					} }
				/>
				<Library
					clientId={ clientId }
					selected={ disclosures }
					onChange={ ( items ) =>
						setAttributes( { disclosures: items } )
					}
				/>
			</InspectorControls>

			<div { ...blockProps }>
				<RichText
					tagName={ `h${ safeHeadingLevel }` }
					className="pcb-heading"
					allowedFormats={ [] }
					disableLineBreaks
					value={ heading }
					placeholder={ __(
						'Optional colophon heading',
						'trail-imprint-post-colophon'
					) }
					aria-label={ __(
						'Colophon heading',
						'trail-imprint-post-colophon'
					) }
					onChange={ ( next ) => setAttributes( { heading: next } ) }
				/>
				{ collapsible && (
					<p className="pcb-editor-notice">
						{ startOpen
							? __(
									'Readers see this open and can collapse it.',
									'trail-imprint-post-colophon'
								)
							: sprintf(
									/* translators: %s: text of the control that opens the colophon, such as "Show details". */
									__(
										'Readers see the heading and a “%s” control that opens the rest.',
										'trail-imprint-post-colophon'
									),
									savedLabels.summary
								) }
					</p>
				) }
				<dl className="pcb-list">
					<div className="pcb-row pcb-row--text">
						<dt className="pcb-term">{ savedLabels.rowText }</dt>
						<dd className="pcb-desc">
							{ previewTextLevel !== '' ? (
								<span className="pcb-level">
									{ previewTextLevel }
								</span>
							) : (
								<span className="pcb-editor-muted">
									{ notShownText }
								</span>
							) }
						</dd>
					</div>
					<div className="pcb-row pcb-row--media">
						<dt className="pcb-term">{ savedLabels.rowMedia }</dt>
						<dd className="pcb-desc">
							{ previewMediaLevel !== '' ? (
								<span className="pcb-level">
									{ previewMediaLevel }
								</span>
							) : (
								! credits.length &&
								! mediaNote &&
								! (
									isSelected && imageCredits?.length > 0
								) && (
									<span className="pcb-editor-muted">
										{ notShownText }
									</span>
								)
							) }
							<RichText
								tagName="span"
								className="pcb-media-note pcb-editor-field"
								allowedFormats={ NOTE_FORMATS }
								value={ mediaNote }
								placeholder={ __(
									'How were images or media made? Example: Header image made in Midjourney from my sketch.',
									'trail-imprint-post-colophon'
								) }
								aria-label={ __(
									'Images and media note',
									'trail-imprint-post-colophon'
								) }
								onChange={ ( next ) =>
									setAttributes( { mediaNote: next } )
								}
							/>
							{ isSelected ? (
								<ImageFields
									value={ imageCredits }
									labels={ savedLabels }
									onChange={ ( next ) =>
										setAttributes( {
											imageCredits:
												storeImageCredits( next ),
										} )
									}
								/>
							) : (
								<ImageList
									entries={ credits }
									labels={ savedLabels }
								/>
							) }
						</dd>
					</div>
					<div className="pcb-row pcb-row--sources">
						<dt className="pcb-term">{ savedLabels.rowSources }</dt>
						<dd className="pcb-desc">
							<RichText
								tagName="span"
								className="pcb-sources-note pcb-editor-field"
								allowedFormats={ [
									...NOTE_FORMATS,
									'core/code',
								] }
								value={ sourcesNote }
								placeholder={ __(
									'Tools, data, and sources you used. Links are allowed.',
									'trail-imprint-post-colophon'
								) }
								aria-label={ __(
									'Tools and sources',
									'trail-imprint-post-colophon'
								) }
								onChange={ ( next ) =>
									setAttributes( { sourcesNote: next } )
								}
							/>
						</dd>
					</div>
					<div className="pcb-row pcb-row--license">
						<dt className="pcb-term">{ savedLabels.rowLicense }</dt>
						<dd className="pcb-desc">
							{ safeLicense === 'custom' && (
								<RichText
									tagName="span"
									className="pcb-license-custom pcb-editor-field"
									allowedFormats={ [] }
									disableLineBreaks
									value={ licenseCustom }
									placeholder={ __(
										'Your license text. Example: Quote freely with a link back.',
										'trail-imprint-post-colophon'
									) }
									aria-label={ __(
										'Custom license text',
										'trail-imprint-post-colophon'
									) }
									onChange={ ( next ) =>
										setAttributes( { licenseCustom: next } )
									}
								/>
							) }
							{ safeLicense !== 'custom' &&
								licenseDisplay &&
								licenseDisplay.label }
							{ safeLicense !== 'custom' && ! licenseDisplay && (
								<span className="pcb-editor-muted">
									{ __(
										'Not shown. Choose a license in the License panel.',
										'trail-imprint-post-colophon'
									) }
								</span>
							) }
						</dd>
					</div>
					{ disclosures.map( ( item ) => (
						<div
							key={ item.id }
							className="pcb-row pcb-row--disclosure"
						>
							<dt className="pcb-term">{ item.title }</dt>
							<dd className="pcb-desc">
								{ disclosureDetails( item, savedLabels ) && (
									<span className="pcb-relationship">
										{ disclosureDetails(
											item,
											savedLabels
										) }
										<br />
									</span>
								) }
								{ item.text }
							</dd>
						</div>
					) ) }
				</dl>
				<Contributions
					value={ contributions }
					levels={ levelOptions }
					licenses={ licenseLabels }
					onChange={ ( next ) =>
						setAttributes( { contributions: storeCredits( next ) } )
					}
				/>
				<RichText
					tagName="p"
					className="pcb-note pcb-editor-field"
					allowedFormats={ NOTE_FORMATS }
					value={ processNote }
					placeholder={ __(
						'How did a person review this post? Example: I wrote the draft and checked every AI suggestion before publishing.',
						'trail-imprint-post-colophon'
					) }
					aria-label={ __(
						'Process note',
						'trail-imprint-post-colophon'
					) }
					onChange={ ( next ) =>
						setAttributes( { processNote: next } )
					}
				/>
				{ linkScale &&
					( safeTextLevel !== '' ||
						safeMediaLevel !== '' ||
						credits.some( ( item ) => item.level ) ) && (
						<p className="pcb-scale">
							<span className="pcb-editor-link-preview">
								{ savedLabels.scaleLink }
							</span>
						</p>
					) }
			</div>
		</>
	);
}
