const { test, expect } = require( '@playwright/test' );
const AxeBuilder = require( '@axe-core/playwright' ).default;

const AXE_TAGS = [ 'wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa' ];
const BLOCK = '.wp-block-post-colophon-block-colophon';

test.describe( 'WCAG 2.2 AA, dark mode, RTL, forced colors, keyboard, and print', () => {
	test( 'passes axe scans with 12px text and 24px targets across light, dark, cascade, and RTL', async ( {
		page,
	} ) => {
		const routes = [
			'/colophon-demo/',
			'/colophon-collapsed-demo/',
			'/colophon-unset-demo/',
			'/colophon-demo/?pcb_test_dark=1',
			'/colophon-collapsed-demo/?pcb_test_dark=1',
			'/colophon-demo/?pcb_test_cascade=1',
			'/colophon-collapsed-demo/?pcb_test_cascade=1',
			'/colophon-rtl-demo/?pcb_test_rtl=1',
		];

		for ( const url of routes ) {
			await page.setViewportSize( { width: 1440, height: 900 } );
			await page.goto( url );
			await expect( page.locator( BLOCK ) ).toBeVisible();

			const results = await new AxeBuilder( { page } )
				.include( BLOCK )
				.withTags( AXE_TAGS )
				.analyze();
			expect( results.violations, `axe violations on ${ url }` ).toEqual(
				[]
			);

			const metrics = await page.evaluate( ( selector ) => {
				const root = document.querySelector( selector );
				const textSelectors = [
					'.pcb-term',
					'.pcb-desc',
					'.pcb-level',
					'.pcb-note',
					'.pcb-scale',
					'.pcb-summary',
					'.pcb-summary-hint',
				];
				const fonts = textSelectors.flatMap( ( sel ) =>
					Array.from( root.querySelectorAll( sel ) ).map( ( el ) => ( {
						sel,
						px: parseFloat( window.getComputedStyle( el ).fontSize ),
					} ) )
				);
				const targets = Array.from(
					root.querySelectorAll(
						'.pcb-row--license a, .pcb-scale a, summary.pcb-summary'
					)
				).map( ( el ) => {
					const rect = el.getBoundingClientRect();
					return { width: rect.width, height: rect.height };
				} );
				return { fonts, targets };
			}, BLOCK );

			for ( const item of metrics.fonts ) {
				expect(
					item.px,
					`${ item.sel } font size on ${ url }`
				).toBeGreaterThanOrEqual( 12 );
			}
			for ( const box of metrics.targets ) {
				expect( box.height ).toBeGreaterThanOrEqual( 24 );
				expect( box.width ).toBeGreaterThanOrEqual( 24 );
			}
		}
	} );

	test( 'an unset level renders no AIL text and the scale link appears only when opted in', async ( {
		page,
	} ) => {
		await page.goto( '/colophon-unset-demo/' );
		const unset = page.locator( BLOCK );
		await expect( unset ).toBeVisible();
		await expect( unset ).not.toContainText( 'AIL' );
		await expect( unset ).not.toHaveAttribute( 'data-ail-text', /.*/ );
		await expect( unset.locator( 'dt' ) ).toHaveText( [
			'Tools and sources',
		] );

		await page.goto( '/colophon-demo/' );
		const demo = page.locator( BLOCK );
		await expect( demo.locator( '.pcb-scale a' ) ).toHaveText(
			'About the AI Influence Level scale'
		);
		await expect( demo.locator( '.pcb-scale a' ) ).toHaveAttribute(
			'href',
			'https://danielmiessler.com/blog/ai-influence-level-ail'
		);

		await page.goto( '/colophon-collapsed-demo/' );
		await expect( page.locator( `${ BLOCK } .pcb-scale` ) ).toHaveCount(
			0
		);
	} );

	test( 'lays out right to left with logical properties', async ( {
		page,
	} ) => {
		await page.setViewportSize( { width: 1280, height: 800 } );
		await page.goto( '/colophon-rtl-demo/?pcb_test_rtl=1' );
		await expect( page.locator( 'html' ) ).toHaveAttribute( 'dir', 'rtl' );

		const layout = await page.evaluate( ( selector ) => {
			const row = document.querySelector( `${ selector } .pcb-row` );
			const dt = row.querySelector( 'dt' ).getBoundingClientRect();
			const dd = row.querySelector( 'dd' ).getBoundingClientRect();
			return { dtRight: dt.right, ddRight: dd.right };
		}, BLOCK );
		// In RTL the term sits at the inline start, which is the right side.
		expect( layout.dtRight ).toBeGreaterThan( layout.ddRight );
	} );

	test( 'avoids horizontal overflow at 390px and keeps borders and focus in forced colors', async ( {
		page,
	} ) => {
		await page.setViewportSize( { width: 390, height: 844 } );
		for ( const url of [ '/colophon-demo/', '/colophon-collapsed-demo/' ] ) {
			await page.goto( url );
			const overflow = await page.evaluate( () => ( {
				scrollWidth: document.documentElement.scrollWidth,
				clientWidth: document.documentElement.clientWidth,
			} ) );
			expect( overflow.scrollWidth ).toBeLessThanOrEqual(
				overflow.clientWidth + 1
			);
		}

		await page.setViewportSize( { width: 1280, height: 800 } );
		await page.emulateMedia( { forcedColors: 'active' } );
		await page.goto( '/colophon-demo/' );

		const licenseLink = page.locator( `${ BLOCK } .pcb-row--license a` );
		await licenseLink.focus();
		await expect( licenseLink ).toBeFocused();

		const styles = await page.evaluate( ( selector ) => {
			const block = document.querySelector( selector );
			const link = block.querySelector( '.pcb-row--license a' );
			const blockStyle = window.getComputedStyle( block );
			const linkStyle = window.getComputedStyle( link );
			return {
				borderWidth: parseFloat( blockStyle.borderTopWidth ),
				borderStyle: blockStyle.borderTopStyle,
				background: blockStyle.backgroundColor,
				outlineStyle: linkStyle.outlineStyle,
				outlineWidth: parseFloat( linkStyle.outlineWidth ),
			};
		}, BLOCK );

		expect( styles.borderWidth ).toBeGreaterThan( 0 );
		expect( styles.borderStyle ).toBe( 'solid' );
		expect( styles.background ).toMatch(
			/^(transparent|rgba\(\d+,\s*\d+,\s*\d+,\s*0\))$/
		);
		expect( styles.outlineStyle ).not.toBe( 'none' );
		expect( styles.outlineWidth ).toBeGreaterThan( 0 );

		await page.emulateMedia( { forcedColors: 'none' } );
	} );

	test( 'opens and closes the collapsed colophon with Enter and Space and shows focus', async ( {
		page,
	} ) => {
		await page.setViewportSize( { width: 1280, height: 800 } );
		await page.goto( '/colophon-collapsed-demo/' );

		const wrapper = page.locator( `section${ BLOCK }` );
		const details = wrapper.locator( 'details.pcb-details' );
		const summary = details.locator( 'summary.pcb-summary' );
		await expect( summary ).toHaveText( 'Show details · Text AIL 1' );
		await expect( wrapper ).toHaveAttribute(
			'aria-labelledby',
			'pcb-collapsed-1-heading'
		);
		await expect( wrapper.locator( 'h2#pcb-collapsed-1-heading' ) ).toHaveText(
			'How this post was made'
		);
		expect( await details.evaluate( ( el ) => el.open ) ).toBe( false );

		const box = await summary.boundingBox();
		expect( box.height ).toBeGreaterThanOrEqual( 24 );
		expect( box.width ).toBeGreaterThanOrEqual( 24 );

		await summary.focus();
		await expect( summary ).toBeFocused();
		const focusStyle = await summary.evaluate( ( el ) => ( {
			outlineStyle: window.getComputedStyle( el ).outlineStyle,
			boxShadow: window.getComputedStyle( el ).boxShadow,
		} ) );
		expect( focusStyle.outlineStyle ).not.toBe( 'none' );

		await summary.press( 'Enter' );
		await expect( details ).toHaveAttribute( 'open', '' );
		await expect( details.locator( 'dl.pcb-list' ) ).toBeVisible();

		await summary.press( 'Space' );
		await expect
			.poll( () => details.evaluate( ( el ) => el.open ) )
			.toBe( false );
		await expect( details.locator( 'dl.pcb-list' ) ).toBeHidden();
	} );

	test( 'print CSS shows the body of a collapsed colophon without JavaScript', async ( {
		page,
	} ) => {
		// Disable the print helper so only the ::details-content rule can expand the body.
		await page.addInitScript( () => {
			const originalAdd = window.addEventListener.bind( window );
			window.addEventListener = ( type, ...rest ) => {
				if ( type === 'beforeprint' || type === 'afterprint' ) {
					return undefined;
				}
				return originalAdd( type, ...rest );
			};
			const originalMatch = window.matchMedia.bind( window );
			window.matchMedia = ( query ) => {
				const result = originalMatch( query );
				if ( query === 'print' ) {
					return {
						matches: result.matches,
						media: result.media,
						addEventListener() {},
						removeEventListener() {},
					};
				}
				return result;
			};
		} );

		await page.goto( '/colophon-collapsed-demo/' );
		const supported = await page.evaluate( () =>
			CSS.supports( 'selector(::details-content)' )
		);
		test.skip(
			! supported,
			'This browser build lacks ::details-content; the view script fallback is covered in the next test.'
		);

		const details = page.locator( `${ BLOCK } details.pcb-details` );
		const body = details.locator( 'dl.pcb-list' );
		await expect( body ).toBeHidden();

		await page.emulateMedia( { media: 'print' } );
		await expect( body ).toBeVisible();
		expect( await details.evaluate( ( el ) => el.open ) ).toBe( false );
		await page.emulateMedia( { media: 'screen' } );
		await expect( body ).toBeHidden();
	} );

	test( 'print CSS overrides author colors so text never prints white on white', async ( {
		page,
	} ) => {
		await page.goto( '/colophon-demo/' );
		// Apply author colors the way the editor's color supports save them.
		await page.evaluate( ( selector ) => {
			const block = document.querySelector( selector );
			block.classList.add(
				'has-text-color',
				'has-background',
				'has-white-color',
				'has-black-background-color'
			);
			block.style.color = '#ffffff';
			block.style.backgroundColor = '#000000';
			block
				.querySelectorAll( 'a' )
				.forEach( ( link ) => ( link.style.color = '#ffffff' ) );
		}, BLOCK );

		const read = () =>
			page.evaluate( ( selector ) => {
				const block = document.querySelector( selector );
				const nodes = [ block, ...block.querySelectorAll( '*' ) ];
				return nodes.map( ( node ) => {
					const style = window.getComputedStyle( node );
					return [ style.color, style.backgroundColor ];
				} );
			}, BLOCK );

		const screen = await read();
		expect( screen[ 0 ][ 0 ] ).toBe( 'rgb(255, 255, 255)' );

		await page.emulateMedia( { media: 'print' } );
		for ( const [ color, background ] of await read() ) {
			expect( color ).toBe( 'rgb(0, 0, 0)' );
			expect( background ).toMatch(
				/^(transparent|rgba\(0,\s*0,\s*0,\s*0\))$/
			);
		}
		await page.emulateMedia( { media: 'screen' } );
	} );

	test( 'print helper opens collapsed colophons before printing and restores them after', async ( {
		page,
	} ) => {
		await page.goto( '/colophon-collapsed-demo/' );
		const details = page.locator( `${ BLOCK } details.pcb-details` );
		const summary = details.locator( 'summary.pcb-summary' );
		expect( await details.evaluate( ( el ) => el.open ) ).toBe( false );

		await page.evaluate( () =>
			window.dispatchEvent( new Event( 'beforeprint' ) )
		);
		await expect( details ).toHaveAttribute( 'open', '' );
		await expect( details ).toHaveAttribute( 'data-pcb-print-opened', '1' );

		await page.evaluate( () =>
			window.dispatchEvent( new Event( 'afterprint' ) )
		);
		expect( await details.evaluate( ( el ) => el.open ) ).toBe( false );
		expect( await details.getAttribute( 'data-pcb-print-opened' ) ).toBeNull();

		// A colophon the reader opened stays open after printing.
		await summary.press( 'Enter' );
		await expect( details ).toHaveAttribute( 'open', '' );
		await page.evaluate( () => {
			window.dispatchEvent( new Event( 'beforeprint' ) );
			window.dispatchEvent( new Event( 'afterprint' ) );
		} );
		await expect( details ).toHaveAttribute( 'open', '' );
	} );
} );

test( 'note, credits and column keep the same content at phone width', async ( {
	page,
} ) => {
	await page.setViewportSize( { width: 360, height: 800 } );
	await page.goto( '/colophon-demo/' );
	const block = page.locator( BLOCK ).first();
	const original = await block.innerText();
	for ( const style of [ 'note', 'credits', 'column' ] ) {
		await block.evaluate( ( element, name ) => {
			element.classList.add( 'is-style-imprint-' + name );
		}, style );
		expect( await block.innerText() ).toBe( original );
		expect(
			await block.evaluate(
				( el ) => el.scrollWidth <= el.clientWidth + 1
			)
		).toBe( true );
		if ( style === 'note' ) {
			await expect( block.locator( '.pcb-row' ).first() ).toHaveCSS(
				'display',
				'block'
			);
		}
		if ( style === 'column' ) {
			await expect( block ).toHaveCSS(
				'background-color',
				'rgb(32, 36, 40)'
			);
		}
		await block.evaluate( ( element, name ) => {
			element.classList.remove( 'is-style-imprint-' + name );
		}, style );
	}
} );

test( 'long credit labels fit at 320px with doubled text in both directions', async ( {
	page,
} ) => {
	await page.setViewportSize( { width: 320, height: 800 } );
	for ( const url of [
		'/colophon-demo/',
		'/colophon-rtl-demo/?pcb_test_rtl=1',
	] ) {
		await page.goto( url );
		await page.addStyleTag( {
			content: 'html { font-size: 32px !important; }',
		} );
		const row = page.locator( `${ BLOCK } .pcb-row` ).first();
		const label = row.locator( '.pcb-term' );
		await expect( label ).toBeVisible();
		await label.evaluate( ( el ) => {
			el.textContent = 'LongLabel'.repeat( 12 );
		} );
		await expect( row ).toHaveCSS(
			'direction',
			url.includes( 'rtl' ) ? 'rtl' : 'ltr'
		);
		const overflow = await row.evaluate(
			( el ) => el.scrollWidth - el.clientWidth
		);
		expect( overflow, url ).toBeLessThanOrEqual( 1 );
	}
} );
