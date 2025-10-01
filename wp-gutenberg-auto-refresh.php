<?php
/**
 * Plugin Name: Gutenberg Live Refresh
 * Description: Reload front automatically when a post is saved from Gutenberg.
 * Version: 1.2.0
 * Requires at least: 6.0
 * Requires PHP: 7.4
 * Author: lrtrln
 * Author URI: https://lrtrln.fr
 * License: GPL v3
 * Text Domain: wp-gutenberg-auto-refresh
 * Domain Path: /languages
 */

defined('ABSPATH') or die();

foreach (glob(__DIR__ . '/inc/*.php') as $file) {
    require_once $file;
}

// Register the deactivation hook.
// This must be done from the main plugin file.
register_deactivation_hook(
    __FILE__, 
    ['GutenbergLiveRefresh\Plugin', 
    'deactivate'
]);

// Instantiate the main plugin class.
new GutenbergLiveRefresh\Plugin(__FILE__);