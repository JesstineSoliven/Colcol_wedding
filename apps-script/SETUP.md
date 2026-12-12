# Connect the RSVP form to the Google Sheet

When this is set up, every RSVP:
- adds a row to the guest-list sheet
- emails **weddingeven2026@gmail.com** with the guest's reply. Hit Reply to answer the guest directly.
- emails the **guest** a confirmation with their RSVP and the wedding details (date, times, venue, map, dress code)

Do this once, signed in to Google as **weddingeven2026@gmail.com** (the account that owns the sheet). It takes about 5 minutes.

## 1. Add the script to the sheet
1. Open the guest-list sheet:
   https://docs.google.com/spreadsheets/d/1gyYvW4QUpVi64_BtzqlUINa2uXvOd8v1PE4Ku9ncI3A/edit
2. Click **Extensions → Apps Script**.
3. Delete everything in the `Code.gs` editor. Then paste in the full contents of `apps-script/Code.gs` from this project.
4. Click the 💾 **Save** icon.

## 2. Set up the column headers
1. In the function dropdown at the top (next to **Debug**), choose **`setupSheet`**, then click **▶ Run**.
2. Google asks for permission. Click **Review permissions** and pick weddingeven2026@gmail.com.
3. You'll see a warning that Google hasn't verified the app. Click **Advanced**, then **Go to … (unsafe)**, then **Allow**.
   (This is normal for your own script. It only gets access to this sheet and to sending emails as you.)
4. Go back to the sheet. Row 1 now has these headers:
   **Timestamp · Full Name · Email · Attendance · No. of Guests · Message for the Couple · Submitted From**
5. Optional: choose **`testEmails`** and click **▶ Run**. Two sample guest confirmations (one "accepts", one "declines") arrive in your inbox so you can see what guests will get.

## 3. Publish it as a web app
1. In Apps Script, click **Deploy → New deployment**.
2. Click the ⚙️ gear next to "Select type" and choose **Web app**.
3. Fill in the settings:
   - Description: `RSVP`
   - Execute as: **Me (weddingeven2026@gmail.com)**
   - Who has access: **Anyone**. This is required so guests can submit without signing in.
4. Click **Deploy**, then copy the **Web app URL**. It looks like
   `https://script.google.com/macros/s/AKfy…/exec`.
5. Optional check: open that URL in a browser. You should see `{"ok":true,"service":"Carlo & Angeline RSVP"}`.

## 4. Put the URL into the website
In `index.html`, find this line:
```js
const RSVP_ENDPOINT = '';
```
Paste the URL between the quotes, then save. (Or send the URL to Claude to paste in.)

## Already set this up before?
If an older version of the script is already deployed:
1. Paste the new `Code.gs` over the old one and save.
2. Run **`setupSheet`** again. It adds the new **Email** column, and Google asks you to approve permissions again.
   Any RSVP rows already in the sheet were saved without an email, so move their cells one column right (from column C onward) to line them up.
3. Go to **Deploy → Manage deployments → ✏️ Edit**, set Version to **New version**, then click **Deploy**. The URL stays the same.

## Good to know
- **Who gets notified:** change `NOTIFY_EMAIL` at the top of the script. Separate several addresses with commas (`'a@gmail.com,b@gmail.com'`), or use `''` to turn notifications off.
- **Guest confirmations:** they come from weddingeven2026@gmail.com under the name "weddingevent2026" (change `SENDER_NAME` to rename it). When a guest replies, it goes to `NOTIFY_EMAIL`. Set `SEND_GUEST_CONFIRMATION = false` to stop them.
- **Wedding details in the email:** edit the `WEDDING` block at the top of the script.
- **Daily limit:** a free Gmail account can send about 100 emails a day. Each RSVP uses 2 (one to you, one to the guest), so that's about 50 RSVPs a day. If you hit the limit, the RSVP is still saved to the sheet.
- **If you edit the script later**, go to **Deploy → Manage deployments → ✏️ Edit**, set Version to **New version**, then click **Deploy**. This keeps the same URL, so the website doesn't need changing.
- Until the URL is pasted in, the **Send RSVP** button opens the guest's email app instead, so no reply is lost.
