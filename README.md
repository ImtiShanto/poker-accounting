# Poker Accounting

A browser-based cash game ledger for poker nights.

## Features

- Track player buy-ins, cash-outs, and net results.
- See session totals, table difference, and player count instantly.
- Save the current session in browser local storage.
- Reset the session or export the ledger as CSV.

## Run

Open `index.html` in a browser.

For mobile testing, start a local server from this folder and open it on your phone over the same Wi-Fi network:

```bash
python3 -m http.server 8000
```

Then visit `http://<your-computer-ip>:8000` from your mobile browser.

No build step or package install is required for the web version.

## Mobile app

A native mobile app shell is available in the `mobile/` folder. It uses Expo and can be opened on your phone with Expo Go.

To run it:

```bash
cd mobile
npm install
npm start
```

Then scan the QR code with Expo Go on your phone.

## Flutter app

A native Flutter app is available in the `flutter_app/` folder. Install Flutter on your machine, then run:

```bash
cd flutter_app
flutter pub get
flutter run
```
