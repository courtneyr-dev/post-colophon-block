<?php
/**
 * Plugin Name:       Post Colophon Block
 * Plugin URI:        https://github.com/courtneyr-dev/post-colophon-block
 * Description:       A per-post colophon block that records how a post was made: AI involvement for text and media, tools, sources, and license, saved as static HTML.
 * Version:           0.1.0
 * Requires at least: 6.7
 * Requires PHP:      8.2
 * Author:            Courtney Robertson
 * Author URI:        https://courtneyr.dev
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       post-colophon-block
 *
 * @package PostColophonBlock
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'PCB_VERSION', '0.1.0' );
define( 'PCB_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );

/**
 * Registers the Post Colophon block from compiled metadata.
 */
function pcb_register_block(): void {
	$block_dir = PCB_PLUGIN_DIR . 'build';
	if ( ! file_exists( $block_dir . '/block.json' ) ) {
		return;
	}

	register_block_type( $block_dir );
}
add_action( 'init', 'pcb_register_block' );
