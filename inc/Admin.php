<?php

namespace GutenbergLiveRefresh;

class Admin {
    private $text_domain;

    public function __construct($text_domain) {
        $this->text_domain = $text_domain;
        add_action('admin_menu', [$this, 'add_settings_page']);
        add_action('admin_init', [$this, 'register_settings']);
    }

    public function add_settings_page() {
        add_options_page(
            __('Live Refresh Settings', $this->text_domain),
            __('Live Refresh', $this->text_domain),
            'manage_options',
            'glar-settings',
            [$this, 'render_settings_page']
        );
    }

    public function register_settings() {
        register_setting('glar-settings-group', 'glar_global_monitoring_status');
    }

    public function render_settings_page() {
        ?>
        <div class="wrap">
            <h1><?php echo esc_html(get_admin_page_title()); ?></h1>
            <form action="options.php" method="post">
                <?php
                settings_fields('glar-settings-group');
                $status = get_option('glar_global_monitoring_status', 'off');
                ?>
                <table class="form-table">
                    <tr valign="top">
                        <th scope="row"><?php _e('Global Live Refresh', $this->text_domain); ?></th>
                        <td>
                            <label>
                                <input type="radio" name="glar_global_monitoring_status" value="on" <?php checked($status, 'on'); ?>>
                                <?php _e('On', $this->text_domain); ?>
                            </label>
                            <br>
                            <label>
                                <input type="radio" name="glar_global_monitoring_status" value="off" <?php checked($status, 'off'); ?>>
                                <?php _e('Off', $this->text_domain); ?>
                            </label>
                            <p class="description">
                                <?php _e('Enable or disable auto-refresh globally for all posts and pages.', $this->text_domain); ?>
                            </p>
                        </td>
                    </tr>
                </table>
                <?php submit_button(); ?>
            </form>
        </div>
        <?php
    }
}
