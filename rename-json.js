const fs = require('fs');
const path = require('path');

const languagesDir = path.join(__dirname, 'languages');
const textDomain = 'wp-gutenberg-auto-refresh';

const scriptHandles = {
    'build/post-editor.js': 'glar-post-editor',
    'build/site-editor.js': 'glar-site-editor',
};

fs.readdir(languagesDir, (err, files) => {
    if (err) {
        console.error('Error reading languages directory:', err);
        return;
    }

    files.forEach(file => {
        if (file.endsWith('.json') && file.startsWith(`${textDomain}-fr_FR-`)) {
            const filePath = path.join(languagesDir, file);
            fs.readFile(filePath, 'utf8', (err, data) => {
                if (err) {
                    console.error(`Error reading file ${file}:`, err);
                    return;
                }

                try {
                    const json = JSON.parse(data);
                    const source = json.source;

                    if (source && scriptHandles[source]) {
                        const newFileName = `${textDomain}-fr_FR-${scriptHandles[source]}.json`;
                        const newFilePath = path.join(languagesDir, newFileName);

                        fs.rename(filePath, newFilePath, err => {
                            if (err) {
                                console.error(`Error renaming ${file} to ${newFileName}:`, err);
                            } else {
                                console.log(`Renamed ${file} to ${newFileName}`);
                            }
                        });
                    } else {
                        console.log(`Skipping ${file}: Source '${source}' not found in scriptHandles.`);
                    }
                } catch (parseErr) {
                    console.error(`Error parsing JSON from ${file}:`, parseErr);
                }
            });
        }
    });
});
