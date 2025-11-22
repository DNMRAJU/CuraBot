import fs from 'fs';
import pdfParse from 'pdf-parse';

/**
 * Extract text from PDF file
 */
export const extractPDFText = async (filePath) => {
  try {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    
    return {
      text: data.text,
      numPages: data.numpages,
      info: data.info,
    };
  } catch (error) {
    console.error('PDF extraction error:', error);
    throw new Error('Failed to extract PDF text');
  }
};
