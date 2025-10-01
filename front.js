// Front-end automatic reload on post save
(function() {
    const { ajaxurl, nonce, postId } = glarSettings;
    let lastModified = null;

    async function checkPost() {
        try {
            const formData = new URLSearchParams({ action: 'auto_refresh', nonce, postId });
            const res = await fetch(ajaxurl, { method: 'POST', body: formData });
            const data = await res.json();

            if (lastModified && data.postModifiedTime !== lastModified) {
                console.log('[GLAR] Detected save → reloading page');
                window.location.reload();
            }
            lastModified = data.postModifiedTime;
        } catch (e) {
            console.error('[GLAR] error', e);
        }
    }

    // check every 1.5s
    setInterval(checkPost, 1500);
})();
