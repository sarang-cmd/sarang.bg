# Contributing

Thanks for improving the collection. Small, useful changes are welcome, including documentation fixes, accessibility improvements, bug fixes, and better image metadata.

## Run the project

```sh
npm ci
npm run dev
```

Before opening a pull request, run:

```sh
npm run build
npm run docs:check
```

## Documentation checks

The PR workflow checks `README.md`, `CREDITS.md`, `CONTRIBUTING.md`, and `admin/README.md`. It fixes trailing whitespace, repeated blank lines, and missing final newlines, then validates local Markdown links.

If the checks produce real changes, the workflow commits them with the author identity `sarang-cmd <sar.brawlstars@gmail.com>`. If nothing needs fixing, it does not create a commit. Forked pull requests are checked without pushing to the fork.

## Content guidelines

- Make changes that are useful to readers and maintainers.
- Keep image credits and source links accurate.
- Do not add credentials, tokens, private images, or generated secrets.
- Leave prompt wording unchanged unless the change is intentional and reviewed.
- Use clear, direct language rather than filler or robotic phrasing.

For local commits, set the author identity on the command rather than changing global Git settings:

```sh
git -c user.name="sarang-cmd" -c user.email="sar.brawlstars@gmail.com" commit -m "docs: describe your change"
```

No empty commits, backdated commits, or artificial contribution history are part of this project.
