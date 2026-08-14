import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { uploadToCloudinary, deleteFromCloudinary } from '../config/cloudinary.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPLOADS_DIR = path.join(__dirname, '../../uploads');

/**
 * Extracts local /uploads/ URLs from markdown content
 */
export const extractLocalImageUrls = (content) => {
  if (!content) return [];
  const regex = /!\[.*?\]\((\/uploads\/[^\)]+)\)/g;
  const matches = [...content.matchAll(regex)];
  return matches.map(match => match[1]);
};

/**
 * Extracts Cloudinary public IDs from markdown content
 */
export const extractCloudinaryPublicIds = (content) => {
  if (!content) return [];
  // Cloudinary URL format: https://res.cloudinary.com/<cloud_name>/image/upload/v<version>/<public_id>.<ext>
  // We want to capture <public_id> which might include folders like devflow_uploads/<id>
  const regex = /!\[.*?\]\((https:\/\/res\.cloudinary\.com\/[^\/]+\/image\/upload\/(?:v\d+\/)?([^\)]+)\.[a-zA-Z0-9]+)\)/g;
  const matches = [...content.matchAll(regex)];
  return matches.map(match => match[2]); // The captured public_id
};

/**
 * Uploads local images referenced in markdown to Cloudinary and replaces the links
 */
export const processContentImages = async (content) => {
  if (!content) return content;
  
  let processedContent = content;
  const localUrls = extractLocalImageUrls(content);
  
  for (const localUrl of localUrls) {
    try {
      const filename = path.basename(localUrl);
      const filePath = path.join(UPLOADS_DIR, filename);
      
      if (fs.existsSync(filePath)) {
        // Read file into buffer
        const fileBuffer = fs.readFileSync(filePath);
        
        // Upload to Cloudinary
        const result = await uploadToCloudinary(fileBuffer, 'devflow_uploads');
        
        // Replace in markdown
        processedContent = processedContent.replace(localUrl, result.secure_url);
        
        // Delete local file
        fs.unlinkSync(filePath);
      }
    } catch (error) {
      console.error(`Error processing image ${localUrl}:`, error);
    }
  }
  
  return processedContent;
};

/**
 * Compares old and new content to find deleted Cloudinary images and deletes them
 */
export const cleanupDeletedImages = async (oldContent, newContent) => {
  if (!oldContent) return;
  
  const oldPublicIds = extractCloudinaryPublicIds(oldContent);
  const newPublicIds = extractCloudinaryPublicIds(newContent);
  
  const deletedPublicIds = oldPublicIds.filter(id => !newPublicIds.includes(id));
  
  for (const publicId of deletedPublicIds) {
    try {
      await deleteFromCloudinary(publicId);
      console.log(`Deleted orphaned image from Cloudinary: ${publicId}`);
    } catch (error) {
      console.error(`Failed to delete image ${publicId} from Cloudinary:`, error);
    }
  }
};
