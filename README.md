# Skyline — Opensky Pill & Notch

A Mac-inspired look for [Opensky](https://github.com/saadkamal/opensky) on Windows. It replaces the blue bar at the top of your screen with a black **floating pill** or a **notch**, with springy animations and a shortcut for talking.

You keep using the official Opensky app and its normal updates.

> This is an unofficial fan project. It isn't made or supported by the Opensky developers.

## Pick a style

### Floating pill

Sits just below the top edge of the screen.

![Animation: the floating pill opens, listens, works, answers and folds away](images/pill.gif)

<details>
<summary>See each state as a picture</summary>

![The floating pill while listening, working, typing, tucked away and answering](images/pill.png)

</details>

### Notch

Attached to the top edge, like the one on a MacBook.

![Animation: the notch opens, listens, works, answers and folds away](images/notch.gif)

<details>
<summary>See each state as a picture</summary>

![The notch while listening, working, typing, tucked away and answering](images/notch.png)

</details>

Want to try the animations yourself first? Download this project and open `preview.html` in your browser. It's a simple mock-up and doesn't touch Opensky.

## What you get

- **Smooth, springy animations** as it opens, closes and changes size.
- **It stays out of your way.** Over an app it folds into a thin line, and over a full-screen app or video it disappears.
- **Clicks beside it go to the app behind it.**
- **A voice shortcut and a typing shortcut** (see below).
- **Matching colors** in Settings and in the window that asks for your approval.

## Install

You need:

- Windows, with [Opensky](https://github.com/saadkamal/opensky/releases) installed
- [Node.js](https://nodejs.org) 18 or newer

Then:

1. Download **`skyline.zip`** from the [latest release](https://github.com/mozaq-st/skyline/releases/latest) and unzip it somewhere you'll keep it. The install ZIP contains the skin, scripts, and interactive preview; demo images remain on this GitHub page.
2. Double-click **`Apply pill.cmd`** or **`Apply notch.cmd`**.
3. When it asks, right-click the Opensky icon in the system tray (near the clock) and choose **Quit**.
4. Wait a few seconds. Opensky opens again with its new look.

To switch styles, run the other file. Keep the folder, because you'll need it after an Opensky update or to go back to the official look.

## Shortcuts

| Keys | What it does |
| --- | --- |
| `Ctrl` + `Space` | Start listening. Press again to stop listening, or to stop the current task. |
| `Ctrl` + `Shift` + `Space` | Open the bar to type. Press again to hide it. |

`Ctrl` + `Space` is Opensky's default shortcut. If you chose another one in its settings, that one now starts listening instead. The typing shortcut can't be changed in the settings.

**When it's a thin line:** rest your pointer on the line for a moment, or use a shortcut.

## After an Opensky update

An update brings back the official look. Run **`Apply pill.cmd`** or **`Apply notch.cmd`** again.

If the update changed the code this skin relies on, the installer says so and changes nothing. You can keep using Opensky with its official look until the skin is updated.

## Go back to the official look

Double-click **`Remove skin.cmd`** and quit Opensky when it asks.

## If something goes wrong

| What you see | What to do |
| --- | --- |
| "Waiting for Opensky to close" doesn't go away | Closing the bar isn't enough. Quit Opensky from its tray icon, which may be behind the `^` arrow. |
| "Install Node.js" | Install it from [nodejs.org](https://nodejs.org), then try again. |
| "The skin no longer fits" | Opensky has changed. Nothing was modified, but the skin needs an update. |
| "The backup is missing" | Install Opensky again from its [releases page](https://github.com/saadkamal/opensky/releases), then apply the skin again. |
| The typing shortcut does nothing | Another app is probably using `Ctrl` + `Shift` + `Space`. |
| Opensky doesn't start | Run `Remove skin.cmd`, or install Opensky again. |

## Is it safe?

Opensky can control your computer, so it's fair to ask. The skin:

- changes how the bar looks, where it sits and what the shortcuts do
- doesn't change what Opensky may do, or when it asks for your approval
- doesn't collect anything or connect to the internet
- saves a backup of the official file next to the original before its first change

It works by editing Opensky's `app.asar` file on your computer. Everything it changes is listed in [`patch.mjs`](patch.mjs), so you can check it yourself.

## Good to know

- Tested with **Opensky 0.9.20 on Windows 11**, on one screen at 125% scaling. Other setups may work but haven't been tested.
- The bar can't be dragged to another spot while the skin is on.
- If you have Reduce Motion turned on, the animations are skipped.

## What's in the folder

| File | What it's for |
| --- | --- |
| `Apply pill.cmd`, `Apply notch.cmd` | Put a style on Opensky |
| `Remove skin.cmd` | Go back to the official look |
| `preview.html` | A mock-up to try in your browser |
| `skin/` | The look and the animations |
| `patch.mjs`, `apply.mjs` | The installer |
| `images/` | Demo animations and screenshots (repository only; not included in the install ZIP) |

## Credits

[Opensky](https://github.com/saadkamal/opensky) is made by Saad Kamal and its contributors, and is available under the MIT license. All credit for the app goes to them.

The pill and notch skin is by Moji.

## License

[MIT](LICENSE). You're free to use, change and share this skin, as long as you keep the license notice with it.
