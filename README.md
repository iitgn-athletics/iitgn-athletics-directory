# IITGN Athletics Directory

A zero-cost, zero-build member and alumni directory for the IIT Gandhinagar
Athletics team. Captains manage the roster from a Google Sheet, and the public
website updates automatically without running servers or build tools.

## How the directory works

The directory connects four free tools so non-technical captains can run it
end to end:

- **GitHub Pages** hosts the static website (`index.html`, `styles.css`,
  `app.js`, `data.json`, and `assets/photos/`).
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

### 1. Create the GitHub organization and repository

You host the website and photos in a shared club repository so ownership does
not depend on one student's personal account.

1. Create a GitHub organization for the club (for example, `iitgn-athletics`)
   and push this repository to it.
2. Open your repository on GitHub and go to **Settings** → **Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select the `main` branch and the `/ (root)` folder, then click **Save**.
5. Wait a minute for GitHub Pages to publish your site URL (for example,
   `https://iitgn-athletics.github.io/iitgn-athletics-directory/`).

### 2. Set up the Google Sheet and publish as CSV

The sync script reads approved members directly from a published CSV feed of
your Google Sheet.

1. Create a new Google Sheet (for example, `IITGN Athletics Directory`).
2. In row 1, add these exact 14 column headers in order:

| Column | Header | Expected values |
| :--- | :--- | :--- |
| A | `Full Name` | Member's full name |
| B | `Status` | `current` or `alumni` |
| C | `Batch Year` | 4-digit year (for example, `2026`) |
| D | `Program` | `BTech`, `MTech`, `PhD`, or similar |
| E | `Category` | Comma-separated disciplines (for example, `Sprinter, Jumper`) |
| F | `Events` | Events list (for example, `100m, Long Jump`) |
| G | `Personal Best` | Optional PB (for example, `100m: 11.2s`) |
| H | `Phone` | 10-digit or `+91` phone number |
| I | `Show Phone` | `Yes` or `No` |
| J | `Photo Filename` | Image filename in `assets/photos/` (optional) |
| K | `Current Location / Role` | City, company, or grad school (optional) |
| L | `LinkedIn` | Full LinkedIn profile URL (optional) |
| M | `Can Help With` | Up to 3 comma-separated mentoring topics (optional) |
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
   - `GITHUB_OWNER`: Your GitHub organization or username.
   - `GITHUB_REPO`: Your repository name.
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
- **Hide a profile temporarily:** Change `Approved` in column N from `Yes` to
  `No`. The row stays in your Sheet, but the sync script excludes it from the
  website.
- **Remove a profile permanently:** Delete the member's row from the Sheet.
- **Publish your changes:** In the Google Sheet toolbar, click
  **Athletics Directory** → **Publish to Website**. Wait about 30 seconds for
  GitHub Actions to regenerate `data.json` and update the live page.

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
3. **Move graduating seniors to alumni:** In the Google Sheet, change each
   graduating senior's `Status` from `current` to `alumni` and update their
   `Current Location / Role`.
4. **Publish and verify:** Click **Athletics Directory** →
   **Publish to Website** in the Sheet, wait about 30 seconds, and confirm that
   the live GitHub Pages site shows the updated **Current Team** and **Alumni**
   tabs.
5. **Clean up access and links:** Update the directory link in the team
   WhatsApp group description if needed, and remove outgoing captains' write
   access to the GitHub repository and Google Sheet if appropriate.
