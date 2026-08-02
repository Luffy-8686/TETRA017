const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const config = require('../config');

const router = express.Router();
const genAI = new GoogleGenerativeAI(config.GEMINI_API_KEY);

const SCAN_PROMPT = `You are an expert invoice data extraction system for Indian businesses.

Analyze this image carefully.

FIRST, determine if this image actually contains an invoice or financial document.
If it does NOT contain an invoice (e.g., it's a photo of a person, a landscape, food, etc.), 
return this exact JSON:
{"not_an_invoice": true, "reason": "brief description of what the image actually shows"}

If it IS an invoice or financial document, extract the following fields and return ONLY valid JSON:
{
  "not_an_invoice": false,
  "invoice_number": "string or null",
  "invoice_date": "YYYY-MM-DD format or null",
  "vendor_name": "string or null",
  "gstin": "15-char Indian GSTIN string or null",
  "taxable_value": "formatted string with ₹ symbol or null",
  "cgst": "formatted string with ₹ symbol or null",
  "sgst": "formatted string with ₹ symbol or null",
  "igst": "formatted string with ₹ symbol or null",
  "total_amount": "formatted string with ₹ symbol or null",
  "flags": ["array of risk/quality issues found, empty if none"]
}

Rules:
- Monetary values should be formatted as ₹XX,XXX (e.g. "₹42,373")
- Dates must be in YYYY-MM-DD format
- GSTIN must be exactly 15 characters
- Use null for any field not clearly visible
- flags array: include issues like "blurry image", "partial document", "no GSTIN visible", etc.`;

/**
 * POST /api/scan/analyse
 * Accepts: { image: "data:image/...;base64,..." }
 */
router.post('/analyse', async (req, res) => {
  try {
    const { image } = req.body;
    if (!image) {
      return res.status(400).json({ error: 'No image provided' });
    }

    // Parse data URL: "data:<mimeType>;base64,<data>"
    const match = image.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      return res.status(400).json({ error: 'Invalid image format. Must be a base64 data URL.' });
    }

    const mimeType = match[1];
    const base64Data = match[2];

    // Only allow image types for scan (PDFs are passed as base64 too)
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(mimeType)) {
      return res.status(400).json({ error: `Unsupported file type: ${mimeType}` });
    }

    const model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash',
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.1,
      },
    });

    const result = await model.generateContent([
      SCAN_PROMPT,
      {
        inlineData: { mimeType, data: base64Data },
      },
    ]);

    const rawText = result.response.text();
    let parsed;

    try {
      parsed = JSON.parse(rawText);
    } catch (e) {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      } else {
        return res.status(500).json({ error: 'AI could not parse the document. Please try a clearer image.' });
      }
    }

    // If Gemini detected this is NOT an invoice
    if (parsed.not_an_invoice) {
      return res.status(422).json({
        error: 'not_an_invoice',
        message: `This does not appear to be an invoice. ${parsed.reason || 'Please upload a valid invoice image.'}`,
      });
    }

    // Build response fields (exclude internal flags)
    const fields = {
      invoice_number: parsed.invoice_number || null,
      invoice_date:   parsed.invoice_date   || null,
      vendor_name:    parsed.vendor_name    || null,
      gstin:          parsed.gstin          || null,
      taxable_value:  parsed.taxable_value  || null,
      cgst:           parsed.cgst           || null,
      sgst:           parsed.sgst           || null,
      igst:           parsed.igst           || null,
      total_amount:   parsed.total_amount   || null,
    };

    return res.json({
      fields,
      flags: Array.isArray(parsed.flags) ? parsed.flags : [],
    });

  } catch (err) {
    console.error('[Scan] Error:', err.message);

    // Gemini quota / rate-limit error
    if (err.message?.includes('429') || err.message?.includes('Too Many Requests') || err.message?.includes('quota')) {
      return res.status(429).json({
        error: 'quota_exceeded',
        message: 'Gemini AI quota exceeded. The free-tier limit has been reached. Please wait a minute and try again, or check your API quota at https://ai.dev/rate-limit',
      });
    }

    return res.status(500).json({ error: `AI analysis failed: ${err.message}` });
  }
});

module.exports = router;
