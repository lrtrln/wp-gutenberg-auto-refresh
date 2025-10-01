<?php

namespace GutenbergLiveRefresh;

use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;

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
     * Helper: Collect files recursively with extension and subpath filter
     *
     * @param string $base_dir The base directory to scan.
     * @param array $allowed_exts Array of allowed file extensions.
     * @param string $subpath_filter Subpath filter for files.
     * @return array An array of file paths and their modification times.
     */
    private function collect_files($base_dir, $allowed_exts = array(), $subpath_filter = '') {
        $results = array();
        if (!is_dir($base_dir)) return $results;

        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($base_dir, RecursiveDirectoryIterator::SKIP_DOTS),
            RecursiveIteratorIterator::SELF_FIRST
        );

        foreach ($iterator as $file) {
            if ($file->isFile()) {
                $path = $file->getPathname();
                $ext = pathinfo($path, PATHINFO_EXTENSION);

                if ((empty($allowed_exts) || in_array($ext, $allowed_exts)) &&
                    (empty($subpath_filter) || str_contains(wp_normalize_path($path), $subpath_filter))) {
                    $results[$path] = filemtime($path);
                }
            }
        }
        return $results;
    }

    /**
     * Gets a hash of monitored theme and plugin files.
     *
     * @return array An array containing 'hash', 'changedFile', and 'postModifiedTime'.
     */
    private function get_theme_files_hash() {
        // --- Monitor theme and selected plugin files ---
        $allowed_exts = array('php', 'js', 'css'); // Default extensions to monitor
        
        // For now, we'll hardcode monitoring only the current theme.
        // In a future version, this could be configurable via a settings page.
        $monitor_plugins = false; // Not monitoring plugins for now

        $hashes = array();

        // Theme files
        $theme_path = get_template_directory(); // Get current theme directory
        $hashes += $this->collect_files($theme_path, $allowed_exts);

        // Compare with old hashes
        $changedFile = '';
        $oldHashes = get_transient('glar_theme_files_hashes'); // Use transient for temporary storage
        if (false === $oldHashes) {
            $oldHashes = array();
        }

        foreach ($hashes as $filename => $hash) {
            if (!isset($oldHashes[$filename]) || $oldHashes[$filename] !== $hash) {
                $changedFile = $filename;
                break;
            }
        }

        set_transient('glar_theme_files_hashes', $hashes, MINUTE_IN_SECONDS * 10); // Store for 10 minutes

        return array(
            'hash' => md5(implode('', $hashes)), // Hash of all file modification times
            'changedFile' => $changedFile,
            'postModifiedTime' => get_option('glar_post_modified_time', 0), // Our plugin's post modified time
        );
    }

    /**
     * Custom AJAX action to check post status for the Web Worker.
     */
    public function check_post_status() {
        if (!isset($_POST['nonce']) || !wp_verify_nonce($_POST['nonce'], 'glar_nonce')) {
            wp_send_json_error('Nonce verification failed.');
        }

        $post_id = intval($_POST['postId'] ?? 0);
        if (!$post_id) {
            wp_send_json_error('Post ID missing.');
        }

        $post = get_post($post_id);
        if (!$post) {
            wp_send_json_error('Post not found.');
        }

        // Get file change information
        $file_change_info = $this->get_theme_files_hash();

        // Our plugin's post modified time
        $our_post_modified_time = get_option('glar_post_modified_time', 0);

        // Update our post modified time if the actual post was saved
        $actual_post_modified_time = strtotime($post->post_modified_gmt);
        if ($actual_post_modified_time > $our_post_modified_time) {
            update_option('glar_post_modified_time', $actual_post_modified_time);
            $our_post_modified_time = $actual_post_modified_time;
        }

        $monitoring_status = get_post_meta($post_id, '_glar_monitoring_status', true);

        $response = [
            'success' => true,
            'data' => [
                'glar_monitoring'    => $monitoring_status === 'on',
                'glar_postModifiedTime' => $our_post_modified_time,
                'glar_fileHash'      => $file_change_info['hash'],
                'glar_changedFile'   => $file_change_info['changedFile'],
            ]
        ];
        echo json_encode($response);
        die();
    }

    /**
     * Updates our custom post modified time option when a post is saved.
     *
     * @param int $post_id The post ID.
     */
    public function save_post_hook($post_id) {
        // Only update for actual posts/pages, not revisions, autosaves, etc.
        if (wp_is_post_revision($post_id) || wp_is_post_autosave($post_id)) {
            return;
        }
        $post_type = get_post_type($post_id);
        if (!in_array($post_type, ['post', 'page'])) { // Only track for post and page
            return;
        }
        update_option('glar_post_modified_time', time());
    }

    /**
     * Deletes the stored file hashes on plugin deactivation.
     */
    public static function delete_file_hashes() {
        delete_transient('glar_theme_files_hashes');
        delete_option('glar_post_modified_time');
    }
}