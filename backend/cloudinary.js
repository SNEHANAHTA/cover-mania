import crypto from 'crypto';

// Cloudinary, for product photos uploaded in the admin (signed uploads; no SDK needed).
// Configure in backend/.env with the "API environment variable" from the Cloudinary dashboard:
//   CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>
// or with three separate variables: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET.
// The API secret stays on the server; the browser only ever sees the delivered image URL.

export function cloudinaryConfig() {
  const url = process.env.CLOUDINARY_URL || '';
  const match = url.match(/^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/);
  const config = match
    ? { apiKey: match[1], apiSecret: match[2], cloudName: match[3] }
    : {
        cloudName: process.env.CLOUDINARY_CLOUD_NAME,
        apiKey: process.env.CLOUDINARY_API_KEY,
        apiSecret: process.env.CLOUDINARY_API_SECRET,
      };
  return config.cloudName && config.apiKey && config.apiSecret ? config : null;
}

// Cloudinary's signature: SHA-1 of the sorted "key=value" pairs joined by "&", followed by the secret.
// file, cloud_name, resource_type and api_key are never part of it.
export function signParams(params, apiSecret) {
  const payload = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== '')
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return crypto.createHash('sha1').update(payload + apiSecret).digest('hex');
}

const callApi = async (config, action, params, file) => {
  const signed = { ...params, timestamp: Math.floor(Date.now() / 1000) };
  const form = new FormData();
  if (file) form.append('file', file);
  for (const [key, value] of Object.entries(signed)) form.append(key, String(value));
  form.append('api_key', config.apiKey);
  form.append('signature', signParams(signed, config.apiSecret));

  const res = await fetch(`https://api.cloudinary.com/v1_1/${config.cloudName}/image/${action}`, { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error?.message || `Cloudinary ${action} failed (${res.status})`);
  return data;
};

// Uploads an image buffer; resolves to { url, publicId }.
// Without publicId Cloudinary picks a random one (admin uploads). With one (catalogue import),
// an existing photo of that name is never overwritten.
export async function uploadImage(buffer, mimeType, { publicId, tags = 'covermania,admin-upload' } = {}) {
  const config = cloudinaryConfig();
  if (!config) throw new Error('Cloudinary is not configured');
  const params = publicId ? { public_id: publicId, overwrite: 'false', tags } : { tags };
  const data = await callApi(config, 'upload', params, new Blob([buffer], { type: mimeType }));
  return { url: data.secure_url, publicId: data.public_id };
}

// True if the account already has an image with this public ID (checked on the public delivery URL)
export async function imageExists(publicId) {
  const config = cloudinaryConfig();
  if (!config) throw new Error('Cloudinary is not configured');
  const res = await fetch(`https://res.cloudinary.com/${config.cloudName}/image/upload/${encodeURIComponent(publicId)}`, { method: 'HEAD' });
  return res.ok;
}
