/**
 * Carlo & Angeline — RSVP collector
 *
 * Receives RSVPs from the wedding website, appends them to the guest-list sheet,
 * emails the couple, and sends the guest a confirmation email.
 * Deploy from the weddingeven2026@gmail.com account (see SETUP.md next to this file).
 */

const SHEET_ID = '1gyYvW4QUpVi64_BtzqlUINa2uXvOd8v1PE4Ku9ncI3A';
const SHEET_GID = 0;                               // first tab (gid=0 in the sheet URL)
const NOTIFY_EMAIL = 'weddingeven2026@gmail.com';  // gets an email per RSVP; comma-separate for several; '' turns it off
const SEND_GUEST_CONFIRMATION = true;              // false = don't email the guest
const SENDER_NAME = 'weddingevent2026';
const TIMEZONE = 'Asia/Manila';

const WEDDING = {
  date: 'Tuesday, February 16, 2027',
  ceremony: '10:00 AM',
  reception: '11:00 AM',
  venue: 'Le Monet Hotel',
  address: 'Ordonio Dr, Camp John Hay, Baguio City',
  arrive: '9:30 AM',
  dressCode: 'Semi-formal — ivory, taupe, terracotta, chocolate brown and olive',
  maps: 'https://maps.app.goo.gl/oVeaZbE7C2PNCx3V7',
  hashtag: '#CarloFoundHisAngeline',
  contact: 'Carlo Colcol · 0909 301 4110',
};

const HEADERS = [
  'Timestamp',
  'Full Name',
  'Email',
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
  [170, 200, 230, 170, 110, 380, 220].forEach((w, i) => sheet.setColumnWidth(i + 1, w));
  sheet.getRange(2, 6, sheet.getMaxRows() - 1, 1).setWrap(true);                  // message column wraps
  sheet.getRange(2, 5, sheet.getMaxRows() - 1, 1).setHorizontalAlignment('center'); // guests centred
}

/** Run from the editor to preview both guest emails in the NOTIFY_EMAIL inbox without touching the sheet. */
function testEmails() {
  const me = (NOTIFY_EMAIL || 'weddingeven2026@gmail.com').split(',')[0].trim();
  sendGuestConfirmation_({ name: 'Test Guest', email: me, attend: 'Joyfully accepts', guests: 2, message: 'So happy for you both!' });
  sendGuestConfirmation_({ name: 'Test Guest', email: me, attend: 'Regretfully declines', guests: 0, message: '' });
}

/** The website POSTs a JSON string here. */
function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    // honeypot: real guests never fill the hidden "website" field
    if (data.website) return json_({ ok: true });

    const r = {
      name: trim_(data.name, 120),
      email: trim_(data.email, 254).toLowerCase(),
      attend: trim_(data.attend, 40),
      message: trim_(data.message, 1000),
      source: trim_(data.page, 200),
    };
    if (!r.name) return json_({ ok: false, error: 'Please enter your name.' });
    if (!isEmail_(r.email)) return json_({ ok: false, error: 'Please enter a valid email address.' });
    if (!['Joyfully accepts', 'Regretfully declines'].includes(r.attend)) {
      return json_({ ok: false, error: 'Please let us know if you can attend.' });
    }
    r.guests = r.attend === 'Joyfully accepts' ? Math.min(Math.max(parseInt(data.guests, 10) || 1, 1), 10) : 0;

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);   // serialise concurrent submissions
    try {
      const sheet = getSheet_();
      if (sheet.getRange(1, 3).getValue() !== HEADERS[2]) setupSheet();
      sheet.appendRow([
        Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss'),
        cell_(r.name), cell_(r.email), r.attend, r.guests, cell_(r.message), cell_(r.source),
      ]);
    } finally {
      lock.releaseLock();
    }

    // The RSVP is saved at this point; a mail hiccup shouldn't make the guest resubmit.
    if (NOTIFY_EMAIL) {
      try { sendCoupleNotification_(r); } catch (err) { console.error('notify failed', err); }
    }
    let emailed = false;
    if (SEND_GUEST_CONFIRMATION) {
      try { sendGuestConfirmation_(r); emailed = true; } catch (err) { console.error('confirmation failed', err); }
    }
    return json_({ ok: true, emailed });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

/** Opening the web-app URL in a browser shows this — handy to confirm the deployment works. */
function doGet() {
  return json_({ ok: true, service: 'Carlo & Angeline RSVP' });
}

// ---------- emails ----------

function sendCoupleNotification_(r) {
  const yes = r.attend === 'Joyfully accepts';
  MailApp.sendEmail({
    to: NOTIFY_EMAIL,
    replyTo: r.email,
    name: SENDER_NAME,
    subject: `RSVP: ${r.name} — ${r.attend}${yes ? ` (${r.guests})` : ''}`,
    body: `New RSVP for Carlo & Angeline's wedding\n\n` +
          `Name: ${r.name}\nEmail: ${r.email}\nAttendance: ${r.attend}\nNo. of guests: ${r.guests}\n` +
          (r.message ? `Message: ${r.message}\n` : '') +
          `\nReply to this email to answer ${r.name} directly.` +
          `\nGuest list: https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`,
  });
}

function sendGuestConfirmation_(r) {
  const yes = r.attend === 'Joyfully accepts';
  const first = r.name.split(/\s+/)[0];
  const subject = yes
    ? `You're confirmed! Carlo & Angeline · February 16, 2027`
    : `Thank you for your RSVP · Carlo & Angeline`;

  const plain = yes
    ? `Dear ${first},\n\nThank you for your RSVP — we're so happy you'll be celebrating with us!\n\n` +
      `YOUR RSVP\nName: ${r.name}\nResponse: ${r.attend}\nGuests (including you): ${r.guests}\n` +
      (r.message ? `Your message: ${r.message}\n` : '') +
      `\nTHE DETAILS\n${WEDDING.date}\nCeremony: ${WEDDING.ceremony}\nReception: ${WEDDING.reception}\n` +
      `${WEDDING.venue}, ${WEDDING.address}\nPlease arrive by ${WEDDING.arrive}.\n` +
      `Dress code: ${WEDDING.dressCode}\nMap: ${WEDDING.maps}\n\n` +
      `Need to change something? Just reply to this email.\n\nSee you in Baguio!\nCarlo & Angeline\n${WEDDING.hashtag}`
    : `Dear ${first},\n\nThank you for letting us know. You'll be missed, and we're grateful for your love and support.\n\n` +
      `YOUR RSVP\nName: ${r.name}\nResponse: ${r.attend}\n` +
      (r.message ? `Your message: ${r.message}\n` : '') +
      `\nIf your plans change, just reply to this email.\n\nWith love,\nCarlo & Angeline\n${WEDDING.hashtag}`;

  const opts = { name: SENDER_NAME, htmlBody: guestHtml_(r, yes, first) };
  if (NOTIFY_EMAIL) opts.replyTo = NOTIFY_EMAIL.split(',')[0].trim();
  MailApp.sendEmail(r.email, subject, plain, opts);
}

function guestHtml_(r, yes, first) {
  const e = esc_;
  const ink = '#3B2A20', brown = '#6B3E26', muted = '#8A7565', line = '#E7DCCD', card = '#FFFDF9', bg = '#F4EDE3';
  const serif = "Georgia,'Times New Roman',serif";
  const row = (k, v) =>
    `<tr><td style="padding:6px 0;color:${muted};font:13px/1.5 ${serif};width:42%;vertical-align:top">${k}</td>` +
    `<td style="padding:6px 0;color:${ink};font:15px/1.5 ${serif};vertical-align:top">${v}</td></tr>`;
  const label = t =>
    `<p style="margin:0 0 10px;color:${brown};font:12px/1 ${serif};letter-spacing:3px;text-transform:uppercase">${t}</p>`;

  const rsvpRows =
    row('Name', e(r.name)) +
    row('Response', e(r.attend)) +
    (yes ? row('Guests (incl. you)', String(r.guests)) : '') +
    (r.message ? row('Your message', e(r.message).replace(/\n/g, '<br>')) : '');

  const details = yes ? `
    <tr><td style="padding:28px 36px 0">
      ${label('The Details')}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${row('Date', WEDDING.date)}
        ${row('Ceremony', WEDDING.ceremony)}
        ${row('Reception', WEDDING.reception)}
        ${row('Venue', `${WEDDING.venue}<br><span style="color:${muted};font-size:13px">${WEDDING.address}</span>`)}
        ${row('Please arrive by', WEDDING.arrive)}
        ${row('Dress code', WEDDING.dressCode)}
      </table>
      <p style="margin:22px 0 0;text-align:center">
        <a href="${WEDDING.maps}" style="display:inline-block;background:${brown};color:#FFFFFF;text-decoration:none;font:13px/1 ${serif};letter-spacing:2px;text-transform:uppercase;padding:14px 26px;border-radius:999px">View on Google Maps</a>
      </p>
    </td></tr>` : '';

  const intro = yes
    ? `Thank you for your RSVP — we're so happy you'll be celebrating with us in Baguio!`
    : `Thank you for letting us know. You'll be missed, and we're grateful for your love and support.`;
  const outro = yes
    ? `Need to change something? Just reply to this email.`
    : `If your plans change, just reply to this email — we'd love to have you.`;

  return `<!doctype html><html><body style="margin:0;padding:0;background:${bg}">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${bg}"><tr><td align="center" style="padding:32px 12px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${card};border:1px solid ${line};border-radius:10px">
      <tr><td style="padding:40px 36px 0;text-align:center">
        <p style="margin:0;color:${muted};font:12px/1 ${serif};letter-spacing:4px;text-transform:uppercase">${yes ? 'You’re confirmed' : 'RSVP received'}</p>
        <h1 style="margin:16px 0 0;color:${ink};font:italic 38px/1.1 ${serif};font-weight:normal">Carlo &amp; Angeline</h1>
        <p style="margin:12px 0 0;color:${brown};font:14px/1 ${serif};letter-spacing:3px;text-transform:uppercase">February 16, 2027 · Baguio City</p>
        <div style="margin:26px auto 0;width:60px;border-top:1px solid ${line}"></div>
      </td></tr>
      <tr><td style="padding:26px 36px 0;color:${ink};font:16px/1.7 ${serif}">
        <p style="margin:0">Dear ${e(first)},</p>
        <p style="margin:12px 0 0">${intro}</p>
      </td></tr>
      <tr><td style="padding:28px 36px 0">
        ${label('Your RSVP')}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${line};border-bottom:1px solid ${line}">${rsvpRows}</table>
      </td></tr>
      ${details}
      <tr><td style="padding:30px 36px 40px;text-align:center;color:${ink};font:15px/1.7 ${serif}">
        <p style="margin:0;color:${muted};font-size:14px">${outro}</p>
        <p style="margin:22px 0 0;font:italic 24px/1.2 ${serif}">${yes ? 'See you in Baguio!' : 'With love,'}</p>
        <p style="margin:6px 0 0">Carlo &amp; Angeline</p>
        <p style="margin:14px 0 0;color:${brown};font-size:13px">${WEDDING.hashtag}</p>
        <p style="margin:18px 0 0;color:${muted};font-size:12px">Questions? ${WEDDING.contact}</p>
      </td></tr>
    </table>
  </td></tr></table></body></html>`;
}

// ---------- helpers ----------

function getSheet_() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  return ss.getSheets().find(s => s.getSheetId() === SHEET_GID) || ss.getSheets()[0];
}

function trim_(v, max) {
  return String(v == null ? '' : v).trim().slice(0, max);
}

// stops spreadsheet formula injection (=, +, -, @ at the start) for values written to the sheet
function cell_(s) {
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function isEmail_(s) {
  return /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[a-z]{2,}$/i.test(s);
}

function esc_(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
