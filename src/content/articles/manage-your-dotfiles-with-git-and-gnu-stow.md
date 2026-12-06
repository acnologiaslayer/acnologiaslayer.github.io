---
slug: manage-your-dotfiles-with-git-and-gnu-stow
title: Manage Your Dotfiles With Git and GNU Stow
description: Put your shell, Git, tmux and Neovim configs in one Git repo and symlink them into place with GNU Stow, plus a safe way to bootstrap new machines.
date: 2026-12-06
tags: Guide, Linux, Dotfiles, Shell
---

Every engineer I know has lost a carefully tuned shell config at least once. A laptop dies, a VM gets rebuilt, and suddenly you are typing `alias ll=` from memory. The fix is boring and reliable: keep your dotfiles in a Git repository and let GNU Stow create the symlinks that put them where programs expect.

By the end of this guide you will have a `~/dotfiles` repository split into small packages (bash, git, tmux, Neovim), linked into your home directory with one command, and a repeatable way to bring a fresh machine up to the same state. I like Stow for this because it does one job. It does not template files, manage secrets or run hooks. It makes symlinks, it refuses to overwrite things it does not own, and it can remove its own links cleanly.

This guide was written against GNU Stow 2.4.1, the current upstream release, which is what Arch ships. Ubuntu 24.04 still packages 2.3.1, and I ran every command below with that version as well, so either will work.

## What you need

- A Linux machine (or macOS) with a home directory you are comfortable experimenting in.
- Git 2.23 or newer, for `git restore`. Check with `git --version`.
- GNU Stow 2.3.1 or newer. Check with `stow --version`.
- A remote to push to, such as a private GitHub or GitLab repository.

Before you start, make a plain copy of the files you are about to move. Stow is careful, but `mv` is not.

```bash
mkdir -p ~/dotfiles-backup
cp -a ~/.bashrc ~/.gitconfig ~/.tmux.conf ~/.config/nvim ~/dotfiles-backup/ 2>/dev/null
```

## 1. Install GNU Stow

Stow is in the standard repositories of the main distributions. Use your package manager rather than building it.

```bash
# Arch Linux
sudo pacman -S stow

# Debian and Ubuntu
sudo apt install stow

# Fedora
sudo dnf install stow
```

Then confirm what you got:

```bash
stow --version
```

## 2. Understand the one idea Stow is built on

Stow works with a *stow directory* that holds *packages*. Each package is a directory whose contents mirror the layout of the *target directory*. When you stow a package, Stow creates symlinks in the target that point back into the package.

For dotfiles, the stow directory is `~/dotfiles`, the target is `~`, and each package is one program:

```text
~/dotfiles/
├── .stowrc
├── bash/
│   └── .bashrc
├── git/
│   └── .gitconfig
├── nvim/
│   └── .config/
│       └── nvim/
│           └── init.lua
└── tmux/
    └── .tmux.conf
```

Notice that `nvim` contains `.config/nvim/init.lua`, not just `init.lua`. The path inside the package is the path relative to your home directory. Once that clicks, everything else in Stow is detail.

## 3. Create the repository and move files in

Create the repository and one directory per package:

```bash
mkdir -p ~/dotfiles && cd ~/dotfiles
git init
mkdir -p bash git tmux nvim/.config
```

Now move the real files into their packages. This is the only step where your configs briefly disappear from their usual places, so do it from a terminal you already have open.

```bash
mv ~/.bashrc bash/
mv ~/.gitconfig git/
mv ~/.tmux.conf tmux/
mv ~/.config/nvim nvim/.config/
```

## 4. Pin the target with a .stowrc

By default Stow uses the current directory as the stow directory and its parent as the target. That works for `~/dotfiles`, but it breaks quietly if you ever clone the repository somewhere else, such as `~/code/dotfiles`. I make the target explicit with a `.stowrc` file at the root of the repository:

```text
--target=~
--ignore=\.DS_Store
```

Stow reads `.stowrc` from the current directory and from `~/.stowrc`, and it expands `~` and environment variables in options that take a path. Each line is an option exactly as you would type it on the command line. The `--ignore` value is a Perl regular expression, so the dot is escaped.

Because the file is read from the current directory, always run `stow` from inside `~/dotfiles`.

## 5. Do a dry run, then stow

The `-n` flag (also `--simulate`) shows what Stow would do without touching anything. Combine it with `-v` to see each action:

```bash
cd ~/dotfiles
stow -n -v bash git tmux nvim
```

On my test run the output looked like this:

```text
LINK: .bashrc => dotfiles/bash/.bashrc
LINK: .gitconfig => dotfiles/git/.gitconfig
LINK: .tmux.conf => dotfiles/tmux/.tmux.conf
LINK: .config/nvim => ../dotfiles/nvim/.config/nvim
WARNING: in simulation mode so not modifying filesystem.
```

If that matches what you expect, run it for real:

```bash
stow -v bash git tmux nvim
```

Stow creates relative links, which is why you see `dotfiles/bash/.bashrc` rather than an absolute path.

## 6. Decide how much to fold

Look at the last line of that output. Stow did not link `init.lua`. It linked the whole `~/.config/nvim` directory, because nothing else lived there. The manual calls this *tree folding*. It keeps the number of symlinks small, but it has a side effect: any file a program writes into that directory now lands inside your Git repository.

For directories where tools write caches, logs or machine-specific state, I prefer to stop folding. `--no-folding` makes Stow create real directories and link only individual files. Unstow the package first, then stow it again with the flag:

```bash
stow -v -D nvim
stow -v --no-folding nvim
```

Now `~/.config/nvim` is a normal directory and only `init.lua` inside it is a symlink. If you want this behaviour for every package, add `--no-folding` as its own line in `.stowrc`.

## 7. Commit and push

Stow ignores `.git`, `.gitignore`, and any `README` or `LICENSE` at the top of a package by default, so you can keep normal repository files around. Commit the result and push it:

```bash
cd ~/dotfiles
git add .
git commit -m "Initial dotfiles"
git remote add origin git@github.com:YOUR_USER/dotfiles.git
git push -u origin main
```

Before you push, read through what you are about to publish. Shell rc files and `.gitconfig` are where API keys, tokens and work email addresses tend to hide. Keep secrets in an untracked file such as `~/.bashrc.local` and source it from `.bashrc` only if it exists.

## 8. Bootstrap a second machine

On a new machine, clone the repository and stow the packages you want there:

```bash
git clone git@github.com:YOUR_USER/dotfiles.git ~/dotfiles
cd ~/dotfiles
stow -n -v bash git tmux nvim
```

A fresh install usually already has a default `~/.bashrc`, so the dry run will stop with a conflict. This is where `--adopt` helps, and it deserves a warning. **`--adopt` moves the existing file from your home directory into the package, overwriting the version in your repository.** It is safe only because Git has the committed version, so make sure your working tree is clean before using it:

```bash
git status --short
stow --adopt -v bash
git diff
```

`git diff` now shows exactly how the machine's file differed from yours. If you want to keep your committed version, throw the adopted content away:

```bash
git restore bash/.bashrc
```

The symlink stays in place and now points at your committed file. If the local file had something worth keeping, commit it instead.

## Check it works

A few quick checks tell you everything is wired up:

```bash
ls -l ~/.bashrc ~/.gitconfig ~/.tmux.conf
readlink ~/.bashrc
git -C ~/dotfiles status --short
```

Each `ls -l` line should start with `l` and point into `dotfiles/`. Then edit a file through its usual path, for example add a comment to `~/.bashrc`, and run `git -C ~/dotfiles status --short` again. The change should show up as modified inside the `bash` package. That is the whole point: you edit files where you always have, and Git sees it.

## When it goes wrong

**"existing target is neither a link nor a directory".** A real file already sits where Stow wants a link. Stow aborts the whole operation rather than touching it. Either move the file out of the way yourself or use the `--adopt` flow from step 8 with a clean working tree. In 2.4.1 the message reads "cannot stow ... over existing target ... since neither a link nor a directory and --adopt not specified", which says the same thing more explicitly.

**Links went to the wrong place.** You probably ran `stow` from outside `~/dotfiles`, so `.stowrc` was not read and the target defaulted to the parent of wherever you were. Unstow with `-D` from the same directory, then run it again from `~/dotfiles`.

**A file you added or renamed is not linked.** Stow only acts when you run it. Use `-R` (restow), which unstows and stows again. In my test it also removed the dangling link left behind by the renamed file:

```bash
cd ~/dotfiles
stow -R -v bash
```

**A file is being ignored.** Creating a `.stow-local-ignore` in a package *replaces* the built-in ignore list for that package rather than adding to it. If you write one, add back the defaults you still need, such as `\.git` and `^/README.*`.

**You moved the repository.** The links are relative, so moving `~/dotfiles` leaves them dangling, and Stow will not touch them from the new location because they no longer point into a package it knows. Stow ships a small helper, `chkstow`, that lists them:

```bash
chkstow -b -t ~
```

It scans the whole target, so on a large home directory it can take a while. The clean fix is to move the repository back, unstow from there, then move it and stow again:

```bash
mv ~/code/dotfiles ~/dotfiles
cd ~/dotfiles && stow -D bash git tmux nvim
mv ~/dotfiles ~/code/dotfiles
cd ~/code/dotfiles && stow -v bash git tmux nvim
```

This is where the `--target=~` line in `.stowrc` pays off, since the target stays correct wherever the repository lives.

## Closing note

What I like most about this setup is how little of it there is. There is no daemon and no state file, just a directory, a Git history and a set of links you can inspect with `ls -l`. Once it feels natural, try splitting packages by machine, for example a `hypr` package you only stow on your Hyprland laptop and a `server-bash` package for headless boxes. The repository stays the single source of truth and each machine picks the pieces it needs.
