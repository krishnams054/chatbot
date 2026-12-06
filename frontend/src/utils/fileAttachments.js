export const ALLOWED_ATTACHMENT_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
]);

export const MAX_ATTACHMENT_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB
export const MAX_ATTACHMENTS_PER_MESSAGE = 3;

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}.`));
    reader.readAsDataURL(file);
  });
}

export async function prepareAttachments(fileList, existingCount = 0) {
  const files = Array.from(fileList || []);
  if (files.length === 0) return { accepted: [], errors: [] };

  const accepted = [];
  const errors = [];
  const availableSlots = Math.max(0, MAX_ATTACHMENTS_PER_MESSAGE - existingCount);

  if (files.length > availableSlots) {
    errors.push(`You can attach up to ${MAX_ATTACHMENTS_PER_MESSAGE} files per message.`);
  }

  for (const file of files.slice(0, availableSlots)) {
    if (!ALLOWED_ATTACHMENT_TYPES.has(file.type)) {
      errors.push(`${file.name}: Only PNG, JPEG, WebP images and PDFs are supported.`);
      continue;
    }

    if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
      errors.push(`${file.name}: Exceeds the 4 MB file size limit.`);
      continue;
    }

    const dataUrl = await readFileAsDataUrl(file);
    const commaIdx = dataUrl.indexOf(',');
    const base64Data = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';

    accepted.push({
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      mimeType: file.type,
      size: file.size,
      data: base64Data,
      previewUrl: file.type.startsWith('image/') ? dataUrl : null,
    });
  }

  return { accepted, errors };
}

