import { RichText, useBlockProps } from '@wordpress/block-editor';
import { __ } from '@wordpress/i18n';
import {
	getHintWords,
	getLevelLabels,
	getLocalizedLicense,
	getRowLabels,
} from './i18n';
import {
	AIL_SCALE_URL,
	formatLevelText,
	getSummaryHint,
	getVisibleRows,
	hasVisibleText,
	normalizeAttributes,
} from './model';

/**
 * Renders the `<dl>` rows and process note shared by both layouts.
 *
 * @param {Object} safe Normalized attributes.
 * @param {Object} rows Visible rows map.
 * @return {Object} Serialized body.
 */
function renderBody( safe, rows ) {
	const labels = getRowLabels();
	const levelLabels = getLevelLabels();
	const textLevel = formatLevelText( safe.textLevel, levelLabels );
	const mediaLevel = formatLevelText( safe.mediaLevel, levelLabels );
	const hasMediaNote = hasVisibleText( safe.mediaNote );
	const license = getLocalizedLicense( safe.license, safe.licenseCustom );
	const hasList = rows.text || rows.media || rows.sources || rows.license;
	const showScaleLink =
		safe.linkScale && ( safe.textLevel !== '' || safe.mediaLevel !== '' );

	return (
		<>
			{ hasList && (
				<dl className="pcb-list">
					{ rows.text && (
						<div className="pcb-row pcb-row--text">
							<dt className="pcb-term">{ labels.text }</dt>
							<dd className="pcb-desc">
								<span className="pcb-level">{ textLevel }</span>
							</dd>
						</div>
					) }
					{ rows.media && (
						<div className="pcb-row pcb-row--media">
							<dt className="pcb-term">{ labels.media }</dt>
							<dd className="pcb-desc">
								{ mediaLevel && (
									<span className="pcb-level">
										{ mediaLevel }
									</span>
								) }
								{ mediaLevel && hasMediaNote && '. ' }
								{ hasMediaNote && (
									<RichText.Content
										tagName="span"
										className="pcb-media-note"
										value={ safe.mediaNote }
									/>
								) }
							</dd>
						</div>
					) }
					{ rows.sources && (
						<div className="pcb-row pcb-row--sources">
							<dt className="pcb-term">{ labels.sources }</dt>
							<RichText.Content
								tagName="dd"
								className="pcb-desc"
								value={ safe.sourcesNote }
							/>
						</div>
					) }
					{ rows.license && license && (
						<div className="pcb-row pcb-row--license">
							<dt className="pcb-term">{ labels.license }</dt>
							<dd className="pcb-desc">
								{ license.url ? (
									<a href={ license.url } rel="license">
										{ license.label }
									</a>
								) : (
									license.label
								) }
							</dd>
						</div>
					) }
				</dl>
			) }
			{ rows.process && (
				<RichText.Content
					tagName="p"
					className="pcb-note"
					value={ safe.processNote }
				/>
			) }
			{ showScaleLink && (
				<p className="pcb-scale">
					<a href={ AIL_SCALE_URL }>
						{ __(
							'About the AI Influence Level scale',
							'post-colophon-block'
						) }
					</a>
				</p>
			) }
		</>
	);
}

/**
 * Static save serializer for Post Colophon Block.
 *
 * @param {Object} props            Block save props.
 * @param {Object} props.attributes Block attributes.
 * @return {Object|null} Saved static HTML, or null when nothing is filled in.
 */
export default function save( { attributes } ) {
	const safe = normalizeAttributes( attributes );
	const rows = getVisibleRows( safe );
	if ( ! rows.any ) {
		return null;
	}

	const blockProps = useBlockProps.save( {
		className: safe.collapsible ? 'pcb pcb--collapsible' : 'pcb',
	} );
	const dataAttrs = {
		'data-ail-text': safe.textLevel !== '' ? safe.textLevel : undefined,
		'data-ail-media': safe.mediaLevel !== '' ? safe.mediaLevel : undefined,
	};
	const hasHeading = hasVisibleText( safe.heading );
	const idBase = safe.instanceId ? `pcb-${ safe.instanceId }` : 'pcb';
	const body = renderBody( safe, rows );

	if ( safe.collapsible ) {
		const summaryId = `${ idBase }-summary`;
		const Wrapper = hasHeading ? 'section' : 'div';
		const hint = getSummaryHint(
			safe.textLevel,
			safe.mediaLevel,
			getHintWords()
		);

		return (
			<Wrapper
				{ ...blockProps }
				aria-labelledby={ hasHeading ? summaryId : undefined }
				{ ...dataAttrs }
			>
				<details
					className="pcb-details"
					open={ safe.startOpen || undefined }
				>
					<summary id={ summaryId } className="pcb-summary">
						{ hasHeading ? (
							<RichText.Content
								tagName="span"
								className="pcb-summary-title"
								value={ safe.heading }
							/>
						) : (
							<span className="pcb-summary-title">
								{ __(
									'How this post was made',
									'post-colophon-block'
								) }
							</span>
						) }
						{ hint && (
							<span className="pcb-summary-hint">
								{ ` · ${ hint }` }
							</span>
						) }
					</summary>
					<div className="pcb-body">{ body }</div>
				</details>
			</Wrapper>
		);
	}

	if ( hasHeading ) {
		const headingId = `${ idBase }-heading`;
		return (
			<section
				{ ...blockProps }
				aria-labelledby={ headingId }
				{ ...dataAttrs }
			>
				<RichText.Content
					tagName={ `h${ safe.headingLevel }` }
					id={ headingId }
					className="pcb-heading"
					value={ safe.heading }
				/>
				{ body }
			</section>
		);
	}

	return (
		<div { ...blockProps } { ...dataAttrs }>
			{ body }
		</div>
	);
}
