<?php
/**
 * Plugin Name:       Trail Imprint – Post Colophon
 * Plugin URI:        https://github.com/courtneyr-dev/post-colophon-block
 * Description:       A per-post colophon block that records how a post was made: AI involvement for text and media, tools, sources, and license, saved as static HTML.
 * Version:           0.2.0
 * Requires at least: 6.7
 * Requires PHP:      8.2
 * Author:            Courtney Robertson
 * Author URI:        https://courtneyr.dev
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       trail-imprint-post-colophon
 *
 * @package PostColophonBlock
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'TRAIL_IMPRINT_VERSION', '0.2.0' );
define( 'TRAIL_IMPRINT_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );

/**
 * Registers the Post Colophon block from compiled metadata.
 */
function trail_imprint_register_block(): void {
	if ( function_exists( 'pcb_register_block' ) ) {
		return;
	}

	$block_dir = TRAIL_IMPRINT_PLUGIN_DIR . 'build';
	if ( ! file_exists( $block_dir . '/block.json' ) ) {
		return;
	}

	register_block_type( $block_dir );
}
add_action( 'init', 'trail_imprint_register_block' );
