# SemakLink MY

SemakLink MY is a trilingual (Bahasa Melayu / English / 中文) Malaysia scam and phishing link checker. Paste a suspicious WhatsApp, SMS, or social-media link — or the whole message — and the server inspects the destination before you tap it.

**Live demo:** [https://semaklink.apps.grok.bot](https://semaklink.apps.grok.bot)

## Features

- Instant language switcher for Bahasa Melayu, English, and 中文
- Extracts the first URL from a pasted WhatsApp or SMS message
- Malaysian bank, e-wallet, and government lookalike detection, including official-domain matches
- URL red-flag checks for raw IPs, `@` credential tricks, punycode/IDN hosts, suspicious TLDs, APK/executable downloads, and common shorteners
- Safe redirect unrolling (up to 5 hops) with SSRF protection against private, loopback, link-local, and metadata addresses
- HTTPS/TLS certificate check, RDAP domain-age lookup, and DNS resolution status
- Traffic-light verdicts with a plain-language signal breakdown
- Safety guidance for NSRC **997** and PDRM [SemakMule](https://semakmule.rmp.gov.my)
- Copy-warning button for WhatsApp, plus local-only recent check history in the browser

## Local development

```bash
npm install
npm test
npm run dev
```

Then open [http://127.0.0.1:3000](http://127.0.0.1:3000).

For a production build:

```bash
npm run build
npm start
```

## Disclaimer

Automated checks cannot catch 100% of scams. SemakLink MY is an independent open-source tool. It is not affiliated with any government agency, PDRM, NSRC, or bank.

If you were already scammed, call NSRC **997**. NSRC never makes outbound calls to the public. You can also call your bank’s official 24/7 hotline using the number on the back of your card, and check account or phone numbers on PDRM SemakMule.

## License

This project is licensed under the [MIT License](LICENSE). Copyright (c) 2026 Jim Weng Wah.
