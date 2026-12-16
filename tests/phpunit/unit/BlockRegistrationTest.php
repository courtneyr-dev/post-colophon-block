<?php
/**
 * Block metadata and registration tests.
 *
 * @package PostColophonBlock\Tests
 */

declare(strict_types=1);

namespace PostColophonBlock\Tests;

use PHPUnit\Framework\TestCase;

final class BlockRegistrationTest extends TestCase {

	/**
	 * @return array<string, mixed>
	 */
	private function block_json(): array {
		$data = json_decode( (string) file_get_contents( dirname( __DIR__, 3 ) . '/build/block.json' ), true );
		$this->assertIsArray( $data );
		return $data;
	}

	public function test_plugin_hooks_registration_on_init(): void {
		$hooks = array_column( \PCB_Test_State::$actions, 'hook' );
		$this->assertContains( 'init', $hooks );
		$this->assertTrue( function_exists( 'trail_imprint_register_block' ) );
		$this->assertSame( '0.2.0', TRAIL_IMPRINT_VERSION );
	}

	public function test_registration_points_at_build_directory(): void {
		\PCB_Test_State::$registered = [];
		trail_imprint_register_block();
		$this->assertCount( 1, \PCB_Test_State::$registered );
		$this->assertSame(
			realpath( dirname( __DIR__, 3 ) . '/build' ),
			realpath( \PCB_Test_State::$registered[0] )
		);
	}

	public function test_block_json_identity_and_assets(): void {
		$meta = $this->block_json();
		$this->assertSame( 3, $meta['apiVersion'] );
		$this->assertSame( 'post-colophon-block/colophon', $meta['name'] );
		$this->assertSame( 'trail-imprint-post-colophon', $meta['textdomain'] );
		$this->assertSame( 'text', $meta['category'] );
		$this->assertArrayNotHasKey( 'parent', $meta );
		$this->assertArrayNotHasKey( 'ancestor', $meta );
		$this->assertArrayNotHasKey( 'render', $meta );
		$this->assertSame( 'file:./view.js', $meta['viewScript'] );
		foreach ( [ 'colophon', 'AI disclosure', 'AIL', 'provenance', 'credits', 'license' ] as $keyword ) {
			$this->assertContains( $keyword, $meta['keywords'] );
		}
	}

	public function test_attribute_enums_and_safe_defaults(): void {
		$attrs  = $this->block_json()['attributes'];
		$levels = [ '', '0', '1', '2', '3', '4', '5', '6' ];

		$this->assertSame( $levels, $attrs['textLevel']['enum'] );
		$this->assertSame( $levels, $attrs['mediaLevel']['enum'] );
		$this->assertSame( '', $attrs['textLevel']['default'], 'Unset text level must not claim AIL 0.' );
		$this->assertSame( '', $attrs['mediaLevel']['default'], 'Unset media level must not claim AIL 0.' );
		$this->assertSame( [ 2, 3, 4 ], $attrs['headingLevel']['enum'] );
		$this->assertSame( 2, $attrs['headingLevel']['default'] );
		// The editor fills a translated heading at insert; an English default would be saved untranslated.
		$this->assertSame( '', $attrs['heading']['default'] );
		// save() reads labels from this attribute instead of calling __(), so locale changes can't break validation.
		$this->assertSame( 'object', $attrs['labels']['type'] );
		$this->assertSame( [], $attrs['labels']['default'] );
		$this->assertSame(
			[ '', 'cc-by-4.0', 'cc-by-sa-4.0', 'cc-by-nc-4.0', 'cc-by-nd-4.0', 'cc0-1.0', 'all-rights-reserved', 'custom' ],
			$attrs['license']['enum']
		);
		$this->assertFalse( $attrs['linkScale']['default'], 'Credit link must be opt-in (guideline 10).' );
		$this->assertFalse( $attrs['collapsible']['default'] );
		$this->assertFalse( $attrs['startOpen']['default'] );
	}

	public function test_example_and_supports(): void {
		$meta = $this->block_json();
		$this->assertNotEmpty( $meta['example']['attributes']['textLevel'] );
		$this->assertNotEmpty( $meta['example']['attributes']['processNote'] );
		$this->assertTrue( $meta['supports']['anchor'] );
		$this->assertSame( [ 'wide' ], $meta['supports']['align'] );
		$this->assertTrue( $meta['supports']['color']['link'] );
		$this->assertFalse( $meta['supports']['html'] );
	}
}
