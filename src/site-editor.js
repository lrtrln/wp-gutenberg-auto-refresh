import { registerPlugin } from '@wordpress/plugins';
import { PluginSidebar, PluginMoreMenuItem } from '@wordpress/edit-site'; // Changed PluginSidebarMoreMenuItem to PluginMoreMenuItem
import { PanelBody, Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { useState, useEffect } from '@wordpress/element';
import { useSelect } from '@wordpress/data';

const PLUGIN_NAME = 'gutenberg-live-refresh-site';
const PLUGIN_TITLE = __('Live Refresh', 'wp-gutenberg-auto-refresh');

const { ajaxurl, nonce } = glarSettings;

const PluginContent = () => {
    const [isMonitoring, setIsMonitoring] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const { postId, postType } = useSelect(select => {
        const coreSiteEditor = select('core/edit-site');

        if (coreSiteEditor && typeof coreSiteEditor.getEditedPostContext === 'function') {
            const context = coreSiteEditor.getEditedPostContext();
            if (context && context.postId && context.postType) {
                return {
                    postId: context.postId,
                    postType: context.postType,
                };
            }
        }
        return { postId: 0, postType: null };
    }, []);

    if (!['post', 'page'].includes(postType)) {
        return (
            <PanelBody>
                <p>{__('Live Refresh is only available for posts and pages.', 'wp-gutenberg-auto-refresh')}</p>
            </PanelBody>
        );
    }

    useEffect(() => {
        if (!postId) return;
        setIsLoading(true);
        const fetchStatus = async () => {
            try {
                const formData = new URLSearchParams({ action: 'auto_refresh', nonce, postId });
                const res = await fetch(ajaxurl, { method: 'POST', body: formData });
                const data = await res.json();
                setIsMonitoring(data.monitoring || false);
            } catch (e) {
                console.error('[GLAR] Could not get initial button state', e);
            } finally {
                setIsLoading(false);
            }
        };
        fetchStatus();
    }, [postId]);

    const toggleMonitoring = async () => {
        if (!postId) return;
        setIsLoading(true);
        try {
            const formData = new URLSearchParams({ action: 'auto_refresh', nonce, postId, toggle_monitoring: 'true' });
            await fetch(ajaxurl, { method: 'POST', body: formData });
            setIsMonitoring(prev => !prev);
        } catch (e) {
            console.error('[GLAR] Could not toggle monitoring', e);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <PanelBody title={__('Post Refresh', 'wp-gutenberg-auto-refresh')}>
            <p>{__('Automatically reload the post in the public view when you save changes.', 'wp-gutenberg-auto-refresh')}</p>
            <Button isPrimary isBusy={isLoading} onClick={toggleMonitoring} style={{ background: isMonitoring ? '#2271b1' : '#949494', color: '#fff' }}>
                {isMonitoring ? __('Live Refresh ON', 'wp-gutenberg-auto-refresh') : __('Live Refresh OFF', 'wp-gutenberg-auto-refresh')}
            </Button>
        </PanelBody>
    );
};

registerPlugin(PLUGIN_NAME, {
    render: () => (
        <>
            <PluginMoreMenuItem target={PLUGIN_NAME}> // Changed component name
                {PLUGIN_TITLE}
            </PluginMoreMenuItem>
            <PluginSidebar name={PLUGIN_NAME} title={PLUGIN_TITLE}>
                <PluginContent />
            </PluginSidebar>
        </>
    ),
});
