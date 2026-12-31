# doc-weave.co.in

The website of DocWeave. Plain HTML, one stylesheet, one small script. No build step, nothing to install.
**A push to `main` is live within a minute.**

| Folder | What is in it |
|---|---|
| `index.html` | Home page, with the recorder to try |
| `pricing/` | Prices. The app's button "Buy a licence" opens this address, so it must not move |
| `whats-new/` | Release notes, newest first, older ones folded |
| `guide/` | The user guide. **Made, not written here:** DocWeave exports it from the guide document in the program's repository. `assets/guide.css` joins it to the site |
| `legal/` | Privacy, licence agreement, terms: the same words as in the app, plus a part about this website |
| `samples/` | Documents made with DocWeave for an invented company |
| `images/` | `screens/` from the app, `themes/` from its PDF files, `share.png` for links on social media |
| `assets/` | `site.css`, `site.js`, `logo.png` |
| `examples/` | Old addresses, forwarded to the new sample |
| `check.ps1` | Checks the site before a push |

## Change something

1. Work on a branch. Open the page from the disk to look at it, in a narrow window too.
2. Run `.\check.ps1`. It finds dead links, pictures without a description, emoji, and download links that do not
   all name the same version. `.\check.ps1 -Online` also asks the outside addresses.
3. Merge into `main` and push.

The head, the menu and the foot are the same words in every page. To change them, replace them in all pages at once.

## A new release of DocWeave

1. Publish the GitHub release here: tag `vX.Y.Z`, file `DocWeave-Setup-X.Y.Z.exe`. The app looks at the newest release
   of this repository to tell people about a new version.
2. Replace the version in every page: the download address and the foot. `check.ps1` fails if one is left.
3. `whats-new/`: add the release on top, fold the one before.
4. `guide/`: change the guide document in the program's repository, then run its `tools\build-guide.ps1 -Site <this folder>`. Never edit the pages here: the next build replaces them.
5. If a legal text changed in the app, change it in `legal/` too.
6. Run `check.ps1`, push, download the installer from the live page and compare it with the file you built.

## Go back

The state before version 2 has the tag `site-1.5.1`. To put it back: `git revert` the merge, or
`git checkout site-1.5.1 -- .`, commit, push. The installers of all older versions are still under Releases.

## Domain

GoDaddy holds the domain. `A` records of `@` point to GitHub Pages (185.199.108.153 to 185.199.111.153), `www` is a
`CNAME` to `milin202020-bot.github.io`. The file `CNAME` here names the domain; without it every link breaks.
