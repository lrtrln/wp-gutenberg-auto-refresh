// Front-end automatic reload using WordPress Heartbeat API
(function($) {
    if (window.self !== window.top) return;

    const { postId, lastKnownTime, monitoring, interval } = glarSettings;

    if (monitoring !== 'on') return;

    // Set the heartbeat interval to our desired speed
    if (interval) {
        wp.heartbeat.interval(interval);
    }

    console.log('[GLAR] Heartbeat monitoring is active. Interval set to ' + wp.heartbeat.interval() + 's.');

    $(document).on('heartbeat-send', function(event, data) {
        data.glar_post_id = postId;
    });

    $(document).on('heartbeat-tick', function(event, data) {
        if (data.glar_postModifiedTime === undefined) return;

        if (data.glar_monitoring === 'off') {
            wp.heartbeat.disconnect();
            console.log('[GLAR] Monitoring stopped. Disconnecting.');
            return;
        }

        if (data.glar_postModifiedTime > lastKnownTime) {
            console.log('[GLAR] Detected save → reloading page');
            window.location.reload();
        }
    });

    console.log('[GLAR] Connecting to Heartbeat...');
    wp.heartbeat.connectNow();

})(jQuery);
