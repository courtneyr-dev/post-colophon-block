const { test, expect } = require( '@playwright/test' );
const AxeBuilder = require( '@axe-core/playwright' ).default;

const AXE_TAGS = [ 'wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa' ];
const BLOCK = '.wp-block-post-colophon-block-colophon';
const PLUGIN_ROW =
	'tr[data-plugin="trail-imprint-post-colophon/trail-imprint-post-colophon.php"]';

async function loginAs( page, username = 'admin', password = 'password' ) {
	await page.goto( '/wp-login.php' );
	const userInput = page.locator( '#user_login' );
	const passInput = page.locator( '#user_pass' );
	await userInput.waitFor( { state: 'visible' } );
	await page.waitForTimeout( 300 );
	await userInput.fill( username );
	await passInput.fill( password );
	await expect( userInput ).toHaveValue( username );
	await expect( passInput ).toHaveValue( password );
	await page.locator( '#wp-submit' ).click();
	await page.waitForURL( /\/wp-admin\// );
}

async function waitForEditorReady( page ) {
	const editorCanvas = page.locator( 'iframe[name="editor-canvas"]' );
	await editorCanvas.waitFor( { state: 'visible', timeout: 20000 } );

	const welcomeDialog = page.getByRole( 'dialog', {
		name: 'Welcome to the editor',
	} );
	await welcomeDialog
		.waitFor( { state: 'visible', timeout: 4000 } )
		.catch( () => {} );
	if ( await welcomeDialog.isVisible().catch( () => false ) ) {
		await welcomeDialog.getByRole( 'button', { name: 'Close' } ).click();
		await welcomeDialog.waitFor( { state: 'hidden', timeout: 5000 } );
	}

	return page.frameLocator( 'iframe[name="editor-canvas"]' );
}

async function openNewPost( page, title ) {
	await page.goto( '/wp-admin/post-new.php' );
	const frame = await waitForEditorReady( page );
	const titleBox = frame.getByRole( 'textbox', { name: 'Add title' } );
	await titleBox.click();
	await titleBox.fill( title );
	return frame;
}

async function insertColophonBlock( page, useKeyboard = false ) {
	const blocks = page
		.frameLocator( 'iframe[name="editor-canvas"]' )
		.locator( BLOCK );
	const before = await blocks.count();
	const inserterButton = page.locator(
		'button.editor-document-tools__inserter-toggle'
	);
	await inserterButton.click();

	const menu = page.locator( '.block-editor-inserter__menu' );
	const search = menu.getByRole( 'searchbox' );
	// As the inserter opens, WordPress moves focus to its selected tab. Wait for
	// that, or it can land inside fill() and send the text to the tab instead.
	await expect(
		menu.locator( '[role="tab"][aria-selected="true"]' )
	).toBeFocused();
	await search.fill( 'colophon' );
	await expect( search ).toHaveValue( 'colophon' );
	// Gutenberg replaces the unfiltered list after the search debounce.
	await expect(
		menu.locator( '.block-editor-inserter__block-list' )
	).toBeHidden();
	const option = menu.getByRole( 'option', { name: 'Post Colophon' } );
	if ( useKeyboard ) {
		await option.focus();
		await option.press( 'Enter' );
	} else {
		await option.click();
	}
	await expect( blocks ).toHaveCount( before + 1, { timeout: 15000 } );

	if ( ( await inserterButton.getAttribute( 'aria-pressed' ) ) === 'true' ) {
		await inserterButton.click();
	}
}

async function openBlockSidebar( page ) {
	const blockTab = page.getByRole( 'tab', { name: 'Block' } );
	if ( await blockTab.isVisible().catch( () => false ) ) {
		await blockTab.click();
	}
}

async function openPanel( page, title ) {
	const toggle = page.getByRole( 'button', { name: title, exact: true } );
	if ( ( await toggle.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
		await toggle.click();
	}
}

async function typeInto( frame, page, name, text ) {
	const field = frame.getByRole( 'textbox', { name, exact: true } );
	await field.click();
	await page.keyboard.type( text );
}

// Links the selected text, then waits until the link is in the block's data.
async function linkSelection( page, attribute, url, expected ) {
	await page.keyboard.press(
		process.platform === 'darwin' ? 'Meta+k' : 'Control+k'
	);
	const urlInput = page.getByPlaceholder( 'Search or type URL' );
	await urlInput.waitFor( { state: 'visible', timeout: 5000 } );
	// Press real keys. In Firefox, WordPress clears this field when text
	// arrives in one piece, which is how fill() sends it.
	await urlInput.pressSequentially( url );
	await urlInput.press( 'Enter' );
	await expect
		.poll( () =>
			page.evaluate(
				( name ) =>
					String(
						window.wp.data
							.select( 'core/block-editor' )
							.getBlocks()
							.find(
								( b ) =>
									b.name === 'post-colophon-block/colophon'
							).attributes[ name ]
					),
				attribute
			)
		)
		.toBe( expected );
}

// Waits for the save itself, not for a message about it: the editor has
// nothing left to save and the server returns the content the editor holds.
async function waitForSavedPost( page ) {
	await expect
		.poll(
			() =>
				page.evaluate( async () => {
					const { select, resolveSelect } = window.wp.data;
					const editor = select( 'core/editor' );
					// For Authors, WordPress rewrites entities and attribute
					// order on save, so compare parsed elements.
					const parsed = ( html ) =>
						[
							...new window.DOMParser()
								.parseFromString( html, 'text/html' )
								.body.querySelectorAll( '*' ),
						].map( ( el ) => [
							el.tagName,
							el.textContent,
							...[ ...el.attributes ]
								.map( ( { name, value } ) => name + value )
								.sort(),
						] );
					const state = {
						saving: editor.isSavingPost(),
						dirty: editor.isEditedPostDirty(),
						status: editor.getCurrentPostAttribute( 'status' ),
						contentSaved: false,
					};
					if ( ! state.saving && ! state.dirty ) {
						const type = await resolveSelect( 'core' ).getPostType(
							editor.getCurrentPostType()
						);
						const post = await window.wp.apiFetch( {
							path: `/wp/v2/${
								type.rest_base
							}/${ editor.getCurrentPostId() }?context=edit&_fields=content`,
							cache: 'no-store',
						} );
						state.contentSaved =
							JSON.stringify( parsed( post.content.raw ) ) ===
							JSON.stringify(
								parsed( editor.getEditedPostContent() )
							);
					}
					return state;
				} ),
			{ timeout: 15000 }
		)
		.toEqual( {
			saving: false,
			dirty: false,
			status: 'publish',
			contentSaved: true,
		} );
}

// Waits until the account holds the editor's library and the plugin says so.
async function waitForSavedLibrary( page, timeout = 10000 ) {
	await expect
		.poll(
			() =>
				page.evaluate( async () => {
					const scope = 'trail-imprint-post-colophon';
					const user = await window.wp.apiFetch( {
						path: '/wp/v2/users/me?context=edit&_fields=meta',
						cache: 'no-store',
					} );
					const texts = ( library = [] ) =>
						JSON.stringify(
							library.map( ( { id, title, text } ) => [
								id,
								title,
								text,
							] )
						);
					return {
						stored:
							texts(
								user?.meta?.persisted_preferences?.[ scope ]
									?.library
							) ===
							texts(
								window.wp.data
									.select( 'core/preferences' )
									.get( scope, 'library' )
							),
						message: [
							...document.querySelectorAll( 'p[role="status"]' ),
						]
							.map( ( el ) => el.textContent )
							.join( '' ),
					};
				} ),
			{ timeout }
		)
		.toEqual( { stored: true, message: 'Saved to your account.' } );
}

async function publishCurrentPost( page ) {
	await page.getByRole( 'button', { name: 'Publish', exact: true } ).click();
	await page
		.locator( '.editor-post-publish-panel' )
		.getByRole( 'button', { name: 'Publish', exact: true } )
		.click();
	await waitForSavedPost( page );
	return page.evaluate( () =>
		window.wp.data.select( 'core/editor' ).getCurrentPostAttribute( 'link' )
	);
}

async function assertNoBlockRecoveryWarning( frame ) {
	await expect(
		frame.getByRole( 'button', { name: 'Attempt recovery' } )
	).toHaveCount( 0 );
	await expect(
		frame.getByText( 'unexpected or invalid content' )
	).toHaveCount( 0 );
}

async function setPluginActive( page, active ) {
	await page.goto( '/wp-admin/plugins.php' );
	const link = page.locator(
		`${ PLUGIN_ROW } span.${ active ? 'activate' : 'deactivate' } a`
	);
	if ( ( await link.count() ) > 0 ) {
		await link.click();
		await expect(
			page.locator(
				`${ PLUGIN_ROW } span.${ active ? 'deactivate' : 'activate' } a`
			)
		).toBeVisible();
	}
}

test.describe( 'Editor round trip, collapsible output, defaults, and deactivation', () => {
	test.skip(
		( { browserName } ) =>
			browserName !== 'chromium' &&
			process.env.ISOLATED_PLAYGROUND_BROWSER !== browserName,
		'Admin post authoring and plugin deactivation mutate shared DB state; run each browser with its own Playground.'
	);

	if ( process.env.ISOLATED_PLAYGROUND_BROWSER ) {
		test( 'copied image credits require relinking on a second site with a colliding ID', async ( { page, browser }, testInfo ) => {
			test.setTimeout( 120000 );
			const destination = await browser.newPage( {
				baseURL: 'http://127.0.0.1:' + testInfo.config.metadata.copyPort,
			} );
			const prepare = async ( editor, color ) => {
				await loginAs( editor );
				const frame = await openNewPost( editor, color + ' cover' );
				const id = await editor.evaluate( async ( fill ) => {
					const { apiFetch, blocks, data } = window.wp;
					const canvas = document.createElement( 'canvas' );
					canvas.width = canvas.height = 32;
					const ctx = canvas.getContext( '2d' );
					ctx.fillStyle = fill;
					ctx.fillRect( 0, 0, 32, 32 );
					const form = new FormData();
					form.append( 'file', await new Promise( ( resolve ) => canvas.toBlob( resolve ) ), fill + '.png' );
					const media = await apiFetch( { path: '/wp/v2/media', method: 'POST', body: form } );
					data.dispatch( 'core/block-editor' ).insertBlock( blocks.createBlock( 'core/image', {
						id: media.id, url: media.source_url, alt: fill,
					} ) );
					return media.id;
				}, color );
				await expect( frame.locator( '[data-type="core/image"] img' ).first() ).toBeVisible();
				return { frame, id };
			};
			const confirm = { name: 'I checked all uses of this image' };
			try {
				const source = await prepare( page, 'navy' );
				const target = await prepare( destination, 'orange' );
				expect( target.id ).toBe( source.id );
				expect( new URL( destination.url() ).origin ).not.toBe( new URL( page.url() ).origin );
				await insertColophonBlock( page );
				await openBlockSidebar( page );
				await openPanel( page, 'Image disclosures' );
				await page.getByLabel( 'Choose a post image' ).selectOption( String( source.id ) );
				await source.frame.getByLabel( 'Public image name' ).fill( 'Original cover' );
				await page.getByLabel( 'Image AI level' ).selectOption( '0' );
				await page.getByRole( 'button', confirm ).click();
				await expect( page.getByText( 'Image details match your last check.' ) ).toBeVisible();
				await publishCurrentPost( page );
				const readCredit = ( editor ) => editor.evaluate( async () => {
					const { apiFetch, data, blocks } = window.wp;
					const id = data.select( 'core/editor' ).getCurrentPostId();
					const post = await apiFetch( { path: '/wp/v2/posts/' + id + '?context=edit' } );
					const block = blocks.parse( post.content.raw ).find( ( b ) => b.name === 'post-colophon-block/colophon' );
					return { raw: post.content.raw, credit: block.attributes.imageCredits[ 0 ] };
				} );
				const { raw, credit } = await readCredit( page );
				expect( credit.id ).toBe( source.id );
				expect( credit.site ).toMatch( /^[a-f0-9]{64}$/ );
				expect( credit.imageDigest ).toMatch( /^[a-f0-9]{64}$/ );
				await destination.evaluate( ( content ) => {
					const { data, blocks } = window.wp;
					const credit = blocks.parse( content ).find( ( block ) => block.name === 'post-colophon-block/colophon' );
					data.dispatch( 'core/block-editor' ).insertBlock( credit );
				}, raw );
				const name = target.frame.getByLabel( 'Public image name' );
				await expect( name ).toHaveValue( 'Original cover' );
				const draftId = await destination.evaluate( async () => {
					const { dispatch, select } = window.wp.data;
					await dispatch( 'core/editor' ).savePost();
					return select( 'core/editor' ).getCurrentPostId();
				} );
				await destination.goto( '/wp-admin/post.php?post=' + draftId + '&action=edit' );
				await waitForEditorReady( destination );
				const preview = target.frame.locator( BLOCK + ' .pcb-image-credits li' );
				await expect( preview ).toContainText( 'Original cover' );
				await assertNoBlockRecoveryWarning( target.frame );
				await preview.click();
				await expect( name ).toHaveValue( 'Original cover' );
				await openBlockSidebar( destination );
				await openPanel( destination, 'Image disclosures' );
				await expect( destination.getByText( /belongs to another site/ ) ).toBeVisible();
				await expect( destination.getByRole( 'button', confirm ) ).toHaveCount( 0 );
				await expect( destination.getByLabel( 'Image AI level' ) ).toHaveValue( '0' );
				await destination.getByLabel( 'Relink to a post image' ).selectOption( String( target.id ) );
				await expect( destination.getByText( 'Check the image before recording a comparison.' ) ).toBeVisible();
				await destination.getByRole( 'button', confirm ).click();
				await expect( destination.getByText( 'Image details match your last check.' ) ).toBeVisible();
				const url = await publishCurrentPost( destination );
				const local = await readCredit( destination );
				expect( local.credit.site ).toMatch( /^[a-f0-9]{64}$/ );
				expect( local.credit.site ).not.toBe( credit.site );
				expect( local.credit.imageDigest ).toMatch( /^[a-f0-9]{64}$/ );
				expect( local.credit.imageDigest ).not.toBe( credit.imageDigest );
				await destination.goto( url );
				const row = destination.locator( BLOCK + ' .pcb-image-credits li' );
				await expect( row ).toContainText( 'Original cover' );
				await expect( row ).toHaveAttribute( 'data-ail-image', '0' );
			} finally {
				await destination.close();
			}
		} );
	}

	test( 'saves text and media levels, notes, and license, then survives deactivation', async ( {
		page,
	} ) => {
		test.setTimeout( 150 * 1000 );
		await page.setViewportSize( { width: 1440, height: 900 } );
		await loginAs( page );

		let publishedUrl = '';
		try {
			const frame = await openNewPost( page, 'Colophon round trip' );
			await insertColophonBlock( page );
			const block = frame.locator( BLOCK );
			await expect( block ).toBeVisible();
			await expect( block.locator( 'h2.pcb-heading' ) ).toHaveText(
				'How this post was made'
			);

			await openBlockSidebar( page );
			await page.getByLabel( 'Text level' ).selectOption( '2' );
			await expect(
				page.getByText( 'An AI added to text a human wrote.' )
			).toBeVisible();
			await page
				.getByLabel( 'Images and media level' )
				.selectOption( '4' );
			await expect(
				page.getByText(
					'An AI wrote it from a basic idea a human brought.'
				)
			).toBeVisible();

			await typeInto(
				frame,
				page,
				'Images and media note',
				'Header image made in Midjourney from my sketch'
			);

			await typeInto(
				frame,
				page,
				'Tools and sources',
				'Drafted in iA Writer. Style guide'
			);
			for ( let i = 0; i < 'Style guide'.length; i++ ) {
				await page.keyboard.press( 'Shift+ArrowLeft' );
			}
			await linkSelection(
				page,
				'sourcesNote',
				'https://example.org/style',
				'Drafted in iA Writer. <a href="https://example.org/style">Style guide</a>'
			);

			await typeInto(
				frame,
				page,
				'Process note',
				'I wrote the draft and checked every AI suggestion.'
			);

			await openBlockSidebar( page );
			await openPanel( page, 'License' );
			await page
				.getByRole( 'combobox', { name: 'License', exact: true } )
				.selectOption( 'cc-by-4.0' );
			await expect( block.locator( '.pcb-row--license dd' ) ).toHaveText(
				'CC BY 4.0'
			);

			publishedUrl = await publishCurrentPost( page );

			await page.reload();
			await waitForEditorReady( page );
			await frame
				.locator( BLOCK )
				.waitFor( { state: 'visible', timeout: 20000 } );
			await assertNoBlockRecoveryWarning( frame );

			// Seeded demo markup must also validate in the editor.
			await page.goto( '/wp-admin/edit.php' );
			await page
				.getByRole( 'link', {
					name: 'Post Colophon Demo',
					exact: true,
				} )
				.click();
			await waitForEditorReady( page );
			await frame
				.locator( BLOCK )
				.waitFor( { state: 'visible', timeout: 20000 } );
			await assertNoBlockRecoveryWarning( frame );

			await page.goto( publishedUrl );
			const section = page.locator( `section${ BLOCK }` );
			await expect( section ).toBeVisible();
			await expect( section ).toHaveClass( /\bpcb\b/ );
			await expect( section ).toHaveAttribute( 'data-ail-text', '2' );
			await expect( section ).toHaveAttribute( 'data-ail-media', '4' );
			const labelledBy = await section.getAttribute( 'aria-labelledby' );
			expect( labelledBy ).toMatch( /^pcb-[a-z0-9]+-heading$/ );
			await expect( section.locator( `h2#${ labelledBy }` ) ).toHaveText(
				'How this post was made'
			);

			await expect( section.locator( 'dl.pcb-list dt' ) ).toHaveText( [
				'Text',
				'Images and media',
				'Tools and sources',
				'License',
			] );
			await expect( section.locator( 'dl.pcb-list dd' ) ).toHaveText( [
				'AI Influence Level (AIL) 2: Human created, major AI augmentation',
				'AIL 4: AI created, human basic idea. Header image made in Midjourney from my sketch',
				'Drafted in iA Writer. Style guide',
				'CC BY 4.0',
			] );
			await expect(
				section.locator( '.pcb-row--sources a' )
			).toHaveAttribute( 'href', 'https://example.org/style' );
			const licenseLink = section.locator( '.pcb-row--license a' );
			await expect( licenseLink ).toHaveAttribute( 'rel', 'license' );
			await expect( licenseLink ).toHaveAttribute(
				'href',
				'https://creativecommons.org/licenses/by/4.0/'
			);
			await expect( section.locator( 'p.pcb-note' ) ).toHaveText(
				'I wrote the draft and checked every AI suggestion.'
			);
			// The credit link is opt-in (WordPress.org guideline 10).
			await expect( section.locator( '.pcb-scale' ) ).toHaveCount( 0 );
			await expect(
				page.locator( 'a[href*="danielmiessler.com"]' )
			).toHaveCount( 0 );

			await setPluginActive( page, false );
			await page.goto( publishedUrl );
			const after = page.locator( `section${ BLOCK }` );
			await expect( after ).toBeVisible();
			await expect( after.locator( 'h2' ) ).toHaveText(
				'How this post was made'
			);
			await expect( after.locator( 'dd' ).nth( 0 ) ).toHaveText(
				'AI Influence Level (AIL) 2: Human created, major AI augmentation'
			);
			await expect( after.locator( 'dd' ).nth( 1 ) ).toHaveText(
				'AIL 4: AI created, human basic idea. Header image made in Midjourney from my sketch'
			);
			await expect( after.locator( 'p.pcb-note' ) ).toHaveText(
				'I wrote the draft and checked every AI suggestion.'
			);
			await expect( after.locator( 'a[rel="license"]' ) ).toHaveText(
				'CC BY 4.0'
			);
			await expect(
				page.locator( 'link[id^="post-colophon-block"]' )
			).toHaveCount( 0 );
		} finally {
			if ( ! page.isClosed() ) {
				await setPluginActive( page, true );
			}
		}
	} );

	test( 'shared photo and separate illustration survive reload and deactivation', async ( {
		page,
	} ) => {
		test.setTimeout( 120 * 1000 );
		await loginAs( page );
		const frame = await openNewPost( page, 'Mixed tutorial credits' );
		const ids = await page.evaluate( async () => {
			const { apiFetch, blocks, data } = window.wp;
			const media = [];
			for ( const name of [ 'photo', 'illustration' ] ) {
				const canvas = document.createElement( 'canvas' );
				canvas.width = canvas.height = 32;
				const ctx = canvas.getContext( '2d' );
				ctx.fillStyle = name === 'photo' ? 'navy' : 'orange';
				ctx.fillRect( 0, 0, 32, 32 );
				const form = new FormData();
				form.append(
					'file',
					await new Promise( ( resolve ) => canvas.toBlob( resolve ) ),
					name + '.png'
				);
				media.push(
					await apiFetch( {
						path: '/wp/v2/media',
						method: 'POST',
						body: form,
					} )
				);
			}
			const [ photo, art ] = media;
			await data
				.dispatch( 'core/editor' )
				.editPost( { featured_media: photo.id } );
			const children = media.map( ( item ) =>
				blocks.createBlock( 'core/image', {
					id: item.id,
					url: item.source_url,
					alt: item.id === photo.id ? 'Trail photo' : 'Sketch',
				} )
			);
			await data
				.dispatch( 'core/block-editor' )
				.insertBlocks( [
					blocks.createBlock(
						'core/gallery',
						{ linkTo: 'none', sizeSlug: 'full' },
						children
					),
					blocks.createBlock( 'core/cover', {
						backgroundType: 'video',
						id: 999999,
						url: '/fixture-video.mp4',
					} ),
				] );
			return [ photo.id, art.id ];
		} );
		// Wait for core/gallery's async attachment hydration to settle so its
		// non-persistent sizeSlug update does not race with post saving.
		await expect
			.poll( () =>
				page.evaluate( () => {
					const gallery = window.wp.data
						.select( 'core/block-editor' )
						.getBlocks()
						.find( ( b ) => b.name === 'core/gallery' );
					return Boolean(
						gallery?.innerBlocks?.length === 2 &&
							gallery.innerBlocks.every(
								( img ) => img.attributes?.sizeSlug === 'full'
							)
					);
				} )
			)
			.toBe( true );
		await insertColophonBlock( page );
		await openBlockSidebar( page );
		await openPanel( page, 'Image disclosures' );
		await page.getByRole( 'button', { name: 'Add image manually' } ).click();
		await frame.getByLabel( 'Public image name' ).fill( 'Trail photo' );
		await page
			.getByRole( 'button', { name: 'Add remaining post images' } )
			.click();
		await expect( page.locator( 'fieldset:focus' ) ).toHaveCount( 1 );
		await page.getByLabel( 'Relink to a post image' ).selectOption( String( ids[ 0 ] ) );
		await expect( frame.getByLabel( 'Public image name' ) ).toHaveCount( 2 );
		const group = ( id, scope = frame ) =>
			scope.getByRole( 'group', { name: 'Media #' + id, exact: true } );
		await expect( group( ids[ 0 ] ).getByLabel( 'Public image name' ) ).toHaveValue( 'Trail photo' );
		await expect( group( ids[ 0 ], page ) ).toBeFocused();
		await group( ids[ 0 ], page )
			.getByLabel( 'Image AI level' )
			.selectOption( '0' );
		await group( ids[ 1 ] )
			.getByLabel( 'Public image name' )
			.fill( 'Illustration' );
		await group( ids[ 1 ] )
			.getByLabel( 'How you made this image, tools and credits' )
			.fill( 'From my sketch' );
		const photoCredit = group( ids[ 0 ], page );
		await photoCredit.getByRole( 'button', { name: 'I checked all uses of this image' } ).click();
		await expect( photoCredit ).toContainText( 'Image details match your last check.' );
		const changeAlt = alt => page.evaluate( ( { id, next } ) => {
			const editor = window.wp.data.select( 'core/block-editor' );
			const photo = editor.getBlocks().find( b => b.name === 'core/gallery' )
				.innerBlocks.find( b => b.attributes.id === id );
			const previous = photo.attributes.alt;
			window.wp.data.dispatch( 'core/block-editor' ).updateBlockAttributes( photo.clientId, { alt: next } );
			return previous;
		}, { id: ids[ 0 ], next: alt } );
		const previousAlt = await changeAlt( 'Changed for credit review' );
		await expect( photoCredit ).toContainText( 'Image content or source changed.' );
		await changeAlt( previousAlt );
		await expect( photoCredit ).toContainText( 'Image details match your last check.' );
		const inlineAxe = await new AxeBuilder( { page } )
			.include( [ 'iframe[name="editor-canvas"]', BLOCK ] )
			.withTags( AXE_TAGS )
			.analyze();
		expect( inlineAxe.violations ).toEqual( [] );
		const url = await publishCurrentPost( page );
		const editUrl = page.url();
		await page.reload();
		await waitForEditorReady( page );
		await expect(
			frame.locator( BLOCK + ' .pcb-image-credits li' )
		).toHaveCount( 2 );
		await assertNoBlockRecoveryWarning( frame );
		const checkCredits = async () => {
			await page.goto( url );
			const rows = page.locator( BLOCK + ' .pcb-image-credits li' );
			await expect( rows ).toHaveCount( 2 );
			await expect( rows.first() ).toContainText( 'Trail photo' );
			await expect( rows.first() ).toHaveAttribute( 'data-ail-image', '0' );
			await expect( rows.last() ).toContainText( 'Illustration' );
			await expect( rows.last() ).toContainText( 'From my sketch' );
			await expect( rows.last() ).not.toHaveAttribute( 'data-ail-image' );
			await expect( page.locator( BLOCK ) ).not.toHaveAttribute(
				'data-ail-media'
			);
		};
		await checkCredits();
		try {
			await setPluginActive( page, false );
			await expect(
				page.locator( PLUGIN_ROW + ' span.activate a' )
			).toBeVisible();
			await checkCredits();
		} finally {
			await setPluginActive( page, true );
		}
		// Replacing the photo must flag the saved credit without deleting it.
		await page.goto( editUrl );
		await waitForEditorReady( page );
		await page.evaluate( async ( photoId ) => {
			const { dispatch, select } = window.wp.data;
			await dispatch( 'core/editor' ).editPost( { featured_media: 0 } );
			const gallery = select( 'core/block-editor' )
				.getBlocks()
				.find( ( b ) => b.name === 'core/gallery' );
			const photoBlock = gallery?.innerBlocks.find(
				( b ) => b.attributes?.id === photoId
			);
			if ( photoBlock ) {
				await dispatch( 'core/block-editor' ).removeBlock(
					photoBlock.clientId
				);
			}
			const colophon = select( 'core/block-editor' )
				.getBlocks()
				.find( ( b ) => b.name === 'post-colophon-block/colophon' );
			if ( colophon ) {
				await dispatch( 'core/block-editor' ).selectBlock(
					colophon.clientId
				);
			}
		}, ids[ 0 ] );
		await openBlockSidebar( page );
		await openPanel( page, 'Image disclosures' );
		await expect(
			group( ids[ 0 ], page ).getByText(
				'This image link is missing or belongs to another site.'
			)
		).toBeVisible();
		await expect(
			group( ids[ 0 ] ).getByLabel( 'Public image name' )
		).toHaveValue( 'Trail photo' );
	} );

	test( 'collapsible colophon keeps its heading, saves details/summary, and Start open adds open', async ( {
		page,
	} ) => {
		test.setTimeout( 120 * 1000 );
		await page.setViewportSize( { width: 1440, height: 900 } );
		await loginAs( page );

		const frame = await openNewPost( page, 'Collapsible colophon' );
		await insertColophonBlock( page );
		const block = frame.locator( BLOCK );
		await expect( block ).toBeVisible();

		await openBlockSidebar( page );
		await page.getByLabel( 'Text level' ).selectOption( '3' );
		await page.getByLabel( 'Images and media level' ).selectOption( '5' );
		await typeInto( frame, page, 'Process note', 'Outline by me.' );

		await openBlockSidebar( page );
		await openPanel( page, 'Display' );
		await expect( page.getByLabel( 'Start open' ) ).toHaveCount( 0 );
		await page.getByLabel( 'Let readers collapse this' ).check();
		await expect( page.getByLabel( 'Start open' ) ).toBeVisible();
		await expect( page.getByLabel( 'Start open' ) ).not.toBeChecked();

		// The editor keeps the body visible so authors can edit it.
		await expect(
			block.getByText(
				'Readers see the heading and a “Show details” control that opens the rest.'
			)
		).toBeVisible();
		// Heading level applies in collapsed mode too.
		await page.getByLabel( 'Heading level' ).selectOption( '3' );
		await expect( block.locator( 'h3.pcb-heading' ) ).toHaveText(
			'How this post was made'
		);
		await expect(
			block.getByRole( 'textbox', { name: 'Process note' } )
		).toBeVisible();

		const publishedUrl = await publishCurrentPost( page );
		const editUrl = page.url();

		await page.goto( publishedUrl );
		const wrapper = page.locator( `section${ BLOCK }` );
		const details = wrapper.locator( 'details.pcb-details' );
		const summary = details.locator( 'summary.pcb-summary' );
		await expect( wrapper ).toHaveClass( /pcb--collapsible/ );
		expect( await details.getAttribute( 'open' ) ).toBeNull();
		await expect( summary ).toHaveText(
			'Show details · Text AIL 3 · Media AIL 5'
		);
		// The accessible name skips the aria-hidden dots but keeps word breaks.
		await expect( summary ).toHaveAccessibleName(
			'Show details Text AIL 3 Media AIL 5'
		);
		const labelledBy = await wrapper.getAttribute( 'aria-labelledby' );
		expect( labelledBy ).toMatch( /^pcb-[a-z0-9]+-heading$/ );
		await expect(
			wrapper.locator( `:scope > h3#${ labelledBy }.pcb-heading` )
		).toHaveText( 'How this post was made' );
		await expect( summary.locator( 'h1, h2, h3, h4, h5, h6' ) ).toHaveCount(
			0
		);
		await expect( details.locator( '.pcb-row--text dd' ) ).toHaveText(
			'AI Influence Level (AIL) 3: AI created, human full structure'
		);
		await expect( details.locator( '.pcb-row--media dd' ) ).toHaveText(
			'AIL 5: AI created, human request'
		);

		await summary.focus();
		await page.keyboard.press( 'Enter' );
		await expect( details ).toHaveAttribute( 'open', '' );
		await expect( details.locator( 'p.pcb-note' ) ).toBeVisible();
		await page.keyboard.press( 'Space' );
		await expect
			.poll( () => details.evaluate( ( el ) => el.open ) )
			.toBe( false );

		// Turn on Start open and update the post.
		await page.goto( editUrl );
		await waitForEditorReady( page );
		await frame.locator( BLOCK ).click();
		await openBlockSidebar( page );
		await openPanel( page, 'Display' );
		await page.getByLabel( 'Start open' ).check();
		await page
			.getByRole( 'region', { name: 'Editor top bar' } )
			.getByRole( 'button', { name: /^(Save|Update)$/ } )
			.click();
		await waitForSavedPost( page );

		await page.goto( publishedUrl );
		await expect(
			page.locator( `${ BLOCK } details.pcb-details` )
		).toHaveAttribute( 'open', '' );
	} );

	test( 'unlinked credit types download without confirming a review', async ( { page } ) => {
		await loginAs( page );
		const frame = await openNewPost( page, 'Unlinked credits' );
		await insertColophonBlock( page );
		await frame.getByRole( 'button', { name: 'Add a contribution' } ).click();
		await frame.getByLabel( 'Credit label', { exact: true } ).fill( 'Workshop source' );
		await frame.getByLabel( 'Public statement' ).fill( 'Used with permission.' );
		await openBlockSidebar( page );
		await openPanel( page, 'Workshop source' );
		const type = page.getByLabel( 'Unlinked credit type' );
		await expect( type ).toHaveValue( 'manual' );
		await page.getByLabel( 'Reviewed by', { exact: true } ).fill( 'Author' );
		await page.getByLabel( 'Review date', { exact: true } ).fill( '2026-12-31' );
		await openPanel( page, 'Download public credits' );
		const choice = page.getByRole( 'checkbox', { name: /Workshop source/ } );
		for ( const value of [ 'image', 'url', 'page-slide' ] ) {
			await type.selectOption( value );
			await expect( page.getByRole( 'button', { name: 'Confirm human review' } ) ).toBeDisabled();
			await expect( choice ).not.toBeChecked();
			await choice.check();
			for ( const format of [ 'JSON', 'CSV' ] ) {
				const pending = page.waitForEvent( 'download' );
				await page.getByRole( 'button', { name: 'Download ' + format } ).click();
				const text = await require( 'node:fs/promises' ).readFile( await ( await pending ).path(), 'utf8' );
				if ( format === 'JSON' ) {
					expect( JSON.parse( text ).records[ 0 ].recordType ).toBe( value );
				} else {
					expect( text.split( '\r\n' )[ 1 ].split( ',' )[ 0 ] ).toBe( '"' + value + '"' );
				}
			}
		}
	} );

	test( 'a timed contribution survives reload without changing the post level', async ( { page } ) => {
		await loginAs( page );
		const frame = await openNewPost( page, 'Spanish voice credit' );
		await insertColophonBlock( page );
		await frame.getByRole( 'button', { name: 'Add a contribution' } ).click();
		await frame.getByLabel( 'Credit label', { exact: true } ).fill( 'Narration' );
		await frame.getByLabel( 'Public statement' ).fill( 'Translated by Lee' );
		await openBlockSidebar( page );
		await openPanel( page, 'Narration' );
		const source = page.getByLabel( 'Public source URL' );
		const reminder = page.getByText( /Check the source link manually/ );
		const sourceUrl = 'https://example.org/transcript';
		await expect( reminder ).toHaveCount( 0 );
		await source.fill( sourceUrl );
		await expect( reminder ).toBeVisible();
		await source.fill( '' );
		await expect( reminder ).toHaveCount( 0 );
		await source.fill( sourceUrl );
		await expect( reminder ).toBeVisible();
		await page.getByLabel( 'Start (mm:ss or hh:mm:ss)' ).fill( '02:14' );
		await expect( frame.getByText( /Enter both times/ ) ).toBeVisible();
		await page.getByLabel( 'End (mm:ss or hh:mm:ss)' ).fill( '02:48' );
		await page.getByLabel( 'AI involvement for this credit' ).selectOption( '0' );
		const url = await publishCurrentPost( page );
		await page.reload();
		await waitForEditorReady( page );
		await expect( frame.getByLabel( 'Public statement' ) ).toHaveValue( 'Translated by Lee' );
		await assertNoBlockRecoveryWarning( frame );
		await page.goto( url );
		const credit = page.locator( '.pcb-row--contribution' );
		await expect( credit ).toContainText( '02:14–02:48' );
		await expect( credit.getByRole( 'link' ) ).toHaveAttribute(
			'href',
			sourceUrl
		);
		await expect( reminder ).toHaveCount( 0 );
		await expect( credit ).toContainText( '(AIL) 0' );
		await expect( page.locator( '[data-ail-text], [data-ail-media]' ) ).toHaveCount( 0 );
	} );

	test( 'human review survives publishing and reload without AI levels', async ( {
		page,
	} ) => {
		await loginAs( page );
		const frame = await openNewPost( page, 'Image block review' );
		await insertColophonBlock( page );
		await openBlockSidebar( page );
		await openPanel( page, 'Human review' );
		const fields = {
			'Reviewed by': 'Alex & Sam',
			'Review date': '2026-12-14',
			'WordPress version tested': '7.1',
			'What the reviewer verified':
				'Updated alt text <example> and saved.',
		};
		for ( const [ label, value ] of Object.entries( fields ) ) {
			await page.getByLabel( label, { exact: true } ).fill( value );
		}
		const url = await publishCurrentPost( page );
		await page.reload();
		await waitForEditorReady( page );
		await expect( frame.locator( BLOCK ) ).toBeVisible();
		await assertNoBlockRecoveryWarning( frame );
		await page.goto( url );
		const block = page.locator( BLOCK );
		await expect( block.locator( 'dt' ) ).toHaveText(
			Object.keys( fields )
		);
		await expect( block.locator( 'dd' ) ).toHaveText(
			Object.values( fields )
		);
	} );

	test( 'an untouched block never claims a level and an empty block saves no markup', async ( {
		page,
	} ) => {
		test.setTimeout( 90 * 1000 );
		await page.setViewportSize( { width: 1440, height: 900 } );
		await loginAs( page );

		const frame = await openNewPost( page, 'Defaults only colophon' );
		await insertColophonBlock( page, true );
		await expect( frame.locator( BLOCK ) ).toHaveCount( 1 );
		await openBlockSidebar( page );
		await expect( page.getByLabel( 'Text level' ) ).toHaveValue( '' );
		await expect( page.getByLabel( 'Images and media level' ) ).toHaveValue(
			''
		);
		await typeInto( frame, page, 'Process note', 'Written by hand.' );

		// A second, empty block.
		await insertColophonBlock( page );
		await expect( frame.locator( BLOCK ) ).toHaveCount( 2 );

		const url = await publishCurrentPost( page );
		await page.goto( url );

		const blocks = page.locator( BLOCK );
		await expect( blocks ).toHaveCount( 1 );
		await expect( blocks ).not.toHaveAttribute( 'data-ail-text', /.*/ );
		await expect( blocks ).not.toHaveAttribute( 'data-ail-media', /.*/ );
		await expect( blocks ).not.toContainText( 'AIL' );
		await expect( blocks.locator( 'dl' ) ).toHaveCount( 0 );
		await expect( blocks.locator( 'p.pcb-note' ) ).toHaveText(
			'Written by hand.'
		);
	} );

	test( '36 credit cases survive Author save, reload, copy and deactivation', async ( { page, context } ) => {
		test.setTimeout( 120000 );
		const cases = require( '../credit-cases.cjs' );
		const { storeCredits } = require( '../../src/model' );
		const { formatContributionScope, publishedContributions } = require( '../../src/contributions-model' );
		const published = publishedContributions( cases );
		const credits = storeCredits( cases );
		expect( credits ).toHaveLength( 36 );
		await loginAs( page, 'author_e2e', 'password' );
		const frame = await openNewPost( page, 'Credit acceptance' );
		await page.evaluate( ( contributions ) => {
			const { blocks, data } = window.wp;
			data.dispatch( 'core/block-editor' ).insertBlock(
				blocks.createBlock( 'post-colophon-block/colophon', { contributions } )
			);
		}, credits );
		await expect( frame.locator( BLOCK ) ).toBeVisible();
		const original = await publishCurrentPost( page );
		await page.reload();
		await waitForEditorReady( page );
		await expect( frame.locator( BLOCK ) ).toBeVisible();
		await assertNoBlockRecoveryWarning( frame );
		const result = await page.evaluate( async () => {
			const { apiFetch, data, blocks } = window.wp;
			const id = data.select( 'core/editor' ).getCurrentPostId();
			const read = ( postId ) => apiFetch( {
				path: '/wp/v2/posts/' + postId + '?context=edit&_fields=content',
				cache: 'no-store',
			} );
			const { content } = await read( id );
			const copy = await apiFetch( {
				path: '/wp/v2/posts',
				method: 'POST',
				data: { title: 'Copied credits', content: content.raw, status: 'publish' },
			} );
			const saved = await read( copy.id );
			const records = [ content.raw, saved.content.raw ].map( ( raw ) => {
				const block = blocks.parse( raw ).find( ( b ) => b.name === 'post-colophon-block/colophon' );
				return { valid: block.isValid, entries: block.attributes.contributions };
			} );
			return { records, link: copy.link, raw: [ content.raw, saved.content.raw ] };
		} );
		for ( const record of result.records ) {
			expect( record.valid ).toBe( true );
			expect( record.entries ).toEqual( credits );
		}
		expect( result.raw.join( '' ) ).not.toMatch( /Bob Smith|40\.7128,-74\.0060/ );
		await frame.getByLabel( 'Credit label', { exact: true } ).first().click();
		await openBlockSidebar( page );
		await openPanel( page, 'Download public credits' );
		for ( const name of [ /Interview opening/, /Sampling limits/ ] ) {
			await page.getByRole( 'checkbox', { name } ).check();
		}
		const download = async ( format ) => {
			const pending = page.waitForEvent( 'download' );
			await page.getByRole( 'button', { name: 'Download ' + format } ).click();
			const file = await pending;
			expect( file.suggestedFilename() ).toBe( 'trail-imprint.' + format.toLowerCase() );
			return require( 'node:fs/promises' ).readFile( await file.path(), 'utf8' );
		};
		const json = await download( 'JSON' );
		const csv = await download( 'CSV' );
		const { records } = JSON.parse( json );
		expect( records.map( ( row ) => row.label ) ).toEqual( [ 'Interview opening', 'Sampling limits' ] );
		expect( records[ 0 ].statement ).toBe( cases[ 0 ].statement );
		expect( records[ 1 ].reviewLimits ).toBe( cases.at( -1 ).review.limits );
		const [ header, ...lines ] = csv.trimEnd().split( '\r\n' );
		expect( lines ).toHaveLength( 2 );
		for ( const [ i, row ] of records.entries() ) {
			const cells = header.split( ',' ).map( ( key ) => '"' + String( row[ key ] ?? '' ).replaceAll( '"', '""' ) + '"' );
			expect( lines[ i ] ).toBe( cells.join( ',' ) );
		}
		expect( json + csv ).not.toMatch( /Bob Smith|40\.7128,-74\.0060|Spanish narration/ );
		await frame.getByLabel( 'Public statement' ).first().fill( 'Changed locally' );
		await expect( page.getByRole( 'button', { name: 'Download JSON' } ) ).toBeDisabled();
		await page.evaluate( () => window.wp.data.dispatch( 'core/editor' ).undo() );
		await expect( frame.getByLabel( 'Public statement' ).first() ).toHaveValue( cases[ 0 ].statement );
		const reader = await context.browser().newPage();
		const checkPages = async () => {
			for ( const url of [ original, result.link ] ) {
				await reader.goto( url );
				await expect( reader.locator( '#wpadminbar' ) ).toHaveCount( 0 );
				const rows = reader.locator( BLOCK + ' .pcb-row--contribution' );
				await expect( rows ).toHaveCount( 36 );
				const actual = await rows.evaluateAll( ( nodes ) => nodes.map( ( row ) => ( {
					label: row.querySelector( 'dt' ).textContent,
					details: row.querySelector( 'dd' ).firstChild.textContent,
					links: Array.from( row.querySelectorAll( 'a' ), ( a ) => a.getAttribute( 'href' ) ),
				} ) ) );
				const normalize = ( value ) => value.replace( /[‘’]/g, "'" ).replace( /[“”]/g, '"' ).replace( /\s+/g, ' ' ).trim();
				for ( const [ index, item ] of cases.entries() ) {
					expect( normalize( actual[ index ].label ) ).toBe( normalize( item.label ) );
					if ( item.sourceUrl ) {
						expect( actual[ index ].links ).toContain( item.sourceUrl );
					}
					const scope = formatContributionScope( published[ index ] );
					let details = normalize( actual[ index ].details );
					if ( item.license === 'all-rights-reserved' ) {
						const suffix = ' All rights reserved';
						expect( details.endsWith( suffix ) ).toBe( true );
						details = details.slice( 0, -suffix.length );
					}
					const parts = details.split( ' · ' ).map( normalize );
					if ( item.review ) {
						const { reviewer, date, environment, method, limits } = item.review;
						for ( const value of [
							reviewer && 'Reviewed by ' + reviewer,
							date && 'Review date ' + date,
							environment, method, limits,
						].filter( Boolean ) ) {
							expect( parts ).toContain( normalize( value ) );
						}
					}
					for ( const field of [ scope, item.statement, item.withheld, item.contributor, item.role ] ) {
						if ( field ) {
							expect( parts ).toContain( normalize( field ) );
						}
					}
				}
			}
		};
		try {
			await checkPages();
			await context.clearCookies();
			await loginAs( page );
			try {
				await setPluginActive( page, false );
				await expect( page.locator( PLUGIN_ROW + ' span.activate a' ) ).toBeVisible();
				await checkPages();
			} finally {
				await setPluginActive( page, true );
			}
		} finally {
			await reader.close();
		}
	} );

	test( 'an Author without unfiltered_html saves special characters and reloads without block recovery', async ( {
		page,
	} ) => {
		test.setTimeout( 90 * 1000 );
		await page.setViewportSize( { width: 1440, height: 900 } );
		await loginAs( page, 'author_e2e', 'password' );

		const frame = await openNewPost( page, 'Author colophon characters' );
		await insertColophonBlock( page );
		await openBlockSidebar( page );
		await page.getByLabel( 'Text level' ).selectOption( '0' );
		await typeInto(
			frame,
			page,
			'Tools and sources',
			'Research & Data < v2 > v1'
		);
		await typeInto(
			frame,
			page,
			'Process note',
			'Checked "quotes" & <angle> brackets.'
		);
		await openBlockSidebar( page );
		await openPanel( page, 'License' );
		await page
			.getByRole( 'combobox', { name: 'License', exact: true } )
			.selectOption( 'custom' );
		await typeInto(
			frame,
			page,
			'Custom license text',
			'Share with <b>credit</b> & a link'
		);

		await openBlockSidebar( page );
		await openPanel( page, 'Image disclosures' );
		await page.getByRole( 'button', { name: 'Add image manually' } ).click();
		const name = frame.getByLabel( 'Public image name' );
		const note = frame.getByLabel( 'How you made this image, tools and credits' );
		await name.fill( 'Map <draft>' );

		await frame.getByRole( 'button', { name: 'Add a contribution' } ).click();
		await frame.getByLabel( 'Credit label', { exact: true } ).fill( 'Code <sample>' );
		const statement = frame.getByLabel( 'Public statement' );
		await page.evaluate( () => {
			const { select, dispatch } = window.wp.data;
			const credit = select( 'core/block-editor' )
				.getBlocks()
				.find( ( b ) => b.name === 'post-colophon-block/colophon' );
			const { imageCredits, contributions } = credit.attributes;
			dispatch( 'core/block-editor' ).updateBlockAttributes(
				credit.clientId,
				{
					imageCredits: [
						{ ...imageCredits[ 0 ], privateNote: 'image-canary' },
					],
					contributions: [
						{
							...contributions[ 0 ],
							level: 0,
							privateNote: 'credit-canary',
						},
					],
				}
			);
		} );
		const imported = await page.evaluate( () =>
			window.wp.data.select( 'core/editor' ).getEditedPostContent()
		);
		expect( imported ).toContain( 'image-canary' );
		expect( imported ).toContain( 'credit-canary' );
		await note.fill( 'Exposure < 2s, ISO > 400 & Jo <jo@example.com>' );
		await statement.fill( 'Used <angle> & checked' );

		const url = await publishCurrentPost( page );
		await page.reload();
		await waitForEditorReady( page );
		await frame
			.locator( BLOCK )
			.waitFor( { state: 'visible', timeout: 20000 } );
		await assertNoBlockRecoveryWarning( frame );

		const saved = await page.evaluate( async () => {
			const id = window.wp.data.select( 'core/editor' ).getCurrentPostId();
			const post = await window.wp.apiFetch( {
				path: `/wp/v2/posts/${ id }?context=edit&_fields=content`,
				cache: 'no-store',
			} );
			const raw = post.content.raw;
			const credit = window.wp.blocks.parse( raw ).find(
				( b ) => b.name === 'post-colophon-block/colophon'
			);
			return { raw, level: credit.attributes.contributions[ 0 ].level };
		} );
		expect( saved.raw ).not.toMatch( /image-canary|credit-canary|privateNote/ );
		expect( saved.level ).toBe( '0' );
		await statement.click();
		await expect( name ).toHaveValue( 'Map <draft>' );
		await expect( note ).toHaveValue( 'Exposure < 2s, ISO > 400 & Jo <jo@example.com>' );
		await expect( statement ).toHaveValue( 'Used <angle> & checked' );
		const revisionText = 'Rechecked the code sample on a second pass.';
		await statement.fill( revisionText );
		await expect.poll( () => page.evaluate( () =>
			window.wp.data.select( 'core/editor' ).getEditedPostContent()
		) ).toContain( revisionText );
		const history = await page.evaluate( async () => {
			const { apiFetch, data } = window.wp;
			const id = data.select( 'core/editor' ).getCurrentPostId();
			await data.dispatch( 'core/editor' ).savePost();
			const revisions = await apiFetch( {
				path: `/wp/v2/posts/${ id }/revisions?context=edit&per_page=100&_fields=content`,
				cache: 'no-store',
			} );
			return revisions.map( ( revision ) => revision.content.raw );
		} );
		expect( history ).toContain( saved.raw );
		expect( history.some( ( raw ) => raw.includes( revisionText ) ) ).toBe( true );
		for ( const raw of history ) {
			expect( raw ).not.toMatch( /image-canary|credit-canary|privateNote/ );
		}
		await page.goto( url );
		const block = page.locator( BLOCK );
		await expect( block.locator( '.pcb-row--contribution' ) ).toContainText( revisionText );
		await expect( block.locator( '.pcb-row--sources dd' ) ).toHaveText(
			'Research & Data < v2 > v1'
		);
		// wptexturize curls straight quotes on output; the markup itself is intact.
		await expect( block.locator( 'p.pcb-note' ) ).toHaveText(
			'Checked \u201Cquotes\u201D & <angle> brackets.'
		);
		await expect( block.locator( '.pcb-row--text dd' ) ).toHaveText(
			'AI Influence Level (AIL) 0: Human created, no AI involved'
		);
		await expect( block.locator( '.pcb-row--license dd' ) ).toHaveText(
			'Share with <b>credit</b> & a link'
		);
		await expect( block.locator( '.pcb-row--license b' ) ).toHaveCount( 0 );
	} );

	test( 'saved markup stays valid when locale data changes after insert', async ( {
		page,
	} ) => {
		test.setTimeout( 90 * 1000 );
		await page.setViewportSize( { width: 1440, height: 900 } );
		await loginAs( page );

		await openNewPost( page, 'Locale change' );
		await insertColophonBlock( page );
		await openBlockSidebar( page );
		await page.getByLabel( 'Text level' ).selectOption( '2' );
		await page.getByLabel( 'Images and media level' ).selectOption( '4' );
		await openPanel( page, 'License' );
		await page
			.getByRole( 'combobox', { name: 'License', exact: true } )
			.selectOption( 'all-rights-reserved' );
		await openPanel( page, 'Display' );
		await page.getByLabel( 'Let readers collapse this' ).check();
		await page.getByLabel( 'Link to the AIL scale' ).check();

		const result = await page.evaluate( () => {
			const { select } = window.wp.data;
			const block = select( 'core/block-editor' )
				.getBlocks()
				.find( ( b ) => b.name === 'post-colophon-block/colophon' );
			const before = window.wp.blocks.getBlockContent( block );
			const serialized = window.wp.blocks.serialize( [ block ] );

			// Load fake Spanish strings for every string the block prints.
			const fake = {};
			for ( const value of Object.values( block.attributes.labels ) ) {
				fake[ value ] = [ `ES ${ value }` ];
			}
			fake[ 'How this post was made' ] = [ 'ES heading' ];
			window.wp.i18n.setLocaleData( fake, 'trail-imprint-post-colophon' );
			const translated = window.wp.i18n.__(
				'Show details',
				'trail-imprint-post-colophon'
			);

			const [ parsed ] = window.wp.blocks.parse( serialized );
			const after = window.wp.blocks.getBlockContent( parsed );
			window.wp.i18n.resetLocaleData(
				undefined,
				'trail-imprint-post-colophon'
			);
			return {
				translated,
				isValid: parsed.isValid,
				same: before === after,
				hasEnglish: before.includes( 'Show details' ),
				hasExpansion: before.includes( 'AI Influence Level (AIL) 2' ),
			};
		} );

		expect( result.translated ).toBe( 'ES Show details' );
		expect( result.isValid ).toBe( true );
		expect( result.same ).toBe( true );
		expect( result.hasEnglish ).toBe( true );
		expect( result.hasExpansion ).toBe( true );
	} );

	test( 'passes an axe WCAG 2.2 AA scan inside the editor canvas', async ( {
		page,
	} ) => {
		test.setTimeout( 90 * 1000 );
		await page.setViewportSize( { width: 1440, height: 900 } );
		await loginAs( page );

		const frame = await openNewPost( page, 'Editor axe colophon' );
		await insertColophonBlock( page );
		const block = frame.locator( BLOCK );
		await expect( block ).toBeVisible();
		await openBlockSidebar( page );
		await page.getByLabel( 'Text level' ).selectOption( '1' );
		await typeInto( frame, page, 'Process note', 'Checked by me.' );

		const results = await new AxeBuilder( { page } )
			.include( [ 'iframe[name="editor-canvas"]', BLOCK ] )
			.withTags( AXE_TAGS )
			.analyze();
		expect( results.violations ).toEqual( [] );

		await openPanel( page, 'Display' );
		const toggle = page.getByLabel( 'Let readers collapse this' );
		await expect( toggle ).not.toBeChecked();
		await toggle.press( 'Space' );
		await expect( toggle ).toBeChecked();
		await expect( block ).toHaveClass( /pcb--collapsible/ );
		const collapsedResults = await new AxeBuilder( { page } )
			.include( [ 'iframe[name="editor-canvas"]', BLOCK ] )
			.withTags( AXE_TAGS )
			.analyze();
		expect( collapsedResults.violations ).toEqual( [] );
	} );

	test( 'reusable wording stays account-specific and refresh requires confirmation', async ( { page } ) => {
		test.setTimeout( 150000 );
		await loginAs( page );
		const frame = await openNewPost( page, 'Reusable credits' );
		await insertColophonBlock( page );
		const button = name => page.getByRole( 'button', { name, exact: true } );
		const title = 'Field workflow ' + Date.now();
		await frame.getByRole( 'button', { name: 'Add a contribution' } ).click();
		await frame.getByLabel( 'Credit label', { exact: true } ).fill( title );
		const statements = frame.getByLabel( 'Public statement' );
		await statements.first().fill( 'Recorded outside' );
		await openBlockSidebar( page );
		await openPanel( page, 'Reusable credits' );
		await button( 'Save as new reusable credit' ).click();
		await expect( page.getByText( 'Saved to your account.', { exact: true } ) ).toBeVisible( { timeout: 12000 } );
		const choice = page.getByRole( 'checkbox', { name: new RegExp( title ) } );
		await choice.check();
		await button( 'Add selected copies' ).click();
		await expect( statements ).toHaveCount( 2 );
		await statements.last().fill( 'Local wording' );
		await button( 'Refresh this copy' ).click();
		await expect( statements.last() ).toHaveValue( 'Local wording' );
		await button( 'Confirm: Refresh this copy' ).click();
		await expect( statements.last() ).toHaveValue( 'Recorded outside' );
		await page.evaluate( () => window.wp.data.dispatch( 'core/editor' ).undo() );
		await expect( statements ).toHaveCount( 2 );
		await expect( statements.first() ).toHaveValue( 'Recorded outside' );
		await expect( statements.last() ).toHaveValue( 'Local wording' );
		const url = await publishCurrentPost( page );
		await page.goto( url );
		const rows = page.locator( '.pcb-row--contribution' );
		await expect( rows.first() ).toContainText( 'Recorded outside' );
		await expect( rows.last() ).toContainText( 'Local wording' );
		await loginAs( page, 'author_e2e', 'password' );
		await openNewPost( page, 'Other credit library' );
		await insertColophonBlock( page );
		await openBlockSidebar( page );
		await openPanel( page, 'Reusable credits' );
		await expect( choice ).toHaveCount( 0 );
	} );

	test( 'disclosure library separates authors, selections and published copies', async ( {
		page,
	} ) => {
		test.setTimeout( 180000 );
		page.setDefaultTimeout( 15000 );
		const button = ( name ) =>
			page.getByRole( 'button', { name, exact: true } );
		const label = ( name ) => page.getByLabel( name, { exact: true } );
		const start = async ( title, isPage = false ) => {
			let frame;
			if ( isPage ) {
				await page.goto( '/wp-admin/post-new.php?post_type=page' );
				frame = await waitForEditorReady( page );
				const patterns = page.getByRole( 'dialog', {
					name: 'Choose a pattern',
				} );
				if ( await patterns.isVisible() ) {
					await patterns
						.getByRole( 'button', { name: 'Close', exact: true } )
						.click();
				}
				await frame
					.getByRole( 'textbox', { name: 'Add title' } )
					.fill( title );
			} else {
				frame = await openNewPost( page, title );
			}
			await insertColophonBlock( page );
			await openBlockSidebar( page );
			await openPanel( page, 'Disclosure library' );
			return frame;
		};
		const add = async ( title, text ) => {
			await label( 'Relationship or topic' ).fill( title );
			await label( 'Disclosure text' ).fill( text );
			await button( 'Add to library' ).click();
		};
		await loginAs( page );
		const frame = await start( 'Selected disclosures' );
		await add( 'Employment', 'I work for A & B.' );
		await add( 'Sponsorship', 'Sample sponsor only' );
		await waitForSavedLibrary( page );
		await label( 'Employment' ).check();
		await expect( frame.locator( '.pcb-row--disclosure' ) ).toHaveCount(
			1
		);
		const url = await publishCurrentPost( page );
		await page.goto( url );
		await expect( page.locator( '.pcb-row--disclosure' ) ).toHaveText(
			'EmploymentI work for A & B.'
		);
		await expect( page.locator( 'body' ) ).not.toContainText(
			'Sample sponsor only'
		);
		await page.evaluate( () => localStorage.clear() );
		const full = await start( 'Full disclosures', true );
		await button( 'Use all and refresh copies' ).click();
		await expect( full.locator( '.pcb-row--disclosure' ) ).toHaveCount( 2 );
		await button( 'Edit Employment' ).click();
		await label( 'Disclosure text' ).fill( 'Former employer' );
		await button( 'Save changes to library' ).click();
		await expect(
			full.locator( '.pcb-row--disclosure' ).first()
		).toContainText( 'I work for' );
		await button( 'Update this copy' ).click();
		await expect(
			full.locator( '.pcb-row--disclosure' ).first()
		).toContainText( 'Former employer' );
		await button( 'Remove Sponsorship' ).click();
		await button( 'Confirm removal from library' ).click();
		await expect( full.locator( '.pcb-row--disclosure' ) ).toHaveCount( 2 );
		await expect(
			button( 'Remove Sponsorship from this post' )
		).toBeVisible();
		await waitForSavedLibrary( page, 20000 );
		const persisted = await page.evaluate( async () => {
			const user = await window.wp.apiFetch( {
				path: '/wp/v2/users/me?context=edit&_fields=meta',
				cache: 'no-store',
			} );
			const entries =
				user?.meta?.persisted_preferences?.[
					'trail-imprint-post-colophon'
				]?.library;
			return (
				Array.isArray( entries ) &&
				entries.length === 1 &&
				entries[ 0 ].title === 'Employment' &&
				entries[ 0 ].text === 'Former employer'
			);
		} );
		expect( persisted ).toBe( true );
		await page.goto( await publishCurrentPost( page ) );
		await expect( page.locator( '.pcb-row--disclosure' ) ).toHaveCount( 2 );
		await expect(
			page.locator( '.pcb-row--disclosure' ).first()
		).toContainText( 'Former employer' );
		await expect(
			page.locator( '.pcb-row--disclosure' ).last()
		).toContainText( 'Sample sponsor only' );
		await page.goto( url );
		await expect( page.locator( '.pcb-row--disclosure' ) ).toContainText(
			'I work for'
		);
		await loginAs( page, 'author_e2e', 'password' );
		await start( 'Other author' );
		await expect( label( 'Relationship or topic' ) ).toBeVisible();
		await expect( button( 'Edit Employment' ) ).toHaveCount( 0 );
	} );
	test( 'custom types survive reload and distinguish two board roles', async ( {
		page,
	} ) => {
		test.setTimeout( 120000 );
		await loginAs( page );
		const frame = await openNewPost( page, 'Board disclosures' );
		await insertColophonBlock( page );
		const openLibrary = async () => {
			await openBlockSidebar( page );
			await openPanel( page, 'Disclosure library' );
		};
		await openLibrary();
		const field = ( name ) => page.getByLabel( name, { exact: true } );
		const add = page.getByRole( 'button', {
			name: 'Add to library',
			exact: true,
		} );
		const type = field( 'Disclosure type' );
		const group = 'Local stewardship';
		await expect(
			page.locator(
				'datalist option[value="Board service and leadership"]'
			)
		).toHaveCount( 1 );
		for ( const title of [
			'Example Arts Council',
			'Example Music Council',
		] ) {
			await type.fill( group );
			await field( 'Relationship or topic' ).fill( title );
			await field( 'Role' ).fill( 'Trustee' );
			await field( 'Disclosure text' ).fill( 'I served on this board.' );
			await field( 'Start date' ).fill( '2025-02-01' );
			await field( 'End date' ).fill( '2025-01-01' );
			await expect( add ).toBeDisabled();
			await field( 'End date' ).fill( '2025-12-01' );
			await add.click();
			await field( title ).check();
		}
		await waitForSavedLibrary( page );
		const url = await publishCurrentPost( page );
		await page.reload();
		await waitForEditorReady( page );
		const rows = frame.locator( '.pcb-row--disclosure' );
		await expect( rows ).toHaveCount( 2 );
		await assertNoBlockRecoveryWarning( frame );
		await rows.first().click();
		await openLibrary();
		await expect(
			page.locator( 'datalist option[value="Local stewardship"]' )
		).toHaveCount( 1 );
		await page.goto( url );
		const published = page.locator( '.pcb-row--disclosure' );
		await expect( published.locator( 'dt' ) ).toHaveText( [
			'Example Arts Council',
			'Example Music Council',
		] );
		await expect( published.locator( 'dd' ) ).toHaveText( [
			/Local stewardship.*Trustee.*Start date 2025-02-01.*End date 2025-12-01/,
			/Local stewardship.*Trustee.*Start date 2025-02-01.*End date 2025-12-01/,
		] );
	} );
	test( 'two roles at one organization have distinct controls and saved copies', async ( {
		page,
	} ) => {
		test.setTimeout( 120000 );
		await loginAs( page );
		const frame = await openNewPost(
			page,
			'Two roles at one organization'
		);
		await insertColophonBlock( page );
		const openLibrary = async () => {
			await openBlockSidebar( page );
			await openPanel( page, 'Disclosure library' );
		};
		await openLibrary();
		const field = ( name ) => page.getByLabel( name, { exact: true } );
		const add = page.getByRole( 'button', {
			name: 'Add to library',
			exact: true,
		} );
		const type = field( 'Disclosure type' );
		const group = 'Board service and leadership';
		await expect(
			page.locator(
				'datalist option[value="Board service and leadership"]'
			)
		).toHaveCount( 1 );
		const title = 'Example Heritage Council';
		const roles = [ 'Founding board member', 'Vice president' ];
		for ( const role of roles ) {
			await type.fill( group );
			await field( 'Relationship or topic' ).fill( title );
			await field( 'Role' ).fill( role );
			await field( 'Disclosure text' ).fill( 'I serve as ' + role + '.' );
			await add.click();
			await waitForSavedLibrary( page, 25000 );
		}
		const boxes = page.getByRole( 'checkbox', {
			name: /^Example Heritage Council/,
		} );
		await expect( boxes ).toHaveCount( 2 );
		for ( let i = 0; i < 2; i++ ) {
			const box = boxes.nth( i );
			await expect( box ).toHaveAccessibleDescription(
				new RegExp( roles[ i ] )
			);
		}
		for ( const role of roles ) {
			const name = title + ' — ' + role;
			await expect(
				page.getByRole( 'checkbox', { name, exact: true } )
			).toHaveCount( 1 );
			for ( const action of [ 'Edit', 'Remove' ] ) {
				await expect(
					page.getByRole( 'button', {
						name: action + ' ' + name,
						exact: true,
					} )
				).toHaveCount( 1 );
			}
		}
		await boxes.nth( 1 ).check();
		const rows = frame.locator( '.pcb-row--disclosure' );
		await expect( rows ).toHaveCount( 1 );
		await expect( rows.first() ).toContainText( roles[ 1 ] );
		await expect( boxes.first() ).not.toBeChecked();
		await boxes.first().check();
		await expect( rows ).toHaveCount( 2 );
		const url = await publishCurrentPost( page );
		await page.reload();
		await waitForEditorReady( page );
		await expect( rows ).toHaveCount( 2 );
		await assertNoBlockRecoveryWarning( frame );
		await page.goto( url );
		const published = page.locator( '.pcb-row--disclosure' );
		await expect( published.locator( 'dt' ) ).toHaveText( [
			title,
			title,
		] );
		for ( const role of roles ) {
			await expect( published.filter( { hasText: role } ) ).toHaveCount(
				1
			);
		}
	} );
} );

if ( process.env.PCB_BASELINE && process.env.ISOLATED_PLAYGROUND_BROWSER === 'chromium' ) {
	test( 'compare heading edits and draft saves with the pre-image editor bundle', async ( { page } ) => {
		test.setTimeout( 240000 );
		await loginAs( page );
		let baseline = true;
		let loaded = 0;
		await page.route( '**/trail-imprint-post-colophon/build/index.js*', ( route ) => {
			loaded++;
			return baseline
				? route.fulfill( { path: process.env.PCB_BASELINE, contentType: 'application/javascript' } )
				: route.continue();
		} );
		for ( const count of [ 0, 100 ] ) {
			for ( const version of [ 'baseline', 'candidate', 'candidate', 'baseline' ] ) {
				baseline = version === 'baseline';
				loaded = 0;
				const frame = await openNewPost( page, 'Editor comparison' );
				expect( loaded ).toBeGreaterThan( 0 );
				await page.evaluate( ( size ) => {
					const { blocks, data } = window.wp;
					const cover = blocks.createBlock( 'post-colophon-block/colophon', { textLevel: '1' } );
					const images = Array.from( { length: size }, ( _, i ) => blocks.createBlock( 'core/image', {
						url: location.origin + '/wp-includes/images/blank.gif?image=' + i,
						alt: 'Example ' + i,
					} ) );
					const editor = data.dispatch( 'core/block-editor' );
					editor.resetBlocks( [ ...images, cover ] );
					editor.selectBlock( cover.clientId );
				}, count );
				const heading = frame.locator( BLOCK + ' .pcb-heading' );
				await heading.click();
				const samples = await page.evaluate( async ( size ) => {
					const { select, dispatch } = window.wp.data;
					const editor = select( 'core/block-editor' );
					const id = editor.getBlocks()[ size ].clientId;
					const paint = () => new Promise( ( resolve ) => requestAnimationFrame( () => requestAnimationFrame( resolve ) ) );
					const timings = [];
					for ( let i = 0; i < 4; i++ ) {
						const heading = 'Notes ' + i;
						const start = performance.now();
						dispatch( 'core/block-editor' ).updateBlockAttributes( id, { heading } );
						await paint();
						const rendered = performance.now();
						if ( document.querySelector( 'iframe[name="editor-canvas"]' ).contentDocument.querySelector( '.pcb-heading' ).textContent !== heading ) {
							throw Error( 'Heading did not render' );
						}
						await dispatch( 'core/editor' ).savePost();
						const end = performance.now();
						const post = select( 'core/editor' );
						if ( ! post.didPostSaveRequestSucceed() || ! post.getEditedPostContent().includes( heading ) ) {
							throw Error( 'Draft did not save' );
						}
						if ( i ) {
							timings.push( [ rendered - start, end - rendered ] );
						}
					}
					return timings;
				}, count );
				console.log( 'Editor comparison', version, count, JSON.stringify( samples ) );
				await page.reload();
				await waitForEditorReady( page );
				await expect( heading ).toHaveText( 'Notes 3' );
				await expect( frame.locator( '[data-type="core/image"]' ) ).toHaveCount( count );
				await assertNoBlockRecoveryWarning( frame );
			}
		}
	} );
}

test( 'editing saved code flags its confirmed review after reload', async ( { page, browserName } ) => {
	test.skip( ! process.env.ISOLATED_PLAYGROUND_BROWSER && browserName !== 'chromium', "Requires isolated Playground" );
	await loginAs( page );
	const frame = await openNewPost( page, 'Code review freshness' );
	await page.evaluate( () => {
		const { blocks, data } = window.wp;
		const code = blocks.createBlock( 'core/code', { anchor: 'sample', content: 'echo 1;' } );
		const credit = blocks.createBlock( 'post-colophon-block/colophon', {
			contributions: [ {
				id: 'code', label: 'Sample code', statement: 'Checked on WordPress 7.2.',
				targetType: 'code', anchor: 'sample', blockType: 'core/code',
				review: { reviewer: 'Author', date: '2026-12-31' },
			} ],
		} );
		const editor = data.dispatch( 'core/block-editor' );
		editor.resetBlocks( [ code, credit ] );
		editor.selectBlock( credit.clientId );
	} );
	const showReview = async () => {
		await frame.locator( BLOCK ).click();
		await openBlockSidebar( page );
		await openPanel( page, 'Sample code' );
	};
	await showReview();
	await page.getByRole( 'button', { name: 'Confirm human review' } ).click();
	const matches = page.getByText( 'The linked block matches the recorded review.' );
	await expect( matches ).toBeVisible();
	await publishCurrentPost( page );
	await page.reload();
	await waitForEditorReady( page );
	await showReview();
	await expect( matches ).toBeVisible();
	await frame.locator( '[data-type="core/code"] code' ).fill( 'echo 2;' );
	await page.evaluate( () => window.wp.data.dispatch( 'core/editor' ).savePost() );
	await page.reload();
	await waitForEditorReady( page );
	await showReview();
	await expect( page.getByText( 'The credited content changed. Review it again.' ) ).toBeVisible();
} );
