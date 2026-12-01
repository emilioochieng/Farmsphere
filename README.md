# FarmSphere Website

A responsive public-facing website for FarmSphere, connected to the three existing Google Forms.

## Files
- `index.html` — page structure and application form links
- `styles.css` — responsive visual design
- `script.js` — mobile navigation and current-year footer

## Existing application forms connected
- Farmer registration: https://docs.google.com/forms/d/e/1FAIpQLSdQoAIMM_W8DYtPE3gI1t67eWiu5RAzNixIlMJLetRo2Mhovw/viewform
- Investor application: https://docs.google.com/forms/d/e/1FAIpQLSdO-_cAYli7hilrMbHG3P2r63edNAyYcRIc-aaqNp6wFTSVUQ/viewform
- Partnership application: https://docs.google.com/forms/d/e/1FAIpQLSeYbbRcZwKOcrOwZsavdQrkrzRGK2rd96EmXVbnH4qQuFLDrA/viewform

## Preview locally on Mac
1. Download and unzip the project.
2. Open the `farmsphere-website` folder in VS Code.
3. Open `index.html` in a browser. Alternatively, install the VS Code Live Server extension, right-click `index.html`, and select **Open with Live Server**.

## Publish with GitHub Pages
1. Create a GitHub repository named `farmsphere` (or use a repository you already created for this website).
2. Upload all three website files (`index.html`, `styles.css`, `script.js`) to the repository root.
3. In GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select branch `main` and folder `/ (root)`, then click **Save**.
6. Wait for GitHub Pages to publish and open the URL shown in the Pages section.

## Important notes before public launch
- The website links to the existing Google Forms; form submissions continue to be collected in the Google Sheets response workbook configured in Google Forms.
- Confirm that each Google Form is published and accepts responses from the intended audience.
- The phone number and email shown in the website are the FarmSphere contact details supplied for this project.
- Replace the sample external photo URLs if you prefer locally hosted, licensed images. Internet access is required to load the current remote photos and Google Fonts.
- Add a proper privacy notice and confirm data-protection obligations before collecting applications publicly.
- This is the initial public website, not yet a secure admin dashboard or custom database. Do not place private applicant information in the website code.
