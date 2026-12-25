# Troubleshooting

| Symptom | Action |
|---|---|
| npm blocked in PowerShell | Run npm.cmd from the extracted directory. Confirm node -v is 24. |
| Java missing, port occupied or download interrupted | Install JDK 21, close the old local app, check ports 8080 and 4100. Remove only the damaged local data/firestore.jar and retry. Keep checksum verification. |
| Permission denied lines in tests | Expected during rules rejection tests. Check final pass and fail counts. |
| Unavailable API | Verify emulator startup, origin and server terminal. Use 127.0.0.1 rather than another hostname. |
| Sign-in rejected | Check allowed domain, verified email, phone link, app attestation, MFA age and authoritative server time. |
| 409 | Refresh state, check price, inventory or claim status before retrying. |
| Upload error | Try a single JPEG, PNG or WebP, 5 MiB or smaller and at most 16 megapixels. Verify bucket permissions and clock. |
| Missing chat update | Return to the chat list, reconnect and check membership, block status and proxy timeout. |
| Missing browser executable | Run npx playwright install chromium or set CHROMIUM_PATH to a trusted Chromium executable. |
| CSP failure | Check exact staging hosts against firebase.json. Add a specific verified origin only. |
