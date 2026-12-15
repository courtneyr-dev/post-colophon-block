<?php
/**
 * Seeds demo posts for Trail Imprint – Post Colophon.
 *
 * Runs inside WordPress Playground blueprints or WP-CLI `eval-file`. The saved
 * markup below was produced by the block's own save() function.
 *
 * @package PostColophonBlock
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! function_exists( 'pcb_demo_attributes' ) ) {
	/**
	 * Returns demo block attributes keyed by post slug.
	 *
	 * @return array<string, array<string, mixed>>
	 */
	function pcb_demo_attributes(): array {
		return [
			'colophon-demo'           => [
				'instanceId'     => 'demo-1',
				'hasInitialized' => true,
				'heading'        => 'How this post was made',
				'textLevel'      => '2',
				'mediaLevel'     => '4',
				'mediaNote'      => 'Header image made in Midjourney from my pencil sketch.',
				'sourcesNote'    => 'Drafted in iA Writer. Survey figures come from the <a href="#data-sources">data sources section</a>.',
				'license'        => 'cc-by-4.0',
				'processNote'    => 'I wrote the draft. An AI suggested two paragraphs on caching, which I rewrote and fact-checked before publishing.',
				'linkScale'      => true,
			],
			'colophon-collapsed-demo' => [
				'instanceId'     => 'collapsed-1',
				'hasInitialized' => true,
				'heading'        => 'How this post was made',
				'textLevel'      => '1',
				'collapsible'    => true,
				'license'        => 'custom',
				'licenseCustom'  => 'Quote freely with a link back.',
				'processNote'    => 'An AI proofread the final draft. I accepted 6 of its 11 suggestions.',
			],
			'colophon-rtl-demo'       => [
				'instanceId'     => 'rtl-1',
				'hasInitialized' => true,
				'heading'        => 'كيف كُتب هذا المقال',
				'textLevel'      => '0',
				'license'        => 'cc-by-sa-4.0',
				'processNote'    => 'كتبتُ هذا المقال بنفسي دون أي مساعدة من الذكاء الاصطناعي.',
			],
			'colophon-unset-demo'     => [
				'instanceId'     => 'unset-1',
				'hasInitialized' => true,
				'heading'        => 'How this post was made',
				'sourcesNote'    => 'A notebook and a library copy of the style guide.',
				'processNote'    => 'I wrote this post on a train with a pencil.',
			],
		];
	}
}

if ( ! function_exists( 'pcb_seed_demo_posts' ) ) {
	/**
	 * Creates or updates the demo posts.
	 *
	 * @return array<string, int> Map of post slug to post ID.
	 */
	function pcb_seed_demo_posts(): array {
		$encode_attrs = static function ( array $attrs ): string {
			if ( function_exists( 'serialize_block_attributes' ) ) {
				return serialize_block_attributes( $attrs );
			}

			return (string) wp_json_encode( $attrs, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES );
		};

		$markup = [
			'colophon-demo'           => '<section class="wp-block-post-colophon-block-colophon pcb" aria-labelledby="pcb-demo-1-heading" data-ail-text="2" data-ail-media="4"><h2 id="pcb-demo-1-heading" class="pcb-heading">How this post was made</h2><dl class="pcb-list"><div class="pcb-row pcb-row--text"><dt class="pcb-term">Text</dt><dd class="pcb-desc"><span class="pcb-level">AI Influence Level (AIL) 2: Human created, major AI augmentation</span></dd></div><div class="pcb-row pcb-row--media"><dt class="pcb-term">Images and media</dt><dd class="pcb-desc"><span class="pcb-level">AIL 4: AI created, human basic idea</span>. <span class="pcb-media-note">Header image made in Midjourney from my pencil sketch.</span></dd></div><div class="pcb-row pcb-row--sources"><dt class="pcb-term">Tools and sources</dt><dd class="pcb-desc">Drafted in iA Writer. Survey figures come from the <a href="#data-sources">data sources section</a>.</dd></div><div class="pcb-row pcb-row--license"><dt class="pcb-term">License</dt><dd class="pcb-desc"><a href="https://creativecommons.org/licenses/by/4.0/" rel="license">CC BY 4.0</a></dd></div></dl><p class="pcb-note">I wrote the draft. An AI suggested two paragraphs on caching, which I rewrote and fact-checked before publishing.</p><p class="pcb-scale"><a href="https://danielmiessler.com/blog/ai-influence-level-ail">About the AI Influence Level scale</a></p></section>',
			'colophon-collapsed-demo' => '<section class="wp-block-post-colophon-block-colophon pcb pcb--collapsible" aria-labelledby="pcb-collapsed-1-heading" data-ail-text="1"><h2 id="pcb-collapsed-1-heading" class="pcb-heading">How this post was made</h2><details class="pcb-details"><summary class="pcb-summary">Show details<span class="pcb-summary-hint"> <span aria-hidden="true">· </span>Text AIL 1</span></summary><div class="pcb-body"><dl class="pcb-list"><div class="pcb-row pcb-row--text"><dt class="pcb-term">Text</dt><dd class="pcb-desc"><span class="pcb-level">AI Influence Level (AIL) 1: Human created, minor AI assistance</span></dd></div><div class="pcb-row pcb-row--license"><dt class="pcb-term">License</dt><dd class="pcb-desc"><span class="pcb-license-custom">Quote freely with a link back.</span></dd></div></dl><p class="pcb-note">An AI proofread the final draft. I accepted 6 of its 11 suggestions.</p></div></details></section>',
			'colophon-rtl-demo'       => '<section class="wp-block-post-colophon-block-colophon pcb" aria-labelledby="pcb-rtl-1-heading" data-ail-text="0"><h2 id="pcb-rtl-1-heading" class="pcb-heading">كيف كُتب هذا المقال</h2><dl class="pcb-list"><div class="pcb-row pcb-row--text"><dt class="pcb-term">Text</dt><dd class="pcb-desc"><span class="pcb-level">AI Influence Level (AIL) 0: Human created, no AI involved</span></dd></div><div class="pcb-row pcb-row--license"><dt class="pcb-term">License</dt><dd class="pcb-desc"><a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="license">CC BY-SA 4.0</a></dd></div></dl><p class="pcb-note">كتبتُ هذا المقال بنفسي دون أي مساعدة من الذكاء الاصطناعي.</p></section>',
			'colophon-unset-demo'     => '<section class="wp-block-post-colophon-block-colophon pcb" aria-labelledby="pcb-unset-1-heading"><h2 id="pcb-unset-1-heading" class="pcb-heading">How this post was made</h2><dl class="pcb-list"><div class="pcb-row pcb-row--sources"><dt class="pcb-term">Tools and sources</dt><dd class="pcb-desc">A notebook and a library copy of the style guide.</dd></div></dl><p class="pcb-note">I wrote this post on a train with a pencil.</p></section>',
		];

		$intro = [
			'colophon-demo'           => [
				'title' => 'Post Colophon Demo',
				'body'  => '<!-- wp:paragraph --><p>This sample post ends with a colophon that reports AI involvement for the text and the header image separately.</p><!-- /wp:paragraph -->'
					. '<!-- wp:heading --><h2 class="wp-block-heading" id="data-sources">Data sources</h2><!-- /wp:heading -->'
					. '<!-- wp:paragraph --><p>The colophon stays readable as plain HTML if the plugin is deactivated.</p><!-- /wp:paragraph -->',
			],
			'colophon-collapsed-demo' => [
				'title' => 'Post Colophon Collapsed Demo',
				'body'  => '<!-- wp:paragraph --><p>Readers can open and close this colophon. It starts closed.</p><!-- /wp:paragraph -->',
			],
			'colophon-rtl-demo'       => [
				'title' => 'تجربة بيان إعداد المقال',
				'body'  => '<!-- wp:paragraph --><p>يعرض هذا المثال بيان إعداد المقال من اليمين إلى اليسار.</p><!-- /wp:paragraph -->',
			],
			'colophon-unset-demo'     => [
				'title' => 'Post Colophon Without Levels Demo',
				'body'  => '<!-- wp:paragraph --><p>This colophon sets no AI level, so it shows no level at all.</p><!-- /wp:paragraph -->',
			],
		];

		$ids = [];
		foreach ( pcb_demo_attributes() as $slug => $attrs ) {
			$content = $intro[ $slug ]['body']
				. '<!-- wp:post-colophon-block/colophon ' . $encode_attrs( $attrs ) . ' -->'
				. $markup[ $slug ]
				. '<!-- /wp:post-colophon-block/colophon -->';

			$existing = get_page_by_path( $slug, OBJECT, 'post' );
			$postarr  = [
				'post_type'    => 'post',
				'post_status'  => 'publish',
				'post_name'    => $slug,
				'post_title'   => wp_slash( $intro[ $slug ]['title'] ),
				'post_content' => wp_slash( $content ),
			];

			if ( $existing instanceof WP_Post ) {
				$postarr['ID'] = $existing->ID;
				$post_id       = wp_update_post( $postarr );
			} else {
				$post_id = wp_insert_post( $postarr );
			}

			if ( is_int( $post_id ) && $post_id > 0 ) {
				$ids[ $slug ] = $post_id;
			}
		}

		global $wp_rewrite;
		if ( $wp_rewrite instanceof WP_Rewrite && '/%postname%/' !== get_option( 'permalink_structure' ) ) {
			$wp_rewrite->set_permalink_structure( '/%postname%/' );
			$wp_rewrite->flush_rules();
		}

		return $ids;
	}
}
