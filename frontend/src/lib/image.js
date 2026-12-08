/**
 * image.js - PHOTO SHRINKER
 *
 * Shrinks a photo to a small JPEG (max 600 px) so many part pictures fit in browser storage.
 */


// Shrinks a photo to a small JPEG so many part pictures fit in browser storage.
function fileToDataUrl(file, max = 600) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            const scale = Math.min(1, max / Math.max(img.width, img.height));
            const c = document.createElement('canvas');
            c.width = Math.round(img.width * scale);
            c.height = Math.round(img.height * scale);
            const ctx = c.getContext('2d');
            URL.revokeObjectURL(url);
            if (!ctx)
                return reject(new Error('Cannot process this image.'));
            ctx.drawImage(img, 0, 0, c.width, c.height);
            resolve(c.toDataURL('image/jpeg', 0.7));
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error('This file is not a readable image.'));
        };
        img.src = url;
    });
}

export { fileToDataUrl };
