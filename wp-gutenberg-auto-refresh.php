<?php
/**
 * Plugin Name: Gutenberg Live Refresh (Dev)
 * Description: Reload front automatically when a post is saved from Gutenberg.
 * Version: 0.1
 * Author: Prototype
 */

defined('ABSPATH') or die();

function glar_enqueue_admin_scripts($hook) {
    if (!current_user_can('edit_posts')) return;

    // Limiter aux pages de post/new post (Gutenberg)
    if (!in_array($hook, ['post.php', 'post-new.php'])) return;

    $plugin_url = plugin_dir_url(__FILE__);
    wp_enqueue_script(
        'glar-admin',
        $plugin_url . 'admin.js',
        [],
        '0.1',
        true
    );
    wp_localize_script('glar-admin', 'glarSettings', [
        'ajaxurl' => admin_url('admin-ajax.php'),
        'nonce' => wp_create_nonce('glar_nonce'),
        'postId' => get_the_ID(),
    ]);
}
add_action('admin_enqueue_scripts', 'glar_enqueue_admin_scripts');

function glar_enqueue_front_scripts() {
    if (!is_singular()) return; // ou d'autres conditions si nécessaire

    $plugin_url = plugin_dir_url(__FILE__);
    wp_enqueue_script(
        'glar-front',
        $plugin_url . 'front.js',
        [],
        '0.1',
        true
    );
    wp_localize_script('glar-front', 'glarSettings', [
        'ajaxurl' => admin_url('admin-ajax.php'),
        'nonce' => wp_create_nonce('glar_nonce'),
        'postId' => get_the_ID(),
    ]);
}
add_action('wp_enqueue_scripts', 'glar_enqueue_front_scripts');


// AJAX endpoint
function glar_ajax_auto_refresh() {
    check_ajax_referer('glar_nonce', 'nonce');

    $post_id = intval($_POST['postId'] ?? 0);
    $post = get_post($post_id);

    if (!$post) wp_send_json_error('Post not found');
    
    // Si une action de mise à jour est demandée (depuis admin.js)
    if (isset($_POST['toggle_monitoring'])) {
        $current_status = get_post_meta($post_id, '_glar_monitoring_status', true);
        $new_status = $current_status === 'on' ? 'off' : 'on';
        update_post_meta($post_id, '_glar_monitoring_status', $new_status);
    }

    $modified = strtotime($post->post_modified_gmt);
    $hash = md5($post->post_content . $post->post_title);
    $monitoring_status = get_post_meta($post_id, '_glar_monitoring_status', true);

    wp_send_json([
        'postModifiedTime' => $modified,
        'hash' => $hash,
        'monitoring' => $monitoring_status === 'on',
    ]);
}
add_action('wp_ajax_auto_refresh', 'glar_ajax_auto_refresh');
