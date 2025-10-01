// Front-end automatic reload on post save
(function() {
    // Prevent script from running inside Gutenberg's editor iframe
    if (window.self !== window.top) {
        return;
    }
    const { ajaxurl, nonce, postId } = glarSettings;
    let lastKnownTime = null;

    async function checkPost() {
        try {
            const formData = new URLSearchParams({ action: 'auto_refresh', nonce, postId });
            const res = await fetch(ajaxurl, { method: 'POST', body: formData });
            const data = await res.json();

            // Initialiser la date de référence au premier passage
            if (lastKnownTime === null) {
                lastKnownTime = data.postModifiedTime;
            }

            // Recharger si le monitoring est actif ET que la date a changé
            if (data.monitoring && data.postModifiedTime > lastKnownTime) {
                console.log('[GLAR] Detected save → reloading page');
                window.location.reload();
            }
        } catch (e) {
            console.error('[GLAR] error', e);
        }
    }

    // check every 1.5s
    setInterval(checkPost, 1500);
})();
