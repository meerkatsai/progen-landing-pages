/**
 * ProGen lead intake — Google Apps Script web app.
 *
 * Replaces google-sheets-github.vercel.app/api/write-sheet (whose Google
 * service account died twice, Jul + Oct 2026). Runs as the Google account
 * that deploys it, so there is no service account to expire.
 *
 * Writes each lead to BOTH spreadsheets, tab "LEADS SHEET 2026",
 * mirroring the old endpoint's column layout:
 *   A Date (dd/MM/yyyy IST)   B NAME        C Dietician Assigned (blank)
 *   D Phone                   E REMARKS (blank)  F Callin date (dd/MM/yyyy HH:mm:ss)
 *   G location                H EMAIL       I "Form"
 *   J source                  K LANDING PAGE     L Age (blank)
 *   M Pref. Call Timing       N lead_id     O gclid
 *   P gbraid                  Q wbraid      R goal          S tried
 *
 * DEPLOY (one time, ~3 minutes, from the Google account that owns the sheets):
 *   1. script.google.com → New project → delete the sample code → paste this file.
 *   2. Deploy → New deployment → type: Web app.
 *      - Execute as: Me
 *      - Who has access: Anyone
 *   3. Authorize when prompted (it only touches your own spreadsheets).
 *   4. Copy the Web app URL (ends in /exec) and send it back.
 *
 * Health check: opening the /exec URL in a browser shows {"ok":true,...}.
 */

var TARGETS = [
  '1Ua11VkePfHNClhOu5z29ujnz-Vm7pR9klRJ8_caTJhQ', // MASTER LEAD SHEET B2C
  '1spIqDPd_uBxU584h6x2UsOv3vOpqDhBBGjlq_DXNJMM'  // gads
];
var TAB = 'LEADS SHEET 2026';
var TZ  = 'Asia/Kolkata';

function doPost(e) {
  var out = { success: false };
  try {
    var p = JSON.parse(e.postData.contents || '{}');

    var name  = String(p.name  || '').replace(/[<>"'&]/g, '').trim();
    var email = String(p.email || '').trim();
    var phone = String(p.phone || '').replace(/[^+0-9\s\-()]/g, '').trim();
    if (name.length < 2 || phone.length < 7 || email.indexOf('@') < 1) {
      out.error = 'missing/invalid name, email or phone';
      return respond_(out);
    }

    var now  = new Date();
    var row = [
      Utilities.formatDate(now, TZ, 'dd/MM/yyyy'),            // A Date
      name,                                                   // B NAME
      '',                                                     // C Dietician Assigned
      phone,                                                  // D Phone
      '',                                                     // E REMARKS CODE
      Utilities.formatDate(now, TZ, 'dd/MM/yyyy HH:mm:ss'),   // F Callin date
      String(p.location || ''),                               // G location
      email,                                                  // H EMAIL
      'Form',                                                 // I Received Format
      String(p.source || ''),                                 // J source
      String(p.landing_url || ''),                            // K LANDING PAGE
      '',                                                     // L Age
      String(p.time || ''),                                   // M Pref. Call Timing
      String(p.lead_id || ''),                                // N lead_id
      String(p.gclid  || ''),                                 // O gclid
      String(p.gbraid || ''),                                 // P gbraid
      String(p.wbraid || ''),                                 // Q wbraid
      String(p.goal   || ''),                                 // R goal
      String(p.tried  || '')                                  // S tried
    ];

    var results = [];
    TARGETS.forEach(function (id) {
      try {
        var sheet = SpreadsheetApp.openById(id).getSheetByName(TAB);
        if (!sheet) { throw new Error('tab "' + TAB + '" not found'); }
        sheet.appendRow(row);
        results.push({ id: id, ok: true });
      } catch (err) {
        results.push({ id: id, ok: false, error: String(err) });
      }
    });

    out.success = results.some(function (r) { return r.ok; });
    out.results = results;
  } catch (err) {
    out.error = String(err);
  }
  return respond_(out);
}

function doGet() {
  return respond_({ ok: true, service: 'progen-lead-intake', tab: TAB, targets: TARGETS.length });
}

function respond_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
