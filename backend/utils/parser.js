const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

/**
 * Extracts plain text from a file buffer based on mimetype and file extension.
 * @param {Buffer} buffer - File buffer
 * @param {string} mimetype - File mime type
 * @param {string} originalname - Original file name (to extract extension if mimetype is generic)
 * @returns {Promise<string>} - Extracted text
 */
const parseResume = async (buffer, mimetype, originalname) => {
  const extension = originalname ? originalname.split('.').pop().toLowerCase() : '';

  if (mimetype === 'application/pdf' || extension === 'pdf') {
    const data = await pdfParse(buffer);
    return data.text;
  } else if (
    mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimetype === 'application/msword' ||
    extension === 'docx' ||
    extension === 'doc'
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  } else if (mimetype.startsWith('text/') || extension === 'txt') {
    return buffer.toString('utf8');
  } else {
    throw new Error('Unsupported file format. Please upload a PDF, DOCX, or TXT file.');
  }
};

module.exports = { parseResume };
