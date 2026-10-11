/**
 * Carlo & Angeline — RSVP collector
 *
 * Receives RSVPs from the wedding website and appends them to the guest-list sheet.
 * Deploy from the weddingeven2026@gmail.com account (see SETUP.md next to this file).
 */

const SHEET_ID = '1gyYvW4QUpVi64_BtzqlUINa2uXvOd8v1PE4Ku9ncI3A';
const SHEET_GID = 0;                               // first tab (gid=0 in the sheet URL)
const NOTIFY_EMAIL = 'weddingeven2026@gmail.com';  // gets an email per RSVP; set to '' to turn off
const TIMEZONE = 'Asia/Manila';

const HEADERS = [
  'Timestamp',
  'Full Name',
  'Attendance',
  'No. of Guests',
  'Message for the Couple',
  'Submitted From',
];

/** Run once from the Apps Script editor: writes and styles the header row (also grants permissions). */
function setupSheet() {
  const sheet = getSheet_();
  sheet.getRange(1, 1, 1, HEADERS.length)
    .setValues([HEADERS])
    .setFontWeight('bold')
    .setFontColor('#FFFFFF')
    .setBackground('#6B3E26')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(1, 34);
  sheet.setFrozenRows(1);
  [170, 220, 170, 110, 380, 220].forEach((w, i) => sheet.setColumnWidth(i + 1, w));
  sheet.getRange(2, 5, sheet.getMaxRows() - 1, 1).setWrap(true);   // message column wraps
  sheet.getRange(2, 4, sheet.getMaxRows() - 1, 1).setHorizontalAlignment('center');
}

/** The website POSTs a JSON string here. */
function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    // honeypot: real guests never fill the hidden "website" field
    if (data.website) return json_({ ok: true });

    const name = clean_(data.name, 120);
    const attend = clean_(data.attend, 40);
    if (!name || !['Joyfully accepts', 'Regretfully declines'].includes(attend)) {
      return json_({ ok: false, error: 'Missing name or attendance.' });
    }
    const guests = attend === 'Joyfully accepts' ? Math.min(Math.max(parseInt(data.guests, 10) || 1, 1), 10) : 0;
    const message = clean_(data.message, 1000);
    const source = clean_(data.page, 200);

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);   // serialise concurrent submissions
    try {
      const sheet = getSheet_();
      if (sheet.getRange(1, 1).getValue() !== HEADERS[0]) setupSheet();
      sheet.appendRow([
        Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss'),
        name, attend, guests, message, source,
      ]);
    } finally {
      lock.releaseLock();
    }

    if (NOTIFY_EMAIL) {
      MailApp.sendEmail({
        to: NOTIFY_EMAIL,
        subject: `RSVP: ${name} — ${attend}`,
        body: `New RSVP for Carlo & Angeline's wedding\n\n` +
              `Name: ${name}\nAttendance: ${attend}\nNo. of guests: ${guests}\n` +
              (message ? `Message: ${message}\n` : '') +
              `\nGuest list: https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`,
      });
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

/** Opening the web-app URL in a browser shows this — handy to confirm the deployment works. */
function doGet() {
  return json_({ ok: true, service: 'Carlo & Angeline RSVP' });
}

function getSheet_() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  return ss.getSheets().find(s => s.getSheetId() === SHEET_GID) || ss.getSheets()[0];
}

// trims, caps length, and stops spreadsheet formula injection (=, +, -, @ at the start)
function clean_(v, max) {
  let s = String(v == null ? '' : v).trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
