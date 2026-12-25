# Connect the Google Sheet

1. At [sheets.new](https://sheets.new), make a Sheet and name it "SciOly progress".
2. Choose Extensions > Apps Script. Delete what is there, paste all of `Code.gs`, and save.
3. Choose Deploy > New deployment. Click the gear and pick Web app.
4. Set "Execute as" to **Me** and "Who has access" to **Anyone**. Click Deploy.
5. Click Authorize access and pick your account. If Google says the app isn't verified, choose Advanced, then continue. The script is your own, and it can open only this one Sheet.
6. Copy the Web app URL. It ends in `/exec`. Put it in `site/data/settings.json` as `"api"`.

After changing `Code.gs` later: Deploy > Manage deployments > pencil > Version: New version > Deploy. This keeps the same URL.

Answer keys never go in this Sheet. They get their own private one.
