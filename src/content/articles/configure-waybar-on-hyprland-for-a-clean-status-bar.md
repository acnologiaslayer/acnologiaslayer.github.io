---
slug: configure-waybar-on-hyprland-for-a-clean-status-bar
title: Configure Waybar on Hyprland for a Clean Status Bar
description: Build a clean Waybar 0.16 status bar for Hyprland: workspaces, system stats, volume, a calendar clock, GTK CSS styling and a custom module.
date: 2026-12-13
tags: Guide, Linux, Hyprland, Dotfiles
---

The default Waybar config is a showcase, not a bar you want to live with. It has every module switched on, icon glyphs that turn into empty boxes without the right font, and Sway modules that do nothing on Hyprland. I prefer to start from a blank file and add only what earns its place.

By the end of this guide you will have a single top bar with Hyprland workspaces, the focused window title, CPU, memory, volume, network, battery, a clock with a calendar tooltip, the system tray, and one custom module that warns you when your dotfiles repo has uncommitted changes. Everything is plain text labels, so it works with any monospace font.

I wrote this against Waybar 0.16.0 and Hyprland 0.57.2. I checked every config key against the 0.16.0 man pages, parsed the config with jsoncpp (the JSON library Waybar itself uses) and ran the stylesheet through GTK 3.24's CSS parser.

## What you need

- Hyprland running as your session. Since 0.55 Hyprland can use a Lua config, and 0.57 uses it exclusively. That affects how you autostart the bar and which Waybar version you need.
- Waybar 0.16.0 or newer. This matters on Hyprland with a Lua config: 0.16.0 is the first release that speaks Hyprland's Lua dispatch protocol, so clicking a workspace actually switches to it.
- PipeWire with WirePlumber for the volume module, and `wpctl` on your path.
- Git, if you want the dotfiles module. It expects a repo at `~/dotfiles`, the layout from my GNU Stow guide, but you can point it anywhere.

## 1. Install Waybar

On Arch, Waybar is in the extra repository and is currently at 0.16.0:

```bash
sudo pacman -S waybar
```

On Fedora it is in the official repositories:

```bash
sudo dnf install waybar
```

Check the version before going further:

```bash
waybar --version
```

If you are on Ubuntu 24.04, the archive ships 0.9.24, which is far too old for this guide. The Waybar README points to a community PPA with newer builds, or you can build from source with Meson.

## 2. Keep the defaults as reference

Packages install the default config and stylesheet in `/etc/xdg/waybar/`. Waybar looks in `~/.config/waybar/` first, so anything you put there wins. I copy the defaults under different names so I can look things up without them being loaded:

```bash
mkdir -p ~/.config/waybar/scripts
cp /etc/xdg/waybar/config.jsonc ~/.config/waybar/config.default.jsonc
cp /etc/xdg/waybar/style.css ~/.config/waybar/style.default.css
```

Waybar only loads files named `config`, `config.jsonc` and `style.css` (plus the light and dark variants), so the `.default` copies are ignored.

## 3. Write the bar layout

Create `~/.config/waybar/config.jsonc`. The format is JSON with comments allowed. Bar options sit at the top level, the three `modules-*` arrays decide placement, and each module gets its own object.

```json
{
  "layer": "top",
  "position": "top",
  "height": 30,
  "spacing": 4,
  "reload_style_on_change": true,

  "modules-left": ["hyprland/workspaces", "hyprland/submap"],
  "modules-center": ["hyprland/window"],
  "modules-right": [
    "custom/dotfiles",
    "cpu",
    "memory",
    "wireplumber",
    "network",
    "battery",
    "clock",
    "tray"
  ],

  "hyprland/workspaces": {
    "format": "{name}",
    "persistent-workspaces": { "*": 5 }
  },

  "hyprland/window": {
    "max-length": 60,
    "separate-outputs": true
  },

  "custom/dotfiles": {
    "exec": "$HOME/.config/waybar/scripts/dotfiles-status.sh",
    "return-type": "json",
    "hide-empty-text": true,
    "interval": 60,
    "signal": 8,
    "on-click": "pkill -RTMIN+8 waybar"
  },

  "cpu": {
    "interval": 5,
    "format": "cpu {usage}%",
    "states": { "warning": 70, "critical": 90 }
  },

  "memory": {
    "interval": 10,
    "format": "mem {percentage}%",
    "tooltip-format": "{used:0.1f} GiB of {total:0.1f} GiB used",
    "states": { "warning": 75, "critical": 90 }
  },

  "wireplumber": {
    "format": "vol {volume}%",
    "format-muted": "vol muted",
    "on-click": "wpctl set-mute @DEFAULT_AUDIO_SINK@ toggle",
    "scroll-step": 5
  },

  "network": {
    "interval": 10,
    "format-wifi": "wifi {essid} {signalStrength}%",
    "format-ethernet": "eth {ipaddr}",
    "format-disconnected": "offline",
    "tooltip-format": "{ifname} {ipaddr}/{cidr} via {gwaddr}"
  },

  "battery": {
    "states": { "warning": 30, "critical": 15 },
    "format": "bat {capacity}%",
    "format-charging": "bat {capacity}% chg",
    "tooltip-format": "{timeTo}"
  },

  "clock": {
    "format": "{:%a %d %b  %H:%M}",
    "tooltip-format": "<tt><small>{calendar}</small></tt>"
  },

  "tray": {
    "icon-size": 16,
    "spacing": 8
  }
}
```

A few choices worth explaining:

- `"persistent-workspaces": { "*": 5 }` always shows workspaces 1 to 5 on every monitor, even when they are empty. I like a stable row of numbers more than buttons that appear and vanish.
- `separate-outputs` makes each monitor's bar show the window focused on that monitor, not the globally focused one.
- `states` adds a CSS class when a value crosses a threshold. For CPU and memory the class applies at or above the value. For battery it applies at or below it, which is what you want for a low charge warning.
- `reload_style_on_change` reloads the stylesheet whenever you save it, so you can tune colours without restarting.

If you are on a desktop, delete `"battery"` from `modules-right`. Without a battery the module fails to load and Waybar logs a warning for it.

## 4. Add a custom module

Custom modules run a command and display what it prints. With `"return-type": "json"`, the command must print one JSON object per line with `text`, and optionally `tooltip`, `class`, `alt` and `percentage`.

Save this as `~/.config/waybar/scripts/dotfiles-status.sh`:

```bash
#!/usr/bin/env bash
# Print Waybar JSON describing uncommitted changes in a dotfiles repo.
repo="${DOTFILES_DIR:-$HOME/dotfiles}"

if ! git -C "$repo" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo '{"text": "", "tooltip": "No dotfiles repo found"}'
  exit 0
fi

if ! changes=$(git -C "$repo" status --porcelain 2>/dev/null); then
  echo '{"text": "dots ?", "tooltip": "git status failed", "class": "error"}'
  exit 0
fi

if [ -z "$changes" ]; then
  echo '{"text": "dots ok", "tooltip": "Dotfiles repo is clean", "class": "clean"}'
else
  count=$(printf '%s\n' "$changes" | wc -l)
  printf '{"text": "dots %d", "tooltip": "%d uncommitted change(s)", "class": "dirty"}\n' \
    "$count" "$count"
fi
```

Make it executable and run it by hand once:

```bash
chmod +x ~/.config/waybar/scripts/dotfiles-status.sh
~/.config/waybar/scripts/dotfiles-status.sh
```

When there is no repo, the script prints an empty `text`, and `hide-empty-text` hides the module instead of leaving an empty gap. If `git status` itself fails, it shows `dots ?` rather than pretending the repo is clean. The `class` value becomes a CSS class, which the stylesheet uses to colour the dirty and error states. The script never puts the repo path into the JSON, so an unusual directory name cannot break the output.

The module polls every 60 seconds. The `signal` option lets you refresh it on demand: Waybar re-runs the script when it receives `SIGRTMIN+8`. Clicking the module sends that signal, and you can send it from a Git hook or a keybind too.

## 5. Style it

Waybar is a GTK 3 app, so `style.css` is GTK CSS, not browser CSS. Most familiar properties work, but layout properties like `display` and `flex` do not. Each module is addressed by its name as an ID, so `cpu` is `#cpu` and `custom/dotfiles` is `#custom-dotfiles`.

Create `~/.config/waybar/style.css`:

```css
* {
  font-family: monospace;
  font-size: 13px;
  min-height: 0;
}

window#waybar {
  background-color: rgba(20, 22, 28, 0.92);
  color: #d8dee9;
}

#workspaces button {
  padding: 0 6px;
  color: #7b8494;
  background-color: transparent;
  border-radius: 0;
  box-shadow: inset 0 -2px transparent;
}

#workspaces button.active {
  color: #ffffff;
  box-shadow: inset 0 -2px #88c0d0;
}

#workspaces button.urgent {
  color: #bf616a;
}

#submap,
#window,
#custom-dotfiles,
#cpu,
#memory,
#wireplumber,
#network,
#battery,
#clock,
#tray {
  padding: 0 8px;
}

#cpu.warning,
#memory.warning,
#battery.warning,
#custom-dotfiles.dirty {
  color: #ebcb8b;
}

#cpu.critical,
#memory.critical,
#battery.critical:not(.charging),
#custom-dotfiles.error {
  color: #bf616a;
}

#wireplumber.muted,
#network.disconnected {
  color: #7b8494;
}
```

The active workspace underline uses an inset `box-shadow` rather than a border, so the text does not shift when the highlight moves. The default stylesheet uses the same trick. Replace `monospace` with any font you have installed.

## 6. Start it with Hyprland

Hyprland 0.57 reads `~/.config/hypr/hyprland.lua`. Autostart is an event handler on `hyprland.start`:

```lua
hl.on("hyprland.start", function()
    hl.exec_cmd("waybar")
end)
```

If your config already has a `hyprland.start` handler, you can add the `hl.exec_cmd("waybar")` line there. If you are still on an older release that uses `hyprland.conf`, the equivalent line is `exec-once = waybar`.

## Check it works

For the first run, start Waybar from a terminal with debug logging, so you can see errors as they happen. Stop any copy that is already running first:

```bash
pkill -x waybar
waybar -l debug
```

On a Lua config you should see `Hyprland IPC: detected Lua-based dispatch protocol` in the output. With a `hyprland.conf` it says `legacy` instead. Then run through these:

1. Click workspace 3. Hyprland should switch to it, and the underline should follow.
2. Make a change in `~/dotfiles`, then click the dots module. It should turn yellow and show a count.
3. Change a colour in `style.css` and save. The bar should update without a restart.
4. After editing `config.jsonc`, reload the whole bar with `pkill -SIGUSR2 waybar`. By default SIGUSR2 reloads and SIGUSR1 toggles visibility.

For styling work, `env GTK_DEBUG=interactive waybar` opens the GTK inspector, which shows you each widget's CSS classes and lets you try properties live.

## When it goes wrong

**The bar does not appear at all.** Run `waybar -l debug` and read the first error. A missing comma or a stray quote in `config.jsonc` stops Waybar from starting, and the parse error gives the line and column.

**Clicking a workspace does nothing.** Check `waybar --version`. Releases before 0.16.0 only know the old text dispatch commands, and 0.16.0 is the first to detect a Lua-configured Hyprland and switch to the new `hl.dsp` form.

**The active workspace is not highlighted.** Sway themes use `#workspaces button.focused`. On Hyprland the class is `.active`.

**The dots module never shows.** Make sure the script is executable and prints valid JSON when you run it by hand. If it prints an empty `text`, the module is hidden by design, which usually means `~/dotfiles` is not a Git repo. If it shows `dots ?`, run `git -C ~/dotfiles status` yourself to see the error. Set `DOTFILES_DIR` in your environment if your repo lives elsewhere.

**Two bars stacked on top of each other.** Waybar was started twice, usually once from your autostart and once by hand. Run `pkill -x waybar` and start one copy.

**The volume module is missing.** The `wireplumber` module is a compile-time option. The Arch package includes it, but if your build does not, swap in the `pulseaudio` module, documented in `man 5 waybar-pulseaudio`.

## Where to take it next

The part of this setup I find most useful is the custom module pattern, not the stock widgets. Any script that prints one line of JSON can become a status light. Once the dotfiles indicator works, try the same shape for things you actually check by hand during the day, such as whether a VPN interface is up or whether a long build has finished, and refresh it with a signal instead of polling.
