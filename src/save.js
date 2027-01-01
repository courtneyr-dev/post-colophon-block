import {
	publishedContributions,
	formatContributionScope,
} from './contributions-model';
import { ImageList } from './image-credits';
import { RichText, useBlockProps } from '@wordpress/block-editor';
import { Fragment } from '@wordpress/element';
import {
	AIL_SCALE_URL,
	REVIEW_FIELDS,
	disclosureDetails,
	formatLevelText,
	getLicenseDisplay,
	getSummaryHintParts,
	getVisibleRows,
	hasVisibleText,
	normalizeAttributes,
	readCredits,
} from './model';

// save() reads only attributes. Every string it prints comes from the
// `labels` attribute the editor fills at insert, or from the English
// fallbacks in model.js. It never calls a translation function, so loading other locale
// data later can't change the markup and break block validation.

/**
 * Renders the `<dl>` rows and process note shared by both layouts.
 *
 * @param {Object} safe Normalized attributes.
 * @param {Object} rows Visible rows map.
 * @return {Object} Serialized body.
 */
function renderBody( safe, rows ) {
	const { labels } = safe;
	// Spell out "AI Influence Level (AIL)" on the first level row only.
	const textLevel = formatLevelText( safe.textLevel, labels, true );
	const mediaLevel = formatLevelText(
		safe.mediaLevel,
		labels,
		textLevel === ''
	);
	const hasMediaNote = hasVisibleText( safe.mediaNote );
	const license = getLicenseDisplay(
		safe.license,
		safe.licenseCustom,
		labels
	);
	const hasList =
		rows.text ||
		rows.media ||
		rows.sources ||
		rows.license ||
		rows.review ||
		rows.disclosures ||
		safe.contributions.length > 0;
	const showScaleLink =
		safe.linkScale &&
		( safe.textLevel !== '' ||
			safe.mediaLevel !== '' ||
			safe.imageCredits.some( ( item ) => item.level ) ||
			safe.contributions.some( ( item ) => item.level ) );

	return (
		<>
			{ hasList && (
				<dl className="pcb-list">
					{ rows.text && (
						<div className="pcb-row pcb-row--text">
							<dt className="pcb-term">{ labels.rowText }</dt>
							<dd className="pcb-desc">
								<span className="pcb-level">{ textLevel }</span>
							</dd>
						</div>
					) }
					{ rows.media && (
						<div className="pcb-row pcb-row--media">
							<dt className="pcb-term">{ labels.rowMedia }</dt>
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
								<ImageList
									entries={ safe.imageCredits }
									labels={ labels }
								/>
							</dd>
						</div>
					) }
					{ rows.sources && (
						<div className="pcb-row pcb-row--sources">
							<dt className="pcb-term">{ labels.rowSources }</dt>
							<RichText.Content
								tagName="dd"
								className="pcb-desc"
								value={ safe.sourcesNote }
							/>
						</div>
					) }
					{ rows.license && license && (
						<div className="pcb-row pcb-row--license">
							<dt className="pcb-term">{ labels.rowLicense }</dt>
							<dd className="pcb-desc">
								{ license.key === 'custom' && (
									<RichText.Content
										tagName="span"
										className="pcb-license-custom"
										value={ license.label }
									/>
								) }
								{ license.key !== 'custom' && license.url && (
									<a href={ license.url } rel="license">
										{ license.label }
									</a>
								) }
								{ license.key !== 'custom' &&
									! license.url &&
									license.label }
							</dd>
						</div>
					) }
					{ REVIEW_FIELDS.filter( ( key ) => safe[ key ] ).map(
						( key ) => (
							<div
								key={ key }
								className="pcb-row pcb-row--review"
							>
								<dt className="pcb-term">{ labels[ key ] }</dt>
								<dd className="pcb-desc">{ safe[ key ] }</dd>
							</div>
						)
					) }
					{ safe.disclosures.map( ( item ) => (
						<div
							key={ item.id }
							className="pcb-row pcb-row--disclosure"
						>
							<dt className="pcb-term">{ item.title }</dt>
							<dd className="pcb-desc">
								{ disclosureDetails( item, labels ) && (
									<span className="pcb-relationship">
										{ disclosureDetails( item, labels ) }
										<br />
									</span>
								) }
								{ item.text }
							</dd>
						</div>
					) ) }
					{ safe.contributions.map( ( item ) => {
						const licenseInfo = getLicenseDisplay(
							item.license,
							item.licenseCustom,
							labels
						);
						const { review } = item;
						const details = [
							formatContributionScope( item ),
							item.statement,
							item.contributor,
							item.role,
							formatLevelText( item.level, labels, true ),
							item.withheld,
							review.reviewer &&
								labels.reviewer + ' ' + review.reviewer,
							review.date &&
								labels.reviewDate + ' ' + review.date,
							review.environment,
							review.method,
							review.limits,
						].filter( Boolean );
						return (
							<div
								className="pcb-row pcb-row--contribution"
								key={ item.id }
							>
								<dt className="pcb-term">{ item.label }</dt>
								<dd className="pcb-desc">
									{ details.join( ' · ' ) }
									{ item.sourceUrl && (
										<>
											{ ' ' }
											{
												<a href={ item.sourceUrl }>
													{ item.sourceLabel ||
														item.sourceUrl }
												</a>
											}
										</>
									) }
									{ licenseInfo && (
										<>
											{ ' ' }
											{ licenseInfo.url ? (
												<a href={ licenseInfo.url }>
													{ licenseInfo.label }
												</a>
											) : (
												licenseInfo.label
											) }
										</>
									) }
								</dd>
							</div>
						);
					} ) }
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
					<a href={ AIL_SCALE_URL }>{ labels.scaleLink }</a>
				</p>
			) }
		</>
	);
}

/**
 * Renders the collapsed summary hint. Each separator is a real space plus an
 * `aria-hidden` dot, so the accessible name reads "Show details Text AIL 2
 * Media AIL 4" with word breaks and no "dot".
 *
 * @param {Array<string>} parts Hint parts.
 * @return {Object|null} Hint element.
 */
function renderHint( parts ) {
	if ( parts.length === 0 ) {
		return null;
	}

	return (
		<span className="pcb-summary-hint">
			{ parts.map( ( part, index ) => (
				<Fragment key={ index }>
					{ ' ' }
					<span aria-hidden="true">· </span>
					{ part }
				</Fragment>
			) ) }
		</span>
	);
}

/**
 * Static save serializer for Trail Imprint – Post Colophon.
 *
 * @param {Object} props            Block save props.
 * @param {Object} props.attributes Block attributes.
 * @return {Object|null} Saved static HTML, or null when nothing is filled in.
 */
export default function save( { attributes } ) {
	const safe = normalizeAttributes( {
		...attributes,
		imageCredits: readCredits( attributes.imageCredits ),
	} );
	const rows = getVisibleRows( safe );
	safe.contributions = publishedContributions(
		readCredits( attributes.contributions )
	);
	if ( ! rows.any && ! safe.contributions.length ) {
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
	const headingId = `${ idBase }-heading`;
	const Wrapper = hasHeading ? 'section' : 'div';
	const body = renderBody( safe, rows );

	return (
		<Wrapper
			{ ...blockProps }
			aria-labelledby={ hasHeading ? headingId : undefined }
			{ ...dataAttrs }
		>
			{ hasHeading && (
				<RichText.Content
					tagName={ `h${ safe.headingLevel }` }
					id={ headingId }
					className="pcb-heading"
					value={ safe.heading }
				/>
			) }
			{ safe.collapsible ? (
				<details
					className="pcb-details"
					open={ safe.startOpen || undefined }
				>
					<summary className="pcb-summary">
						{ safe.labels.summary }
						{ renderHint(
							getSummaryHintParts(
								safe.textLevel,
								safe.mediaLevel,
								safe.labels
							)
						) }
					</summary>
					<div className="pcb-body">{ body }</div>
				</details>
			) : (
				body
			) }
		</Wrapper>
	);
}
