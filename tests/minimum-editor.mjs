// Uses the plugin's editor script in a real browser: adds the Post Colophon block, sets an AI
// level and a license in its settings, publishes, reloads, and checks what came back.
//
// Usage: node tests/minimum-editor.mjs <site address>
// Run by tests/minimum-runtime.sh against the oldest supported WordPress.
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const site = process.argv[ 2 ];
const block = 'post-colophon-block/colophon';

// Runs in the page. Finds the plugin's block and reports how it loaded.
const readBlock = ( blockName ) => {
	const blocks = window.wp.data.select( 'core/block-editor' ).getBlocks();
	return {
		invalid: blocks.filter( ( { isValid } ) => ! isValid ).map( ( { name } ) => name ),
		attributes: blocks.find( ( { name } ) => name === blockName )?.attributes,
	};
};

const browser = await chromium.launch();
const errors = [];
try {
	const page = await browser.newPage( { viewport: { width: 1440, height: 900 } } );
	page.setDefaultTimeout( 15_000 );
	page.on( 'pageerror', ( error ) => errors.push( error.message ) );

	const openEditor = async ( path ) => {
		await page.goto( site + path );
		await page.waitForFunction( () => window.wp?.data?.select( 'core/editor' )?.getCurrentPostId() );
		await page.waitForFunction( () => window.wp.data.select( 'core/editor' ).__unstableIsEditorReady() );
		// WordPress opens its own sidebar as the editor starts, which would replace one opened sooner.
		await page.locator( '.interface-complementary-area' ).first().waitFor();
	};
	const selectBlock = async () => {
		await page.waitForFunction(
			( blockName ) =>
				window.wp.data.select( 'core/block-editor' ).getBlocks().some( ( { name } ) => name === blockName ),
			block
		);
		await page.evaluate( ( blockName ) => {
			const { dispatch, select } = window.wp.data;
			const { clientId } = select( 'core/block-editor' ).getBlocks().find( ( { name } ) => name === blockName );
			dispatch( 'core/block-editor' ).selectBlock( clientId );
			dispatch( 'core/edit-post' ).openGeneralSidebar( 'edit-post/block' );
		}, block );
	};

	await openEditor( '/wp-admin/post-new.php' );
	await page.evaluate( ( blockName ) => {
		const { dispatch } = window.wp.data;
		dispatch( 'core/editor' ).editPost( { title: 'Oldest WordPress' } );
		dispatch( 'core/block-editor' ).insertBlocks( window.wp.blocks.createBlock( blockName ) );
	}, block );
	await selectBlock();
	await page.getByLabel( 'Text level' ).selectOption( '2' );
	const license = page.getByRole( 'combobox', { name: 'License', exact: true } );
	if ( ! ( await license.isVisible() ) ) {
		await page.getByRole( 'button', { name: 'License', exact: true } ).click();
	}
	await license.selectOption( 'cc-by-4.0' );

	const post = await page.evaluate( async () => {
		const { dispatch, select } = window.wp.data;
		dispatch( 'core/editor' ).editPost( { status: 'publish' } );
		await dispatch( 'core/editor' ).savePost();
		return {
			saved: select( 'core/editor' ).didPostSaveRequestSucceed(),
			id: select( 'core/editor' ).getCurrentPostId(),
			link: select( 'core/editor' ).getPermalink(),
		};
	} );
	assert.equal( post.saved, true, 'The post did not save' );

	await openEditor( `/wp-admin/post.php?post=${ post.id }&action=edit` );
	await selectBlock();
	const reloaded = await page.evaluate( readBlock, block );
	assert.deepEqual( reloaded.invalid, [], 'Blocks that came back invalid' );
	assert.equal( reloaded.attributes.textLevel, '2', 'The saved level did not come back' );
	assert.equal( reloaded.attributes.license, 'cc-by-4.0', 'The saved license did not come back' );
	assert.equal( await page.getByLabel( 'Text level' ).inputValue(), '2', 'The settings do not show the saved level' );
	assert.deepEqual( errors, [], 'JavaScript errors in the editor' );

	await page.goto( post.link );
	const colophon = page.locator( 'section.wp-block-post-colophon-block-colophon[data-ail-text="2"]' );
	assert.match( await colophon.innerText(), /CC BY 4\.0/ );
} catch ( error ) {
	console.error( error.message, '\nJavaScript errors in the editor:', errors );
	process.exitCode = 1;
} finally {
	await browser.close();
}
