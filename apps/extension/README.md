# UIDeck Chrome Extension

Clip UI component library homepages straight into your visual UIDeck vault.

## Install

1. Download the latest `.zip` from this repo's **Releases** page.
2. Unzip it into a permanent folder (do not delete or move it afterwards).
3. Open `chrome://extensions` in Chrome.
4. Enable **Developer mode** (top right).
5. Click **Load unpacked** and select the unzipped folder.

## Connect

Open [UIDeck](https://uideck.itsandika.my.id), then:

- **Account Menu → Connect Extension → Connect Chrome Extension** — one click, no copy-paste.
- Or click **Generate** in the **Personal Token** field, copy it, and paste it into the extension popup.

The token is stored only in `chrome.storage.local` and can be revoked in UIDeck at any time.

## Update

1. Download the new `.zip` from the **Releases** page.
2. Unzip it and overwrite the files in the same folder.
3. Click **Reload** on the extension card in `chrome://extensions`.

Your token and settings are kept across updates.

## Notes

- **Pinned Extension ID:** `lkmokbkkcljiemdfbfpenakphagjalaa`. The manifest ships a fixed public `key`, so every unpacked install gets the same ID and 1-click connect keeps working across updates and reinstalls.
- **Developer mode banner:** Chrome shows its normal "Disable developer mode extensions" notice on startup. Click **Cancel** to keep the extension loaded.
- **Default origin:** The extension connects to `https://uideck.itsandika.my.id`. A local `http://localhost:3000` origin is also allowed for development.
