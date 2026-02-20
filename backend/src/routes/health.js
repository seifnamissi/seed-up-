const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();

router.get('/', (req, res) => res.json({ ok: true }));

// Debug endpoint to list uploaded files
router.get('/uploads', (req, res) => {
  const uploadDir = path.join(__dirname, '../uploads');
  try {
    if (!fs.existsSync(uploadDir)) {
      return res.json({ error: 'Uploads directory does not exist', path: uploadDir });
    }
    
    const files = fs.readdirSync(uploadDir);
    const fileDetails = files.map(file => {
      const filePath = path.join(uploadDir, file);
      const stats = fs.statSync(filePath);
      return {
        name: file,
        size: stats.size,
        created: stats.birthtime,
        url: `/uploads/${file}`
      };
    });
    
    res.json({ 
      uploadDir,
      fileCount: files.length,
      files: fileDetails
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = { healthRouter: router };
