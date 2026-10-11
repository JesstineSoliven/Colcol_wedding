# Connect the RSVP form to the Google Sheet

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
   (This is normal for your own script. It only gets access to this sheet and to sending you emails.)
4. Go back to the sheet. Row 1 now has these headers:
   **Timestamp · Full Name · Attendance · No. of Guests · Message for the Couple · Submitted From**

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

## Good to know
- Each RSVP adds one row to the sheet and emails weddingeven2026@gmail.com. To turn the emails off, set `NOTIFY_EMAIL = ''` in the script.
- **If you edit the script later**, go to **Deploy → Manage deployments → ✏️ Edit**, set Version to **New version**, then click **Deploy**. This keeps the same URL, so the website doesn't need changing.
- Until the URL is pasted in, the **Send RSVP** button opens the guest's email app instead, so no reply is lost.
