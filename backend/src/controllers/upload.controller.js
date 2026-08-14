import catchAsync from '../utils/catchAsync.js';
import ApiError from '../utils/ApiError.js';

export const uploadImage = catchAsync(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'No image provided');
  }
  
  // Return relative path pointing to the server's uploads folder
  const fileUrl = `/uploads/${req.file.filename}`;
  
  res.status(200).json({
    message: 'Image uploaded successfully',
    url: fileUrl
  });
});
