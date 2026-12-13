import JSZip from 'jszip';
import { asset } from './util.js';

const formats = {
  png: { mime: 'image/png', extension: 'png' },
  jpeg: { mime: 'image/jpeg', extension: 'jpg' },
  webp: { mime: 'image/webp', extension: 'webp' },
};

export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadText(text, filename, type = 'text/plain;charset=utf-8') {
  saveBlob(new Blob([text], { type }), filename);
}

export function selectedAsset(image, version) {
  return version === 'original' && image.original ? image.original : image.altered;
}

async function fetchImage(path) {
  const response = await fetch(asset(path));
  if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
  return response.blob();
}

function convertImage(blob, format, quality) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas is not available in this browser.');
        if (format === 'jpeg') {
          context.fillStyle = '#000000';
          context.fillRect(0, 0, canvas.width, canvas.height);
        }
        context.drawImage(image, 0, 0);
        canvas.toBlob((result) => {
          URL.revokeObjectURL(url);
          if (result) resolve(result);
          else reject(new Error(`${formats[format].extension.toUpperCase()} conversion is not supported here.`));
        }, formats[format].mime, quality);
      } catch (error) {
        URL.revokeObjectURL(url);
        reject(error);
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This browser could not decode the image. Try another browser or the source ZIP.'));
    };
    image.src = url;
  });
}

export async function createSelectionZip({ images, version, format = 'source', quality = 0.92, onProgress }) {
  const zip = new JSZip();
  const errors = [];
  const links = [];
  const manifest = [];
  for (let index = 0; index < images.length; index += 1) {
    const image = images[index];
    const item = selectedAsset(image, version);
    const actualVersion = version === 'original' && image.original ? 'original' : 'altered';
    onProgress?.({ index, total: images.length, label: image.title, phase: 'Reading' });
    try {
      const source = await fetchImage(item.path);
      let output = source;
      let extension = item.file.split('.').pop();
      if (format !== 'source') {
        onProgress?.({ index, total: images.length, label: image.title, phase: 'Converting' });
        output = await convertImage(source, format, quality);
        extension = formats[format].extension;
      }
      const filename = `${image.id}-${actualVersion}.${extension}`;
      zip.file(filename, output);
      links.push(item.raw);
      manifest.push({ id: image.id, title: image.title, version: actualVersion, file: filename, source: item.raw, prompts: image.prompts });
    } catch (error) {
      errors.push(`${image.title}: ${error.message}`);
    }
  }
  zip.file('links.txt', `${links.join('\n')}${links.length ? '\n' : ''}`);
  zip.file('selection.json', JSON.stringify({ version, format, images: manifest, errors }, null, 2));
  if (errors.length) zip.file('conversion-notes.txt', `${errors.join('\n')}\n`);
  onProgress?.({ index: images.length, total: images.length, label: 'Compressing', phase: 'Compressing' });
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } }, (metadata) => {
    onProgress?.({ index: images.length, total: images.length, label: 'Compressing', phase: 'Compressing', percent: metadata.percent });
  });
  return { blob, errors, count: manifest.length };
}
