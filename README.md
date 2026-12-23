# IITGN Athletics Directory

A zero-cost, zero-build member and alumni directory for the IIT Gandhinagar
Athletics team. Captains manage the roster from a Google Sheet, and the public
website updates automatically without running servers or build tools.

## How the directory works

The directory connects four free tools so non-technical captains can run it
end to end:

- **GitHub Pages** hosts the static two-page website (`index.html` for the
  landing hero and team/alumni directory, `medals.html` for the dedicated
  Inter-IIT Medal Winners page, plus `styles.css`, `app.js`, `data.json`,
  `medals.json`, and `assets/`).
- **Google Sheets** acts as the team database where captains review, edit,
  approve, or hide profiles.
- **Google Apps Script** (`scripts/apps_script.gs`) receives new profile
  submissions from the website form, saves them to the Sheet, uploads profile
  photos to GitHub, and triggers a website refresh.
- **GitHub Actions** (`.github/workflows/sync-directory.yml`) runs
  `scripts/sync_sheet.py` whenever the Sheet updates, regenerates `data.json`,
  and commits the changes back to GitHub Pages.

<!-- prettier-ignore -->
> [!NOTE]
> Until you configure `APPS_SCRIPT_URL` in `app.js`, the website runs in demo
> mode and saves new form submissions only in your browser for preview.

## One-time setup guide

Complete these four steps once to launch the live directory for your club.

### 1. GitHub organization, repository, and Pages (Done)

This repository is already hosted under the **`iitgn-athletics`** GitHub
organization and published with GitHub Pages from the `main` branch (`/ (root)`):

- Repository: `https://github.com/iitgn-athletics/iitgn-athletics-directory`
- Live site: `https://iitgn-athletics.github.io/iitgn-athletics-directory/`

### 2. Set up the Google Sheet and publish as CSV

The sync script reads approved members directly from a published CSV feed of
your Google Sheet.

1. Create a new Google Sheet (for example, `IITGN Athletics Directory`).
2. In row 1, add these exact 14 column headers in order:

| Column | Header | Expected values |
| :--- | :--- | :--- |
| A | `Full Name` | Member's full name |
| B | `Status` | `current` or `alumni` |
| C | `Graduation Year` | 4-digit graduation year (for example, `2027`) |
| D | `Program` | `BTech`, `BTech Dual Major`, `MTech`, `MSc`, `MA`, `PhD`, optionally with branch |
| E | `Category` | Comma-separated disciplines (for example, `Sprinter, Jumper`) |
| F | `Events` | Events list (for example, `100m, Long Jump`) |
| G | `Personal Best` | Optional PB (for example, `100m: 11.2s`) |
| H | `Inter-IIT Medals` | Optional medal highlight (e.g., `Gold: 4x400m Relay (2026)`) |
| I | `Phone` | 10-digit or `+91` phone number |
| J | `Show Phone` | `Yes` or `No` |
| K | `Photo Filename` | Auto-filled on website upload (e.g., `rohan-sharma-2026.jpg`), or optional |
| L | `LinkedIn` | Full LinkedIn profile URL (optional) |
| M | `Instagram` | Instagram profile URL or `@username` (optional) |
| N | `Approved` | `Yes` to show on the site, `No` to hide |

3. Go to **File** → **Share** → **Publish to web**.
4. Choose your roster sheet tab (not **Entire Document**) and select
   **Comma-separated values (.csv)** as the format.
5. Click **Publish** and copy the generated CSV URL.

### 3. Deploy Google Apps Script

Apps Script powers both the website submission form and the **Publish to
Website** button inside your Google Sheet.

1. In your Google Sheet, open **Extensions** → **Apps Script**.
2. Replace the default code with the contents of `scripts/apps_script.gs` from
   this repository and save the project.
3. Reload your Google Sheet once so the custom **Athletics Directory** menu
   appears in the toolbar.
4. On GitHub, generate a fine-grained personal access token (PAT) scoped to
   this repository with **Contents: Read and write** permission.
5. Back in Apps Script, open **Project Settings** → **Script Properties** and
   add these three properties:
   - `GITHUB_TOKEN`: Your fine-grained GitHub PAT.
   - `GITHUB_OWNER`: `iitgn-athletics`
   - `GITHUB_REPO`: `iitgn-athletics-directory`
6. Click **Deploy** → **New deployment**, select **Web app**, set
   **Execute as** to **Me**, and set **Who has access** to **Anyone**.
7. Click **Deploy**, authorize the requested permissions, and copy the Web App
   URL.
8. Open `app.js` in your repository, replace
   `REPLACE_WITH_YOUR_APPS_SCRIPT_WEB_APP_URL` in `APPS_SCRIPT_URL` with your
   Web App URL, and commit the change to `main`.

### 4. Add the GitHub Actions secret

GitHub Actions uses the published CSV URL to pull the latest Sheet data into
`data.json`.

1. Open your repository on GitHub and go to **Settings** →
   **Secrets and variables** → **Actions**.
2. Click **New repository secret**.
3. Set **Name** to `SHEET_CSV_URL`.
4. Paste the published Google Sheet CSV URL from step 2 into **Secret**, then
   click **Add secret**.

## Day-to-day moderation

Captains manage all member updates from the Google Sheet without touching code.
When someone submits a profile through the website, Apps Script adds or updates
their row with `Approved` set to `Yes` and triggers a site rebuild
automatically.

To moderate or edit entries manually:

- **Edit details:** Update any cell directly in the Google Sheet (for example,
  fixing a typo, updating a personal best, or changing `Show Phone` to `No`).
- **Hide a profile temporarily:** Change `Approved` in the `Approved` column from `Yes` to
  `No`. The row stays in your Sheet, but the sync script excludes it from the
  website.
- **Remove a profile permanently:** Delete the member's row from the Sheet.
- **Publish your changes:** In the Google Sheet toolbar, click
  **Athletics Directory** → **Publish to Website**. Wait about 30 seconds for
  GitHub Actions to regenerate `data.json` and update the live page.

### How to add Inter-IIT Medal Winners (podium photos, videos & relay legs)

1. **Highlight on profile cards:** Add the athlete's medal in the `Inter-IIT Medals` column of the Google Sheet (e.g., `Gold: 4x400m Relay (2026)`) and click **Publish to Website**.
2. **Add podium photos & race videos to the Inter-IIT Medal Winners page (`medals.html`):**
   - Upload your podium photo (`.jpg`) and race video (`.mp4`, keep under ~50 MB for GitHub) into `assets/medals/` in the repository.
   - Add an entry to `medals.json`:

```json
{
  "entries": [
    {
      "year": 2026,
      "medal": "Gold",
      "event": "Men's 4x400m Relay",
      "meet": "Inter-IIT Sports Meet 2026",
      "podiumPhoto": "assets/medals/inter-iit-2026-relay-podium.jpg",
      "video": "assets/medals/inter-iit-2026-relay.mp4",
      "summary": "Short description of the race and squad.",
      "legs": [
        { "leg": "Leg 1", "athlete": "Athlete One", "note": "49.8s" },
        { "leg": "Leg 2", "athlete": "Athlete Two", "note": "49.2s" },
        { "leg": "Leg 3", "athlete": "Athlete Three", "note": "50.1s" },
        { "leg": "Leg 4", "athlete": "Abhitej Singh Bhullar", "note": "48.9s anchor" }
      ]
    }
  ]
}
```

### How members submit photos

Members do **not** need GitHub access or a separate Google Form to upload a photo:

1. On the website, they click **`+ Add / Update Profile`** and pick an image in **Profile Photo**.
2. Their browser automatically center-crops and compresses it to a `400×400` JPEG (`< 60 KB`).
3. On submit, `apps_script.gs` commits the image to `assets/photos/<name>-<batch>.jpg` in this GitHub repository, fills in `Photo Filename` in the Sheet, and triggers the site rebuild (~30 seconds).
4. If a captain adds a photo manually instead, upload the image to `assets/photos/` in GitHub and put its exact filename in the `Photo Filename` column.

## Annual graduation handoff checklist

Run this 5-step checklist every year when outgoing captains hand over the team
to incoming captains:

1. **Add incoming captains:** Grant **Admin** or **Maintain** access to two
   incoming captains in the GitHub organization, and give them **Editor**
   access to the Google Sheet.
2. **Rotate the GitHub token:** Have an incoming captain generate a new
   fine-grained GitHub PAT scoped to **Contents: Read and write** for this
   repository, and update `GITHUB_TOKEN` in Apps Script **Project Settings** →
   **Script Properties**.
3. **Verify automatic June graduation rollover:** Anyone whose `Batch Year`
   (Graduation Year) is on or before the current year automatically moves to
   **Alumni** after June (both on the website and via the scheduled July 1
   GitHub Action). Only update a row's `Batch Year` if someone extended their
   program.
4. **Publish and verify:** Click **Athletics Directory** →
   **Publish to Website** in the Sheet, wait about 30 seconds, and confirm that
   the live GitHub Pages site shows the updated **Current Team** and **Alumni**
   tabs.
5. **Clean up access and links:** Update the directory link in the team
   WhatsApp group description if needed, and remove outgoing captains' write
   access to the GitHub repository and Google Sheet if appropriate.
