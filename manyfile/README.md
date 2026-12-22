<p align="center"><img src="assets/manyfile-banner.png" alt="ManyFile: a fast file manager for Android" width="100%"></p>

# ManyFile

**ManyFile** is a modern Android file manager by TCT, focused on fast file operations, powerful tools, local and remote storage, and an uncluttered interface.

Its releases, checksums, translations and optional components are published in this repository. The application source code is maintained separately and is not included here.

## Download ManyFile

Open the **[ManyFile release](https://github.com/i-tct/tct/releases/tag/manyfile)** and download the ManyFile APK for your phone:

| File | For |
|---|---|
| `manyfile-<version>-arm64-v8a.apk` | 64-bit phones: almost every phone from 2017 on. **Choose this one if unsure.** |
| `manyfile-<version>-armeabi-v7a.apk` | Older 32-bit phones |

Each APK holds only what its kind of phone needs, so the download is smaller.

Not sure which phone you have? Try the 64-bit APK first: if Android says the app isn't compatible or can't be installed, take the 32-bit one.

Also in that release:

- `manyfile-media-engine-<version>-arm64-v8a.apk`: the optional Media Engine (64-bit phones only)
- `.sha256` files: SHA-256 checksums for verifying downloads

For most users, only the ManyFile APK is required. ManyFile's own updates pick the right APK for the phone.

## ManyFile Media Engine

The **Media Engine** is an optional companion component used for advanced media functionality: Media Downloader and cutting songs.

It includes components such as:

- yt-dlp
- CPython
- FFmpeg / FFprobe
- a JavaScript runtime (QuickJS)

The Media Engine is kept separate so the main ManyFile application can remain lightweight. It runs on 64-bit phones only; on 32-bit phones ManyFile works without it. Cloud drives (Google Drive, OneDrive and MEGA) are part of ManyFile itself.

It does not appear as a normal standalone application in the Android launcher. ManyFile communicates with it directly, and only with an engine signed with the same key as ManyFile itself.

ManyFile downloads the right Media Engine automatically (on Wi-Fi; on mobile data it asks first) and asks before installing it. It can also be installed from Media Downloader inside ManyFile, or by hand from the release.

## Installing ManyFile

1. Download the ManyFile APK for your phone from the **[ManyFile release](https://github.com/i-tct/tct/releases/tag/manyfile)** (see [Download ManyFile](#download-manyfile)).
2. Open the APK on your Android device.
3. Allow installation from the browser/file manager if Android asks.
4. Install ManyFile.

Updates can also be found and installed from inside ManyFile: Settings → About → Check for updates.

## Verify a ManyFile download

The release includes a `.sha256` file next to each APK.

Replace `VERSION` with the release version and use the architecture you downloaded.

```bash
sha256sum manyfile-VERSION-arm64-v8a.apk
cat manyfile-VERSION-arm64-v8a.apk.sha256
```

Both lines must show the same checksum. ManyFile checks it automatically when it downloads an update or the Media Engine.

## ManyFile languages

ManyFile is in English. Other languages are downloaded inside the app, from the [`languages`](languages/) folder of this repository:

- `languages/languages.json` lists the languages that can be downloaded;
- `languages/strings-<code>.xml` holds one language's texts, in Android's `strings.xml` format, with the same names as the English ones;
- `languages/strings-en.xml` is the English template to translate from.
