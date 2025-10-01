import { registerPlugin } from '@wordpress/plugins';
import { PluginSidebar, PluginSidebarMoreMenuItem } from '@wordpress/edit-post';
import { PanelBody, Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { useState, useEffect } from '@wordpress/element';

const PLUGIN_NAME = 'gutenberg-live-refresh';
const PLUGIN_TITLE = __('Live Refresh', 'wp-gutenberg-auto-refresh');

// glarSettings is localized from PHP
const { ajaxurl, nonce, postId } = glarSettings;

const PluginContent = () => {
    const [isMonitoring, setIsMonitoring] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    // Fetch initial status when the component mounts
    useEffect(() => {
        const fetchStatus = async () => {
            try {
                const formData = new URLSearchParams({ action: 'auto_refresh', nonce, postId });
                const res = await fetch(ajaxurl, { method: 'POST', body: formData });
                const data = await res.json();
                if (data.monitoring) {
                    setIsMonitoring(true);
                }
            } catch (e) {
                console.error('[GLAR] Could not get initial button state', e);
            } finally {
                setIsLoading(false);
            }
        };
        fetchStatus();
    }, []); // Empty dependency array means this runs once on mount

    // Toggle monitoring status
    const toggleMonitoring = async () => {
        setIsLoading(true);
        try {
            const formData = new URLSearchParams({ action: 'auto_refresh', nonce, postId, toggle_monitoring: 'true' });
            await fetch(ajaxurl, { method: 'POST', body: formData });
            setIsMonitoring(prev => !prev); // Toggle the state
        } catch (e) {
            console.error('[GLAR] Could not toggle monitoring', e);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <PanelBody title={__('Post Refresh', 'wp-gutenberg-auto-refresh')}>
            <p>
                {__('Automatically reload the post in the public view when you save changes.', 'wp-gutenberg-auto-refresh')}
            </p>
            <Button
                isPrimary
                isBusy={isLoading}
                onClick={toggleMonitoring}
                style={{ background: isMonitoring ? '#0a0' : '#aaa', color: '#fff' }}
            >
                {isMonitoring 
                    ? __('Live Refresh ON', 'wp-gutenberg-auto-refresh') 
                    : __('Live Refresh OFF', 'wp-gutenberg-auto-refresh')
                }
            </Button>
        </PanelBody>
    );
};

registerPlugin(PLUGIN_NAME, {
    render: () => (
        <>
            <PluginSidebarMoreMenuItem target={PLUGIN_NAME}>
                {PLUGIN_TITLE}
            </PluginSidebarMoreMenuItem>
            <PluginSidebar name={PLUGIN_NAME} title={PLUGIN_TITLE}>
                <PluginContent />
            </PluginSidebar>
        </>
    ),
});