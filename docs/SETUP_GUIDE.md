# Windows first run

Use a separate test folder. Software and emulation have no cloud usage charge. An internet connection is needed for packages and the first emulator download. Never enter customer or banking data locally.

1. In a browser visit https://nodejs.org/en/download and install Node.js 24 for Windows x64 with npm and PATH enabled. Visit https://adoptium.net/temurin/releases/ and install Temurin 21 JDK for your Windows architecture. Select Add to PATH. Git for Windows is optional for running the ZIP. Close and reopen PowerShell.
2. Right-click the ZIP → Extract All. Open the extracted folder containing package.json. In Explorer’s address bar type powershell and press Enter. Run these separately.

```powershell
node -v
npm.cmd -v
java -version
curl.exe --version
npm.cmd ci
npm.cmd run dev
```

Expect v24, an npm version, Java 21, curl and a package installation summary. The last command builds the interface and starts Java and Node on this computer. Wait for the Makers & Muse address. Visit http://127.0.0.1:4100 using exactly this host. The instructions in README.md walk through a full order. Use two different browser profiles for chat testing. Closing the server discards emulator records. Stop with Ctrl+C before tests.

3. In the same folder run `npm.cmd test`. This launches a clean emulator and checks its permissions plus the API. For the browser workflow run `npx.cmd playwright install chromium` then `npm.cmd run browser`. Each suite uses dummy accounts. A successful run reports zero failed tests and a final Chromium PASS line. Reinstall with npm.cmd ci after changing versions.
4. For Linux use the same commands without .cmd and with curl, JDK 21 and Node 24 installed. For cloud setup see DEPLOYMENT.md. Local demo identities must stay on your computer. Keep the emulator port closed externally.

Common failures are covered in TROUBLESHOOTING.md. Windows checks used existing dependencies and the cached emulator. If Playwright Chromium is missing and Edge is installed, set `$env:CHROMIUM_PATH = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"` in PowerShell before running `npm.cmd run browser`.
