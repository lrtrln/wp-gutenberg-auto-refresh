// Front-end automatic reload using Web Worker
(function() {
    if (window.self !== window.top) return;

    const { postId, lastKnownTime, monitoring, interval, ajaxurl, nonce, plugin_url } = glarSettings;

    if (monitoring !== 'on') return;

    // Create a new Worker
    const worker = new Worker(plugin_url + 'glar-worker.js');

    // Send initial settings to the worker
    worker.postMessage({
        type: 'init',
        settings: { postId, lastKnownTime, monitoring, interval, ajaxurl, nonce }
    });

    // Function to perform a soft reload with fade effect
    function softReload() {
        const body = document.body;
        body.style.transition = 'opacity 0.3s ease-in-out';
        body.style.opacity = 0;

        setTimeout(() => {
            window.location.reload();
        }, 300); // Reload after 300ms fade out
    }

    // Listen for messages from the worker
    worker.onmessage = (event) => {
        if (event.data.type === 'reload') {
            console.log('[GLAR Main] Worker detected save → performing soft reload.');
            softReload();
        } else if (event.data.type === 'monitoring_stopped') {
            console.log('[GLAR Main] Worker reported monitoring stopped.');
            worker.terminate(); // Terminate the worker
        } else if (event.data.type === 'nonces_expired') {
            console.warn('[GLAR Main] Worker reported nonces expired. Reloading page to get fresh nonces.');
            worker.terminate(); // Terminate the worker
            window.location.reload(); // No soft reload for nonce, needs immediate refresh
        }
    };

    // Handle worker errors
    worker.onerror = (error) => {
        console.error('[GLAR Main] Worker error:', error);
    };

    console.log('[GLAR Main] Web Worker started for Live Refresh.');
})();