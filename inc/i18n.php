<?php

namespace GutenbergLiveRefresh;

/**
 * Handles plugin internationalization.
 */
class i18n {

    /**
     * The plugin's text domain.
     *
     * @var string
     */
    private $text_domain;

    /**
     * The path to the languages directory.
     *
     * @var string
     */
    private $domain_path;

    /**
     * Constructor.
     *
     * @param string $text_domain The plugin's text domain.
     * @param string $plugin_path The path to the main plugin file.
     */
    public function __construct($text_domain, $plugin_path) {
        $this->text_domain = $text_domain;
        $this->domain_path = dirname(plugin_basename($plugin_path)) . '/languages';
    }

    /**
     * Loads the plugin text domain.
     */
    public function load_textdomain() {
        load_plugin_textdomain($this->text_domain, false, $this->domain_path);
    }
}
