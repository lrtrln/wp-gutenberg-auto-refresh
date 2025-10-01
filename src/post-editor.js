import { registerPlugin } from '@wordpress/plugins';
import { PluginSidebar, PluginSidebarMoreMenuItem } from '@wordpress/edit-post';
import { PanelBody, Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { useState, useEffect } from '@wordpress/element';
import { useSelect } from '@wordpress/data';

const PLUGIN_NAME = 'gutenberg-live-refresh';
const PLUGIN_TITLE = __('Live Refresh', 'wp-gutenberg-auto-refresh');

const { ajaxurl, nonce } = glarSettings;

const PluginContent = () => {
    const [isMonitoring, setIsMonitoring] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const { postId, postType } = useSelect(select => {
        console.log('[GLAR DEBUG] Running useSelect...');
        const coreEditor = select('core/editor');
        const coreSiteEditor = select('core/edit-site');

        console.log('[GLAR DEBUG] core/editor store:', coreEditor);
        console.log('[GLAR DEBUG] core/edit-site store:', coreSiteEditor);

        // Defensively check for classic editor context and that methods exist.
        if (coreEditor && typeof coreEditor.getCurrentPostId === 'function' && typeof coreEditor.getEditedPostAttribute === 'function') {
            return {
                postId: coreEditor.getCurrentPostId(), // CORRECTED: Was getEditedPostId
                postType: coreEditor.getEditedPostAttribute('type'),
            };
        }

        if (coreSiteEditor && typeof coreSiteEditor.getEditedPostType === 'function') {
            const type = coreSiteEditor.getEditedPostType();
            console.log('[GLAR DEBUG] In core/edit-site context. Post type is:', type);
            return {
                postId: coreSiteEditor.getEditedPostId(),
                postType: type,
            };
        }

        console.log('[GLAR DEBUG] No valid editor context found.');
        return { postId: 0, postType: null };
    }, []);

    // Only render the panel for supported post types.
    if (!['post', 'page'].includes(postType)) {
        return (
            <PanelBody>
                <p>{__('Live Refresh is only available for posts and pages.', 'wp-gutenberg-auto-refresh')}</p>
            </PanelBody>
        );
    }

    // Fetch initial status when the component mounts or when postId changes.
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
            <p>
                {__('Automatically reload the post in the public view when you save changes.', 'wp-gutenberg-auto-refresh')}
            </p>
            <Button
                isPrimary
                isBusy={isLoading}
                onClick={toggleMonitoring}
                style={{ background: isMonitoring ? '#2271b1' : '#949494', color: '#fff' }}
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