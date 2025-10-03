<?php

namespace GutenbergLiveRefresh;

/**
 * Main plugin class.
 */
class Plugin {

    /**
     * The plugin's text domain.
     *
     * @var string
     */
    private $text_domain = 'wp-gutenberg-auto-refresh';

    /**
     * The path to the main plugin file.
     *
     * @var string
     */
    private $plugin_path;

    /**
     * Constructor.
     *
     * @param string $plugin_path The path to the main plugin file.
     */
    public function __construct($plugin_path) {
        $this->plugin_path = $plugin_path;

        $i18n = new i18n($this->text_domain, $this->plugin_path);
        $assets = new Assets($this->text_domain, $this->plugin_path);
        $heartbeat = new Heartbeat();
        new Admin($this->text_domain);

        // Register hooks
        add_action('plugins_loaded', [$i18n, 'load_textdomain']);
        add_action('admin_enqueue_scripts', [$assets, 'enqueue_admin_scripts']);
        add_action('wp_enqueue_scripts', [$assets, 'enqueue_front_scripts']);
        add_action('wp_ajax_auto_refresh', [$heartbeat, 'ajax_auto_refresh']);
        add_action('wp_ajax_glar_check_post', [$heartbeat, 'check_post_status']);
        add_action('wp_ajax_nopriv_glar_check_post', [$heartbeat, 'check_post_status']);
    }

    /**
     * Clean up post meta on deactivation.
     */
    public static function deactivate() {
        global $wpdb;
        $wpdb->delete($wpdb->postmeta, ['meta_key' => '_glar_monitoring_status']);
    }
}
