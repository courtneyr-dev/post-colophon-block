<?php
/**
 * PHPUnit bootstrap with the few WordPress functions the plugin file calls.
 *
 * @package PostColophonBlock\Tests
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', __DIR__ . '/../../' );
}

require_once dirname( __DIR__, 2 ) . '/vendor/autoload.php';

/**
 * Records WordPress calls made while loading the plugin.
 */
final class PCB_Test_State {
	/** @var array<int, array{hook: string, callback: callable, priority: int}> */
	public static array $actions = [];
	/** @var array<int, string> */
	public static array $registered = [];

	public static function reset(): void {
		self::$actions    = [];
		self::$registered = [];
	}
}

function plugin_dir_path( string $file ): string {
	return rtrim( dirname( $file ), '/' ) . '/';
}

function add_action( string $hook_name, callable $callback, int $priority = 10, int $accepted_args = 1 ): bool {
	unset( $accepted_args );
	PCB_Test_State::$actions[] = [
		'hook'     => $hook_name,
		'callback' => $callback,
		'priority' => $priority,
	];
	return true;
}

/**
 * @param string|object        $block_type Block directory path or object.
 * @param array<string, mixed> $args       Registration arguments.
 */
function register_block_type( $block_type, array $args = [] ): bool {
	unset( $args );
	PCB_Test_State::$registered[] = is_string( $block_type ) ? $block_type : get_class( $block_type );
	return true;
}

require_once dirname( __DIR__, 2 ) . '/trail-imprint-post-colophon.php';
