const { createClient } = require('@supabase/supabase-js');
const { env } = require('../config/env');

const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function ensurePublicBucket() {
  const { error } = await supabase.storage.createBucket('seedup-public', {
    public: true,
    fileSizeLimit: '5MB',
  });

  if (error && !String(error.message).toLowerCase().includes('already')) {
    console.warn('Supabase Storage bucket setup:', error.message);
  } else {
    console.log('Supabase Storage bucket seedup-public ready');
  }
}

ensurePublicBucket().catch((error) => {
  console.warn('Supabase Storage bucket setup failed:', error.message);
});

async function uploadPublicImage(file, folder = 'projects') {
  if (!file || !file.buffer) {
    throw new Error('Fichier image requis');
  }

  const extension = file.originalname.split('.').pop()?.toLowerCase() || 'jpg';
  const objectName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;

  const { error } = await supabase.storage
    .from('seedup-public')
    .upload(objectName, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
      cacheControl: '3600',
    });

  if (error) throw error;

  const { data } = supabase.storage
    .from('seedup-public')
    .getPublicUrl(objectName);

  return data.publicUrl;
}

module.exports = { uploadPublicImage, supabase };
