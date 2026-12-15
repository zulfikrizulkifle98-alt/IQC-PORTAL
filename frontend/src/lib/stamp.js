// shrink a stamp picture (keeps a see-through background) so it can be saved on the user: max 360 px
export const shrinkStamp = (file) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    const max = 360, k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    let out = c.toDataURL('image/png');
    if (out.length > 500 * 1024) out = c.toDataURL('image/jpeg', 0.8);
    resolve(out);
  };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This file is not a readable image.')); };
  img.src = url;
});
