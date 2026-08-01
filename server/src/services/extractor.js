const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');
const config = require('../config');

const genAI = new GoogleGenerativeAI(config.GEMINI_API_KEY);

const EXTRACTION_PROMPT = `You are an expert invoice data extraction system for Indian businesses.
Analyze this invoice image carefully and extract the following fields in JSON format.

Return ONLY valid JSON with these exact keys:
{
  "invoice_number": "string or null",
  "invoice_date": "YYYY-MM-DD format or null",
  "vendor_name": "string or null",
  "gstin": "string or null (15-char Indian GSTIN)",
  "taxable_value": number or null,
  "cgst": number or null,
  "sgst": number or null,
  "igst": number or null,
  "total_amount": number or null,
  "extraction_notes": "any issues or observations about the document quality"
}

Rules:
- All monetary values should be numbers (not strings), in INR
- Dates must be in YYYY-MM-DD format
- GSTIN should be extracted exactly as printed (15 characters)
- If a field is not visible or cannot be determined, use null
- Do not include currency symbols in number fields
- For GST: if only one combined GST field is shown, split equally between cgst and sgst`;

/**
 * Convert file to base64 for Gemini Vision API
 */
function fileToBase64(filePath) {
  const fileBuffer = fs.readFileSync(filePath);
  return fileBuffer.toString('base64');
}

/**
 * Get MIME type from file extension
 */
function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mimeMap = {
    '.pdf': 'application/pdf',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
  };
  return mimeMap[ext] || 'image/png';
}

/**
 * Calculate per-field confidence score heuristically
 */
function calculateConfidence(extracted) {
  const scores = {};
  const fields = ['invoice_number', 'invoice_date', 'vendor_name', 'gstin', 'taxable_value', 'cgst', 'sgst', 'igst', 'total_amount'];

  for (const field of fields) {
    const val = extracted[field];
    if (val === null || val === undefined || val === '') {
      scores[field] = 0.3; // missing
    } else if (field === 'gstin' && val) {
      // Validate GSTIN format for confidence
      scores[field] = config.GSTIN_REGEX.test(val) ? 0.95 : 0.55;
    } else if (field === 'invoice_date' && val) {
      scores[field] = /^\d{4}-\d{2}-\d{2}$/.test(val) ? 0.92 : 0.5;
    } else if (typeof val === 'number') {
      scores[field] = val > 0 ? 0.9 : 0.6;
    } else if (typeof val === 'string' && val.length > 0) {
      scores[field] = val.length > 2 ? 0.88 : 0.65;
    } else {
      scores[field] = 0.5;
    }
  }

  // Cross-field consistency: taxable + gst ≈ total
  const { taxable_value, cgst, sgst, igst, total_amount } = extracted;
  if (taxable_value && total_amount) {
    const gstSum = (cgst || 0) + (sgst || 0) + (igst || 0);
    const calculatedTotal = taxable_value + gstSum;
    const diff = Math.abs(calculatedTotal - total_amount);
    if (diff < 1) {
      // Boost all monetary fields
      ['taxable_value', 'cgst', 'sgst', 'igst', 'total_amount'].forEach(f => {
        if (extracted[f] !== null) scores[f] = Math.min(1.0, (scores[f] || 0.7) + 0.05);
      });
    } else if (diff > total_amount * 0.1) {
      // Inconsistency — reduce confidence
      ['taxable_value', 'cgst', 'sgst', 'igst', 'total_amount'].forEach(f => {
        if (extracted[f] !== null) scores[f] = Math.max(0.3, (scores[f] || 0.7) - 0.15);
      });
    }
  }

  return scores;
}

/**
 * Extract invoice fields using Gemini Vision API
 * @param {string} filePath - Path to invoice file (PDF or image)
 * @returns {Promise<{extracted: object, confidence: object, raw: string}>}
 */
async function extractInvoiceFields(filePath) {
  const mimeType = getMimeType(filePath);
  const base64Data = fileToBase64(filePath);

  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.1,
    },
  });

  const result = await model.generateContent([
    EXTRACTION_PROMPT,
    {
      inlineData: {
        mimeType,
        data: base64Data,
      },
    },
  ]);

  const rawText = result.response.text();
  let extracted;

  try {
    extracted = JSON.parse(rawText);
  } catch (e) {
    // Try to extract JSON from response
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      extracted = JSON.parse(jsonMatch[0]);
    } else {
      throw new Error(`Failed to parse Gemini response as JSON: ${rawText.slice(0, 200)}`);
    }
  }

  const confidence = calculateConfidence(extracted);

  return {
    extracted,
    confidence,
    raw: rawText,
  };
}

module.exports = { extractInvoiceFields };
