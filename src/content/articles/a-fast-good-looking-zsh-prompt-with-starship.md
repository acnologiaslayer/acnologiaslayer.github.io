---
slug: a-fast-good-looking-zsh-prompt-with-starship
title: A Fast, Good-Looking zsh Prompt With Starship
description: Set up zsh with history, completion, suggestions and syntax highlighting, then add a fast Starship prompt. Tested on Starship 1.28.1 and zsh 5.9.
date: 2026-12-20
tags: Guide, Linux, Shell, Dotfiles
---

I spend most of my day in a terminal, so the shell is the one tool I touch more than any editor. A prompt that takes a visible beat to appear in a big Git repo is a small tax paid hundreds of times a day. This guide removes it. By the end you will have zsh with sane history, proper tab completion, inline suggestions and syntax highlighting, plus a Starship prompt that shows your directory, Git state, exit status and how long the last command took.

Starship is a single binary written in Rust. It does the expensive work, like reading Git status, outside your shell config, and it times out modules that get slow. That is the main reason I prefer it to large zsh frameworks. Your `.zshrc` stays short enough to read in one sitting.

I wrote and tested this against Starship 1.28.1, zsh 5.9, zsh-autosuggestions 0.7.0 and zsh-syntax-highlighting 0.7.1 (the Ubuntu 24.04 packages). Newer plugin versions exist on some distros. The config below uses nothing exotic, but check the project docs if your versions are far from these.

## What you need

- A Linux machine with zsh 5.x. Check with `zsh --version`.
- `git`, since the prompt reads Git state.
- `curl`, if you use Starship's install script. It is not always present on minimal installs, so add it with `sudo apt install curl` or `sudo pacman -S curl`.
- A terminal that renders Unicode. Starship's own docs list a Nerd Font as a prerequisite, because many modules and presets use Nerd Font icons. The config in this guide sticks to plain Unicode, so a Nerd Font is optional here, but install one if you want icons later.
- About fifteen minutes.

## Step 1: Install zsh and the two plugins

On Debian or Ubuntu:

```bash
sudo apt install zsh zsh-autosuggestions zsh-syntax-highlighting
```

On Arch, all three are in the official repositories:

```bash
sudo pacman -S zsh zsh-autosuggestions zsh-syntax-highlighting
```

Distros put the plugin files in different places, so do not copy a path from a blog post. Ask your package manager instead:

```bash
# Debian / Ubuntu
dpkg -L zsh-autosuggestions zsh-syntax-highlighting | grep '\.zsh$'

# Arch
pacman -Ql zsh-autosuggestions zsh-syntax-highlighting | grep '\.zsh$'
```

You want the two files named `zsh-autosuggestions.zsh` and `zsh-syntax-highlighting.zsh`. On Ubuntu they live under `/usr/share/zsh-autosuggestions/` and `/usr/share/zsh-syntax-highlighting/`. Note your own paths for step 4.

## Step 2: Install Starship

The official install script for Linux is:

```bash
curl -sS https://starship.rs/install.sh | sh
```

Piping a script from the internet into `sh` runs it with your permissions. If that makes you uneasy, and it should a little, download it first, read it, then run it. The alternative is your package manager. The Starship README lists, among others:

```bash
# Arch Linux
sudo pacman -S starship

# Debian 13+ and Ubuntu 25.04+
sudo apt install starship

# Any distro with a Rust toolchain
cargo install starship --locked
```

On Ubuntu releases older than 25.04 there is no `starship` package, so use the script, or Cargo if you prefer not to pipe a script into your shell. I built 1.28.1 with Cargo for this guide and it took about five minutes. Confirm the install:

```bash
starship --version
```

## Step 3: Make zsh your login shell

```bash
chsh -s "$(command -v zsh)"
```

This changes the shell for your user account, not just this terminal. Log out and back in for it to take effect. If `chsh` complains that the shell is invalid, its path is probably missing from `/etc/shells`, and you need to add it there with root before trying again.

## Step 4: Write a short .zshrc

If you already have a `~/.zshrc`, back it up before you replace it. A timestamp in the name means an older backup never gets overwritten:

```bash
backup=~/.zshrc.bak.$(date +%Y%m%d-%H%M%S)
[ -f ~/.zshrc ] && cp ~/.zshrc "$backup" && echo "Saved $backup"
```

If you have an existing `.zshrc` and you do not see the `Saved` line, the copy failed. Stop and fix that before you write anything new.

Now write the new one. Adjust the two `source` paths to the ones you found in step 1.

```zsh
# History
HISTFILE=~/.zsh_history
HISTSIZE=50000
SAVEHIST=50000
setopt EXTENDED_HISTORY       # store timestamps
setopt SHARE_HISTORY          # share history across open terminals
setopt HIST_IGNORE_ALL_DUPS   # drop older duplicates
setopt HIST_IGNORE_SPACE      # a leading space keeps a command out of history
setopt HIST_REDUCE_BLANKS

# Quality of life
setopt AUTO_CD                # type a directory name to cd into it
setopt INTERACTIVE_COMMENTS
bindkey -e                    # emacs keys, use bindkey -v for vi mode

# Completion
autoload -Uz compinit
compinit
zstyle ':completion:*' menu select
zstyle ':completion:*' matcher-list 'm:{a-z}={A-Za-z}'

# Suggestions from history, then from completion
ZSH_AUTOSUGGEST_STRATEGY=(history completion)
source /usr/share/zsh-autosuggestions/zsh-autosuggestions.zsh

# Prompt
eval "$(starship init zsh)"

# Syntax highlighting goes last
source /usr/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh
```

A few notes on the choices here. `HIST_IGNORE_SPACE` is my habit for one-off commands that contain something I do not want saved, though you should still keep real secrets out of the command line entirely. `matcher-list` makes completion case insensitive. `history`, `completion` and `match_prev_cmd` are the three suggestion strategies the plugin ships, and `history` alone is the default.

Order matters at the bottom. Starship's README says to put its `eval` line at the end of `.zshrc`. zsh-syntax-highlighting has to load after anything that creates line-editor widgets, so it goes after Starship as the very last line.

## Step 5: Configure Starship

Starship reads `~/.config/starship.toml`, or whatever file the `STARSHIP_CONFIG` environment variable points at. Without a config it uses built-in defaults, which already look good. I like a tighter two-line prompt that only shows what I use:

```bash
mkdir -p ~/.config
```

```toml
"$schema" = 'https://starship.rs/config-schema.json'

add_newline = false
command_timeout = 500
scan_timeout = 30

format = """
$directory\
$git_branch\
$git_status\
$python\
$nodejs\
$cmd_duration\
$line_break\
$character"""

[directory]
truncation_length = 3
truncate_to_repo = true
style = "bold cyan"

[git_branch]
format = "on [$branch]($style) "

[git_status]
format = '([\[$all_status$ahead_behind\]]($style) )'
style = "bold red"

[cmd_duration]
min_time = 2_000
format = "took [$duration]($style) "

[character]
success_symbol = "[❯](bold green)"
error_symbol = "[❯](bold red)"
vimcmd_symbol = "[❮](bold green)"
```

Save that as `~/.config/starship.toml`. The `$schema` line is the same one Starship's own presets use, and it gives you completion and validation in editors that understand JSON Schema.

What each part does:

- `format` lists modules in order. Any module you leave out is not rendered. A trailing backslash joins lines, so only `$line_break` creates the second line.
- `command_timeout` is in milliseconds and caps how long an external command, like a version check, may run. `scan_timeout` caps directory scanning.
- `truncate_to_repo` shows the path from the repository root rather than from `/`.
- `cmd_duration` only appears when a command took at least `min_time` milliseconds, two seconds here.
- `character` turns red after a failing command, which is the single most useful thing a prompt can tell me.

If you would rather start from a preset, list them and write one out:

```bash
starship preset --list
starship preset plain-text-symbols -o ~/.config/starship.toml
```

`-o` refuses to overwrite an existing file unless you add `--force`, which is a nice guard against losing a config you tuned.

## Check it works

Open a new terminal, or run `exec zsh` in the current one. Then:

```bash
cd ~/some/git/repo
false        # the ❯ should turn red
sleep 3      # the next prompt should show "took 3s"
```

Starship has two built-in commands that explain what you are looking at:

```bash
starship explain   # what each visible module is
starship timings   # how long each module took to render
```

To check that the shell itself starts quickly:

```bash
time zsh -i -c exit
```

In my sandbox this config started in about 30 milliseconds. Yours will differ, but anything over a few hundred milliseconds deserves a look.

## When it goes wrong

**Boxes or question marks in the prompt.** Your terminal font lacks a glyph. Either install a Nerd Font and select it in your terminal settings, or apply the `plain-text-symbols` or `no-nerd-font` preset.

**A config change does nothing.** Starship prints warnings when it meets an unknown key, but only when logging is on. Run:

```bash
STARSHIP_LOG=warn starship prompt
```

A typo shows up as something like `Error in 'Character' at 'nope': Unknown key`. You can also run `starship print-config character` to see the values Starship actually computed for a module.

**The prompt is slow in large repos.** Run `starship timings` inside the repo. If `git_status` dominates, lower `command_timeout` or remove `$git_status` from `format` for that machine. For slow shell startup rather than a slow prompt, add `zmodload zsh/zprof` as the first line of `.zshrc` and run `zprof` in a new shell to see which function costs the most.

**compinit warns about insecure directories.** zsh refuses completion files that other users can write to. Run `compaudit` to list them, then fix their ownership or permissions. Do not silence the warning without understanding which directory it is.

**No highlighting or suggestions.** Usually a wrong `source` path. Re-run the `dpkg -L` or `pacman -Ql` command from step 1. If highlighting works but behaves oddly, confirm it is still the last line in `.zshrc`.

**Python virtualenv name disappears from the prompt.** That is expected. Starship's init sets `VIRTUAL_ENV_DISABLE_PROMPT=1` and shows the environment through its own `python` module instead.

## A closing note

The point of this setup is that every line in it is one you understand. Once it feels right, put `.zshrc` and `starship.toml` in your dotfiles repository so a new machine gets the same shell in a minute. One idea to take it further: use `right_format` in `starship.toml` to move rarely needed modules, like the time or a cloud context, to the right side of the screen, where they inform without crowding the line you type on.
