---
slug: replace-cron-with-systemd-user-services-and-timers
title: Replace Cron With systemd User Services and Timers
description: Schedule personal jobs with systemd user timers: catch up missed runs, log to the journal, keep them running after logout, and debug failures.
date: 2026-12-27
tags: Guide, Linux, Shell
---

I used cron for years on my own machines, and it mostly worked. The trouble was the "mostly". A job would silently fail, the output would go to a local mailbox nobody read, and if the laptop was asleep at 21:00 the job simply did not happen. Moving my personal jobs to systemd user timers fixed all three problems without needing root.

By the end of this guide you will have a small backup job running on a schedule as your own user, with logs in the journal, missed runs caught up after the machine was off, and a way to keep it running when you are logged out.

## What you need

- A Linux distribution that uses systemd as its init system. Arch, Fedora, Debian and Ubuntu all do by default.
- A normal user account. Nothing in this guide needs root except one optional step, and I will point it out.
- A terminal in a real login session for that user (a desktop session or SSH login). This matters, and I explain why in the troubleshooting section.

I wrote this against the systemd 263 manual pages and checked the commands, flags and unit files with systemd 255 on Ubuntu 24.04, using `systemd-analyze verify` and `systemd-analyze calendar`. Everything here has been in systemd for a long time, but check `systemctl --version` and `man systemd.timer` on your own machine if you are on something much older.

## 1. Write the script the timer will run

Keep the job itself in a plain script. It is easier to test by hand and the unit files stay short. My example archives a `~/notes` directory into `~/backups`, one file per day. If you want to follow along exactly, create `~/notes` and put a file in it, or change `src` to a directory you already have.

```bash
mkdir -p ~/.local/bin
nano ~/.local/bin/notes-backup
```

```sh
#!/bin/sh
set -eu
umask 077

src="$HOME/notes"
dest="$HOME/backups"

if [ ! -d "$src" ]; then
    echo "nothing to back up: $src does not exist" >&2
    exit 1
fi

mkdir -p "$dest"
tmp=$(mktemp "$dest/.notes-XXXXXX")
trap 'rm -f "$tmp"' EXIT

tar -czf "$tmp" -C "$(dirname "$src")" "$(basename "$src")"
mv "$tmp" "$dest/notes-$(date +%F).tar.gz"
echo "backed up $src to $dest"

# Retention: delete archives older than 30 days. This removes files.
find "$dest" -maxdepth 1 -name 'notes-*.tar.gz' -mtime +30 -delete
```

```bash
chmod +x ~/.local/bin/notes-backup
~/.local/bin/notes-backup
```

A few choices in the script are deliberate. `umask 077` makes a newly created backup directory and every archive readable only by you. `tar` writes to a temporary file created by `mktemp`, and only a complete archive is renamed into place, so a failed or interrupted run never leaves a half-written file where the good backup should be. The last line is a retention policy. **Warning: that `find ... -delete` line permanently removes archives older than 30 days.** Change the number to suit you, and run the `find` command without `-delete` first to see what it would remove.

Run it once by hand before you schedule anything. If it fails here, it will fail under systemd too, just less visibly.

## 2. Create the service unit

User units live in `~/.config/systemd/user/`. The systemd.unit manual lists other user directories too, and you can print the full search path on your machine with `systemd-analyze --user unit-paths`.

```bash
mkdir -p ~/.config/systemd/user
nano ~/.config/systemd/user/notes-backup.service
```

```ini
[Unit]
Description=Back up my notes directory

[Service]
Type=oneshot
Environment=PATH=%h/.local/bin:/usr/local/bin:/usr/bin:/bin
ExecStart=%h/.local/bin/notes-backup
```

A few details are worth knowing here:

- `Type=oneshot` tells systemd the unit is done once the process exits. That is exactly what a scheduled job is.
- `%h` is a specifier that expands to your home directory. Paths in `ExecStart=` should not depend on your interactive shell setup.
- The service does not inherit the `PATH` from your `.bashrc` or `.zshrc`. I set it explicitly with `Environment=` so the script finds the same tools every time.

There is no `[Install]` section on the service. The timer is what gets enabled, not the service.

## 3. Create the timer unit

The timer has the same name as the service, with `.timer` instead of `.service`. When `Unit=` is not set, systemd activates the service with the matching name.

```bash
nano ~/.config/systemd/user/notes-backup.timer
```

```ini
[Unit]
Description=Back up notes every evening

[Timer]
OnCalendar=*-*-* 21:00
Persistent=true
RandomizedDelaySec=10min

[Install]
WantedBy=timers.target
```

What each line does:

- `OnCalendar=` takes a calendar expression. `*-*-* 21:00` means every day at 21:00 local time. You can list `OnCalendar=` more than once if you need several schedules.
- `Persistent=true` stores the last trigger time on disk. If the machine was off or asleep when the timer should have fired, the job runs once when the timer is next activated. This is the part cron never gave me. It only applies to `OnCalendar=` timers.
- `RandomizedDelaySec=10min` adds a random delay between zero and ten minutes. On one laptop it hardly matters. On several machines pushing to the same backup target, it stops them all hitting it at the same second.

Be aware that timers are not precise to the second by default. `AccuracySec=` defaults to one minute so systemd can batch wakeups. For a backup that is fine.

## 4. Check the schedule before you trust it

Calendar expressions are easy to get slightly wrong. `systemd-analyze calendar` parses an expression and prints when it will next fire.

```bash
systemd-analyze calendar --iterations=3 '*-*-* 21:00'
systemd-analyze calendar 'Mon..Fri *-*-* 07:30'
```

It prints the normalised form, for example `*-*-* 21:00:00`, and the next elapse times in local time and UTC. If the normalised form is not what you meant, fix it now.

Then check the unit files themselves:

```bash
systemd-analyze --user verify ~/.config/systemd/user/notes-backup.service ~/.config/systemd/user/notes-backup.timer
```

A typo in a key name shows up as an `Unknown key name` warning. systemd ignores unknown keys rather than failing, so without this check a misspelled `Persistant=` would quietly do nothing.

## 5. Load and enable the timer

```bash
systemctl --user daemon-reload
systemctl --user enable --now notes-backup.timer
```

`daemon-reload` makes the user manager read the new files. `enable` hooks the timer into `timers.target` so it comes back at every login, and `--now` starts it immediately as well. Enabling and starting are separate operations in systemd, which is why the flag exists.

## 6. Keep it running when you are logged out

By default your user manager starts when you log in and stops after your last session ends. On a laptop that is often what you want. On a home server, where I am rarely logged in, the job would never run.

Lingering fixes this. With lingering enabled, systemd starts your user manager at boot and keeps it running after you log out.

```bash
loginctl enable-linger
loginctl show-user "$USER" --property=Linger
```

With no argument, `enable-linger` applies to the user of the current session. Upstream systemd's default polkit policy lets you enable lingering for yourself, but distributions and administrators can tighten that. If the command is refused, or you are setting it for another account, ask an administrator to run it. This is the one root step I mentioned.

```bash
sudo loginctl enable-linger "$USER"
``` To undo it, run `loginctl disable-linger`. Bear in mind that lingering also keeps your other user services running all the time, so only turn it on where you need it.

## Check it works

List your timers and when they fire next:

```bash
systemctl --user list-timers --all
```

You should see `notes-backup.timer` with a time in the `NEXT` column. If `NEXT` is empty, the timer is not active.

You do not have to wait until 21:00 to test the job. Starting the service directly runs it now, and the result lands in the journal:

```bash
systemctl --user start notes-backup.service
systemctl --user status notes-backup.service
journalctl --user-unit=notes-backup.service --since today
ls ~/backups
```

The `echo` from the script appears in the journal output, and a new archive should be in `~/backups`.

For a quick one-off experiment, `systemd-run` can create a transient timer without writing any files:

```bash
systemd-run --user --on-active=30s --unit=notes-backup-test "$HOME/.local/bin/notes-backup"
```

That runs the script once, 30 seconds from now, and the transient units disappear afterwards. `--on-calendar=` works the same way if you want to try a calendar expression.

## When it goes wrong

**"Failed to connect to bus" when running `systemctl --user`.** The command needs to reach your own user manager, which is tied to your login session. Running it through `sudo`, or after `su` into the account, usually fails this way. Log in as the user directly, through a desktop session or SSH.

**The job works by hand but fails under the timer.** Almost always this is the environment. The service does not see your shell's `PATH`, aliases or variables exported in your shell config. Use absolute paths, set what you need with `Environment=`, and read the error with `journalctl --user-unit=notes-backup.service`.

**I edited the unit and nothing changed.** Run `systemctl --user daemon-reload` after every edit. `systemctl --user cat notes-backup.timer` shows the version systemd actually loaded.

**The job never runs on my server.** Check `loginctl show-user "$USER" --property=Linger`. If it says `Linger=no`, your user manager is not running while you are logged out.

**A run was missed while the machine was off.** Make sure `Persistent=true` is in the `[Timer]` section, not `[Unit]`, and that you reloaded after adding it. `systemd-analyze --user verify` will flag it if it is in the wrong section.

**The timer fires at a slightly odd time.** That is `AccuracySec=` and `RandomizedDelaySec=` doing their job. If you need tighter timing, set `AccuracySec=1s` and also remove `RandomizedDelaySec=` or lower it, otherwise the random delay of up to ten minutes still applies.

## Where to take it next

Once I had a few jobs on timers, the next thing I added was failure reporting. systemd's `OnFailure=` setting in the `[Unit]` section starts another unit when a service fails, so you can point it at a small service that sends you a desktop notification or a message. That turns "it silently stopped working three weeks ago" into something you hear about the same evening, which was the real reason I left cron.
