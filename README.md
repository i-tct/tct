<p align="center"><img src="https://t-ct.org/media/tct.png" alt="TCT" width="80"></p>

# TCT

TCT is a Rust-powered WhatsApp bot manager for personal chats and group administration. Use the dashboard to manage sessions and the language command to choose how the bot replies.

[Latest release](https://github.com/i-tct/tct/releases/latest) · [Documentation](https://t-ct.org/docs/) · [Plugins](https://t-ct.org/docs/plugins) · [Support](https://t.me/TheCarlTech)

**Looking for ManyFile?** Visit the [Android file manager](manyfile/) for APKs, installation steps and [translations](manyfile/languages/).

## Get started

1. Use the **Get Session ID** button below to pair your WhatsApp account. Keep your session ID private.
2. Choose a platform and follow its setup guide.
3. [Set up the dashboard](https://youtu.be/XxxZQ-Jd5ac) to manage your bot.

<p align="center">
<a href="https://t-ct.org/pair/qr">
  <img src="https://t-ct.org/media/getsessionid.png" alt="Get Session ID" width="320" />
</a>
</p>

| Platform | Setup |
| --- | --- |
| Android | [Get TCTApp on Google Play](https://play.google.com/store/apps/details?id=com.tct.bot) |
| Linux / VPS | [Installation guide](https://t-ct.org/vps/) · [TCT Process Manager](https://t-ct.org/docs/tct-pm) |
| Windows | [Installation guide](https://t-ct.org/windows/) · [Download ZIP](https://t-ct.org/dl/tct-windows.zip) |
| Heroku | [Deploy](https://t-ct.org/heroku/) and adjust `formation` in [app.json](app.json) for your plan. |
| Render | [Deploy on Render](https://t-ct.org/render/) |
| Web panel | [Open panel](https://t-ct.org/panel/) |

<details>
<summary>Linux and Windows installation commands</summary>

Review the installer for your platform before running it.

**Linux (Debian or Ubuntu)**

```bash
bash <(curl -fsSL https://t-ct.org/dl/vps)
```

**Windows (PowerShell as administrator)**

```powershell
irm https://t-ct.org/dl/windows | iex
```

</details>

<!-- . -->

## Bot languages

Use `.lang` followed by a language code. For example, send `.lang sw` to switch to Swahili.

| Language | Code | Language | Code | Language | Code |
| --- | --- | --- | --- | --- | --- |
| Arabic | `ar` | English | `en` | French | `fr` |
| Hindi | `hi` | Indonesian | `id` | Portuguese | `pt` |
| Russian | `ru` | Spanish | `es` | Swahili | `sw` |

## Dashboard

<p>
  <img src="https://t-ct.org/media/dash1.jpg" width="30%" alt="TCT dashboard preview 1">
  <img src="https://t-ct.org/media/dash2.jpg" width="30%" alt="TCT dashboard preview 2">
  <img src="https://t-ct.org/media/dash3.jpg" width="30%" alt="TCT dashboard preview 3">
</p>

[WhatsApp channel](https://t-ct.org/s/wa) · [Telegram](https://t.me/TheCarlTech) · [Donate](https://t-ct.org/donate/) · [License](LICENSE.md)
