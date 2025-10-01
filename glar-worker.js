// glar-worker.js
let glarSettings = {};
let lastKnownTime = null;
let intervalId = null;

// Function to make the AJAX call
async function checkPost() {
    if (!glarSettings.postId || !glarSettings.ajaxurl || !glarSettings.nonce) {
        console.error('[GLAR Worker] Settings not fully initialized.');
        return;
    }

    try {
        const formData = new URLSearchParams({
            action: 'glar_check_post',
            nonce: glarSettings.nonce,
            postId: glarSettings.postId,
        });

        const res = await fetch(glarSettings.ajaxurl, {
            method: 'POST',
            body: formData,
            credentials: 'same-origin'
        });
        const responseJson = await res.json();

        // Check for success and our custom data
        if (!responseJson.success) {
            // If nonce is invalid for our custom AJAX, it will return success:false
            // We can assume it's a nonce issue and reload.
            postMessage({ type: 'nonces_expired' });
            clearInterval(intervalId);
            return;
        }

        const glarMonitoring = responseJson.data ? responseJson.data.glar_monitoring : undefined;
        const glarPostModifiedTime = responseJson.data ? responseJson.data.glar_postModifiedTime : undefined;

        if (glarMonitoring === undefined || glarPostModifiedTime === undefined) {
            console.warn('[GLAR Worker] Custom GLAR data not found in response. Response:', responseJson);
            return;
        }

        // Initialize lastKnownTime on first successful check
        if (lastKnownTime === null) {
            lastKnownTime = glarPostModifiedTime;
        }

        // If monitoring was turned off from the admin, stop the worker
        if (glarMonitoring === false) { // glar_monitoring is boolean now
            clearInterval(intervalId);
            postMessage({ type: 'monitoring_stopped' });
            return;
        }

        // If monitoring is active AND the modification time has changed
        if (glarMonitoring === true && glarPostModifiedTime > lastKnownTime) { // glar_monitoring is boolean now
            postMessage({ type: 'reload' });
            lastKnownTime = glarPostModifiedTime; // Update last known time
        }

    } catch (e) {
        console.error('[GLAR Worker] Error during AJAX check:', e);
    }
}

// Listen for messages from the main thread
self.onmessage = (event) => {
    if (event.data.type === 'init') {
        glarSettings = event.data.settings;
        lastKnownTime = glarSettings.lastKnownTime; // Initialize from main thread

        // Start polling
        if (intervalId) clearInterval(intervalId);
        intervalId = setInterval(checkPost, glarSettings.interval * 1000);
    }
};
