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
    if (!is_singular()) return;

    $post_id = get_the_ID();
    $post = get_post($post_id);
    $monitoring_status = get_post_meta($post_id, '_glar_monitoring_status', true);

    // Only load script if monitoring is active
    if ($monitoring_status === 'on') {
        $plugin_url = plugin_dir_url(__FILE__);
        wp_enqueue_script(
            'glar-front',
            $plugin_url . 'front.js',
            ['jquery', 'heartbeat'],
            '0.6', // version bump
        );

        wp_localize_script('glar-front', 'glarSettings', [
            'postId' => $post_id,
            'lastKnownTime' => strtotime($post->post_modified_gmt),
            'monitoring' => $monitoring_status,
            'interval' => 5 // Pass the desired interval to JS
        ]);
    }
}
add_action('wp_enqueue_scripts', 'glar_enqueue_front_scripts');


// This AJAX endpoint is still used by admin.js to toggle monitoring
function glar_ajax_auto_refresh() {
    check_ajax_referer('glar_nonce', 'nonce');

    $post_id = intval($_POST['postId'] ?? 0);
    $post = get_post($post_id);

    if (!$post) wp_send_json_error('Post not found');
    
    // If a toggle action is requested (from admin.js)
    if (isset($_POST['toggle_monitoring'])) {
        $current_status = get_post_meta($post_id, '_glar_monitoring_status', true);
        $new_status = $current_status === 'on' ? 'off' : 'on';
        update_post_meta($post_id, '_glar_monitoring_status', $new_status);
    }

    $modified = strtotime($post->post_modified_gmt);
    $monitoring_status = get_post_meta($post_id, '_glar_monitoring_status', true);

    // The hash is not used, so it's removed from the response.
    wp_send_json([
        'postModifiedTime' => $modified,
        'monitoring' => $monitoring_status === 'on',
    ]);
}
add_action('wp_ajax_auto_refresh', 'glar_ajax_auto_refresh');


// --- Heartbeat API for Front-end ---

// This function receives data from the front-end with each heartbeat tick
function glar_heartbeat_received($response, $data) {
    if (empty($data['glar_post_id'])) {
        return $response;
    }

    $post_id = intval($data['glar_post_id']);
    $post = get_post($post_id);

    if (!$post) {
        return $response;
    }

    // Check if monitoring is still 'on'
    $monitoring_status = get_post_meta($post_id, '_glar_monitoring_status', true);
    if ($monitoring_status !== 'on') {
        $response['glar_monitoring'] = 'off';
        return $response;
    }

    // Send back the latest modification time
    $response['glar_monitoring'] = 'on';
    $response['glar_postModifiedTime'] = strtotime($post->post_modified_gmt);

    return $response;
}
add_filter('heartbeat_received', 'glar_heartbeat_received', 10, 2);
add_filter('heartbeat_nopriv_received', 'glar_heartbeat_received', 10, 2); // Add this for non-logged-in users
