# Publish ForgeTrack with GitHub Pages

ForgeTrack is a static PWA. GitHub Pages is free for public repositories on GitHub Free, but the published website and source repository will be public.

The preferred setup is to keep this same repository, `ClementLh/forge-track`, and clean its Git history before changing its visibility. The current files have been sanitized to use neutral defaults, but older commits in the existing history contain personal strength references and programme details. **Do not change the repository visibility to Public until the history has been replaced.**

## 1. What has been prepared

- Personal max records are no longer seeded into a new installation.
- The shipped weekly programme is now a neutral seven-day template.
- Personal exercise selections are not shipped as default templates.
- The Vite/PWA configuration detects the GitHub Pages project path automatically.
- A GitHub Actions workflow builds, tests and deploys the application.
- The workflow runs only when the repository is public.

The repository currently has one branch (`main`) and no Git tags. This makes the history cleanup more straightforward.

## 2. Make a private backup of the current repository

Before rewriting history, make a private local mirror. It contains the old commits and must never be uploaded or shared publicly.

From a terminal on your personal computer:

```bash
git clone --mirror https://github.com/ClementLh/forge-track.git forge-track-private-backup.git
```

Keep `forge-track-private-backup.git` somewhere private. Do not put it inside a public repository or upload it to GitHub.

## 3. Replace the Git history with one clean commit

This deliberately removes the old commit history from the published branch. The current working tree (the sanitized latest files) is preserved.

First, make a normal working clone:

```bash
git clone https://github.com/ClementLh/forge-track.git forge-track
cd forge-track
git checkout main
git pull origin main
```

Then create a new orphan branch and commit the current files:

```bash
git checkout --orphan clean-public
git add -A
git commit -m "chore: publish privacy-sanitized ForgeTrack"
```

Check that the new branch contains the application files and the privacy-safe defaults. Then replace the remote `main` branch:

```bash
git push --force origin clean-public:main
```

This is a destructive history rewrite: anyone with an old clone will need to clone the repository again. Keep the private mirror backup in case you need to recover the old development history.

Verify that the `main` history contains only the sanitized snapshot and subsequent privacy-safe documentation commits, and that no other branches or tags expose the old history. If GitHub shows old commit pages or cached references after the rewrite, keep the repository private and contact GitHub Support before making it public.

## 4. Final privacy review before changing visibility

On GitHub, while the repository is still private:

1. Review the current files and search for personal max values, programme exercise selections, workout exports, measurements, names, email addresses, tokens or other private material.
2. Check that no JSON backups, local database files, screenshots or personal exports are tracked.
3. Check **Branches** and **Tags**: only the sanitized `main` branch should remain, with no old tags.
4. Check **Actions** and repository settings for anything that could publish artifacts containing private data.

Only after these checks, go to **Settings → General → Danger Zone → Change repository visibility → Make public** and confirm the change.

A history rewrite removes old commits from the active branch, but cannot retract copies previously cloned or downloaded by other people. In this case the repository has been private, so there should not be public clones; still, do not treat a public repository as a place for personal training data.

## 5. Enable GitHub Pages

After the repository is public:

1. Go to **Settings → Pages**.
2. Under **Build and deployment**, select **GitHub Actions** as the source.
3. Open the **Actions** tab and check the workflow named **Deploy ForgeTrack to GitHub Pages**.
4. The workflow runs automatically after the visibility change only if a push occurs; if it does not start, use **Actions → Deploy ForgeTrack to GitHub Pages → Run workflow**.
5. Wait for the workflow to complete successfully. The deployment URL will appear in the run and under **Settings → Pages**.

The expected URL format for this repository is:

`https://clementlh.github.io/forge-track/`

## 6. Install on Android

1. Open the published HTTPS address in Chrome.
2. Open the browser menu (three dots).
3. Choose **Install app** or **Add to Home screen**, then confirm.
4. Launch ForgeTrack from its new home-screen icon.

## 7. Install on iPhone

1. Open the published HTTPS address in Safari.
2. Tap **Share**.
3. Choose **Add to Home Screen**, then **Add**.
4. Launch ForgeTrack from its new home-screen icon.

## 8. Privacy model and limits

- ForgeTrack has no user account, no remote database, no analytics SDK and no application API that uploads training records.
- Workouts, maxes, measurements, active drafts and the editable programme are stored in the browser on the current device (IndexedDB/local storage).
- The public site serves the application code only. Visitors cannot read another visitor's browser storage through the website.
- GitHub Pages itself is public. GitHub may log visitor IP addresses for security. Do not treat the website as private or access-controlled.
- A JSON backup contains personal training information. Keep it private: do not commit it, upload it to the public repository, or share it publicly.
- When you manually attach an export to ChatGPT, that file is shared with ChatGPT as part of that conversation. This is separate from ForgeTrack's local storage.
- Data is not synchronized between PC and phone. Export a backup from the PC and import it on the phone to transfer your programme, maxes, history, measurements and active draft. Keep an additional copy in a private location.

## 9. Updates

The Pages workflow runs after each push to `main` and can also be started manually from **Actions → Deploy ForgeTrack to GitHub Pages → Run workflow**. The PWA service worker checks for new app versions.

## Troubleshooting

- If the build fails, open the failed Actions run and inspect the test/build step. The workflow uses Node.js 22, `npm install`, `npm test` and `npm run build`.
- If the app does not offer installation, open the published HTTPS URL in Chrome (Android) or Safari (iPhone), not inside an in-app browser.
- If the page is blank, check that the URL includes `/forge-track/` and that the deployment workflow completed successfully.
