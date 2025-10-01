<?php

namespace GutenbergLiveRefresh;

/**
 * Handles script and style enqueueing.
 */
class Assets {

    /**
     * The plugin's text domain.
     *
     * @var string
     */
    private $text_domain;

    /**
     * The path to the main plugin file.
     *
     * @var string
     */
    private $plugin_path;

    /**
     * Constructor.
     *
     * @param string $text_domain The plugin's text domain.
     * @param string $plugin_path The path to the main plugin file.
     */
    public function __construct($text_domain, $plugin_path) {
        $this->text_domain = $text_domain;
        $this->plugin_path = $plugin_path;
    }

    /**
     * Enqueues scripts for the admin editor.
     *
     * @param string $hook The current admin page hook.
     */
    public function enqueue_admin_scripts($hook) {
        if (!current_user_can('edit_posts')) return;

        if (in_array($hook, ['post.php', 'post-new.php'])) {
            $handle = 'glar-post-editor';
            $script_path = 'build/post-editor.js';
            $asset_file_path = plugin_dir_path($this->plugin_path) . 'build/post-editor.asset.php';
        } elseif ($hook === 'site-editor.php') {
            $handle = 'glar-site-editor';
            $script_path = 'build/site-editor.js';
            $asset_file_path = plugin_dir_path($this->plugin_path) . 'build/site-editor.asset.php';
        } else {
            return;
        }

        if (!file_exists($asset_file_path)) return;

        $asset_file = include($asset_file_path);

        wp_enqueue_script(
            $handle,
            plugin_dir_url($this->plugin_path) . $script_path,
            $asset_file['dependencies'],
            $asset_file['version'],
            true
        );

        wp_set_script_translations($handle, $this->text_domain, plugin_dir_path($this->plugin_path) . 'languages');

        wp_localize_script($handle, 'glarSettings', [
            'ajaxurl' => admin_url('admin-ajax.php'),
            'nonce'   => wp_create_nonce('glar_nonce'),
            // Post ID is now fetched from the data store in JS, so we don't pass it here anymore.
        ]);
    }

    /**
     * Enqueues scripts for the front-end.
     */
    public function enqueue_front_scripts() {
        if (!is_singular()) return;

        $post_id = get_the_ID();
        $monitoring_status = get_post_meta($post_id, '_glar_monitoring_status', true);

        if ($monitoring_status === 'on') {
            $post = get_post($post_id);
            wp_enqueue_script(
                'glar-front',
                plugin_dir_url($this->plugin_path) . 'front.js',
                [], // No direct dependencies for front.js anymore
                '0.7', // version bump
                true
            );

            wp_localize_script('glar-front', 'glarSettings', [
                'postId'        => $post_id,
                'lastKnownTime' => strtotime($post->post_modified_gmt),
                'monitoring'    => $monitoring_status,
                'interval'      => 5,
                'ajaxurl'       => admin_url('admin-ajax.php'),
                'nonce'         => wp_create_nonce('glar_nonce'),
                'heartbeatNonce'=> wp_create_nonce('heartbeat-nonce'), // Pass Heartbeat API's nonce
                'plugin_url'    => plugin_dir_url($this->plugin_path),
            ]);
        }
    }
}
