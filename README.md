# Deeksha Tyagi’s website

A small, quiet site: essays, a blog, a library, videos, ideas drawn as pictures, a sticker board, work and contact.

## Change something

Everything on the site is changed in [Pages CMS](https://app.pagescms.org).

1. Sign in with GitHub and open `irijournal/portfolio`. If it is not in the list, give Pages CMS access to this repository.
2. Pick what to change on the left. Roles and talks are under **Work**, links under **Contact**.
3. Change it and press **Save**. The site updates itself about five minutes after your last save. In a hurry? Open **Go live now**, write a word and save.

**New pages** makes a page of your own. **Site settings** has your name, the menu, the colours and the line at the bottom. To let someone else edit, invite them under **Collaborators**.

Photos are kept in this repository, which is public. On an iPhone, turn off **Location** under **Options** when you pick one.

## Add a book

1. Open **Books** and press **+**.
2. Write the title. Under **Front cover** and **Side cover**, tap **Upload** and pick a photo. Both are optional.
3. Choose its shelf, add a note if you like, and press **Create entry**.

To add photos to a book that is already there, tap it in the list. With only its front, a book faces you. With its side too, it stands sideways and turns when you tap it. New shelves are made under **Shelves**.

## Add a video

1. On YouTube, tap **Share**, then **Copy link**.
2. In Pages CMS, open **Videos** and press **+**.
3. Paste the link and press **Create entry**. The title, the channel and the picture come from YouTube.

## Write a blog post

1. Open **Blog posts** and press **+**.
2. Give it a title and write. Type `/` for a photo, a heading or a quote. A quote keeps its line breaks, so use one for a poem.
3. Press **Create entry**. While **Draft** is on, the post is saved but not on the site.

## Put stickers on the board for everyone

What a visitor sticks on the board stays on their own phone. Yours can be for everyone:

1. Open the board page with `#me` at the end of the address, once on each phone or laptop you use. A **Save for everyone** button appears.
2. Add photos and words, and arrange them.
3. Press **Save for everyone**. You get a file called `board.json`.
4. In Pages CMS, open **Board**, choose that file under **Stickers**, and save.

## Get the board by email

In Pages CMS, open **Board** and look at **Mailbox code**.

- With a code in it, the board says **Send to Deeksha**, and [FormSubmit](https://formsubmit.co) emails you the picture. The code stands for your address, so the address itself is nowhere on the website.
- While it is empty, **Send** opens the visitor’s own share menu.

## Go live

The site has two addresses, and every save reaches both by itself. Only the repository’s default branch goes live (the one GitHub opens first).

**[Netlify](https://app.netlify.com)** has the one to share. To set it up:

1. Sign in with GitHub. Choose **Add new project**, then **Import an existing project**, then **GitHub**.
2. Pick `portfolio`. If it is not in the list, press **Configure Netlify on GitHub** and give it this repository.
3. Give it a name and press the deploy button at the bottom. Leave everything else as it is, because `netlify.toml` fills it in.

The free plan has room for about 20 updates a month. When they are used up, Netlify switches the whole site off until the next month. So this is how updates are saved up:

- Saves made close together go live as one update, about five minutes after the last one.
- After 10 updates in 30 days, the next ones are at least four days apart. A save that has to wait goes live with the first save after that. **Go live now** in Pages CMS sends it right away.
- After 16 updates in 30 days, everything waits until there is room again.

On Netlify, **Deploys** says why a save is waiting. `/updates.txt` on the site lists the updates, and the numbers are in `netlify.toml`.

**GitHub Pages** has no such limit and shows every save in a minute or two, so it is the quick way to look at a change. It is set up under **Settings**, then **Pages**, with **GitHub Actions** as the **Source**. The **Actions** tab shows each update: a green tick means it worked.

To use your own address, add it on Netlify under **Domain management**. Then write it after `url:` in `.pages.yml` too, so the links in Pages CMS open the right page.

## Run it on a laptop

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
npm install
npm run dev
```

The words are in `src/data`, with a file for each book, shelf and video. The blog is in `src/content/blog`, new pages in `src/content/pages` and the photos in `src/uploads`. `.pages.yml` describes the forms in Pages CMS.

## Thanks

- The look follows [Aditya Chauhan’s site](https://sirfaditya.in).
- Type: [EB Garamond](https://github.com/octaviopardo/EBGaramond12) and [Tiro Devanagari Sanskrit](https://github.com/TiroTypeworks/Indigo), both under the SIL Open Font License.
- Pictures from [The Metropolitan Museum of Art](https://www.metmuseum.org), all in the public domain (CC0): [Black Stork in a Landscape](https://www.metmuseum.org/art/collection/search/454011) on the ideas page, and on the board the [nilgai](https://www.metmuseum.org/art/collection/search/451261), [shamsa](https://www.metmuseum.org/art/collection/search/451286), [pen box](https://www.metmuseum.org/art/collection/search/454353), [inkpot](https://www.metmuseum.org/art/collection/search/448257), [nightjar](https://www.metmuseum.org/art/collection/search/454713), [chess elephant](https://www.metmuseum.org/art/collection/search/199989) and [Indus seal](https://www.metmuseum.org/art/collection/search/324062).
- The scissors on the board are [MediaPipe](https://github.com/google-ai-edge/mediapipe) by Google, under the Apache License 2.0. They run on the visitor’s own device, so photos are never uploaded.
- Built with [Astro](https://astro.build), and edited with [Pages CMS](https://pagescms.org).
