<?php

namespace GutenbergLiveRefresh;

/**
 * Handles Heartbeat and AJAX functionality.
 */
class Heartbeat {

    /**
     * Handles the AJAX request for toggling monitoring and fetching status.
     */
    public function ajax_auto_refresh() {
        check_ajax_referer('glar_nonce', 'nonce');

        $post_id = intval($_POST['postId'] ?? 0);
        if (!$post_id || !current_user_can('edit_post', $post_id)) {
            wp_send_json_error('Invalid post or permissions.');
        }

        $post = get_post($post_id);
        if (!$post) wp_send_json_error('Post not found');

        if (isset($_POST['toggle_monitoring'])) {
            $current_status = get_post_meta($post_id, '_glar_monitoring_status', true);
            $new_status = $current_status === 'on' ? 'off' : 'on';
            update_post_meta($post_id, '_glar_monitoring_status', $new_status);
        }

        $modified = strtotime($post->post_modified_gmt);
        $monitoring_status = get_post_meta($post_id, '_glar_monitoring_status', true);

        wp_send_json([
            'postModifiedTime' => $modified,
            'monitoring'       => $monitoring_status === 'on',
        ]);
    }

    /**
     * Modifies the Heartbeat response to include post status.
     *
     * @param array $response The Heartbeat response.
     * @param array $data     The data received from the client.
     * @return array The modified response.
     */
    public function heartbeat_received($response, $data) {
        if (empty($data['glar_post_id'])) {
            return $response;
        }

        $post_id = intval($data['glar_post_id']);
        $post = get_post($post_id);

        if (!$post) return $response;

        $monitoring_status = get_post_meta($post_id, '_glar_monitoring_status', true);
        if ($monitoring_status !== 'on') {
            $response['glar_monitoring'] = 'off';
            return $response;
        }

        $response['glar_monitoring'] = 'on';
        $response['glar_postModifiedTime'] = strtotime($post->post_modified_gmt);

        return $response;
    }
}
