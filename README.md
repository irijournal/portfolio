# Deeksha Tyagi’s website

A small, quiet site: essays, a blog, a library, ideas drawn as pictures, a sticker board, work and contact.

## Change something

Everything on the site is changed in [Pages CMS](https://app.pagescms.org).

1. Sign in with GitHub and open `irijournal/portfolio`. If it is not in the list, give Pages CMS access to this repository.
2. Pick what to change on the left. Books are under **Library**, roles and talks under **Work**, links under **Contact**.
3. Change it and press **Save**. The site updates itself in a minute or two.

**New pages** makes a page of your own. **Site settings** has your name, the menu and the colours. To let someone else edit, invite them under **Collaborators**.

Photos are kept in this repository, which is public. On an iPhone, turn off **Location** under **Options** when you pick one.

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

Until this is set up, **Send** on the board opens the visitor's own share menu, and they choose who gets the picture. After it is set up, the button says **Send to Deeksha**, and the picture arrives in your Gmail. You set it up once, on a laptop.

1. Sign in to the Gmail that should get the pictures. Open [script.google.com](https://script.google.com) and choose **New project**.
2. Delete what is there. Paste everything from [`tools/board-mail.gs`](tools/board-mail.gs), and save.
3. Choose **Deploy**, then **New deployment**. Press the gear and pick **Web app**. Under **Who has access**, choose **Anyone**. Press **Deploy**.
4. Google asks for permission. It says the app isn’t verified, because you just made it yourself: choose **Advanced**, then **Go to** your project, tick what it asks for, and continue.
5. Copy the **Web app URL**. Opened in a browser, it should say “The mailbox is ready.” In Pages CMS, open **Board**, paste it under **Mailbox link**, and save.

Your email address never appears on the website. At most 50 pictures arrive in a day. To stop them all, empty that box again.

## Go live

1. In this repository on GitHub, open **Settings**, then **Pages**.
2. Under **Source**, choose **GitHub Actions**.
3. Every change now goes live by itself. The **Actions** tab shows each one: a green tick means it worked.

Only the repository’s default branch goes live (the one GitHub opens first). Other branches are built as a check.

To use your own address, fill in **Custom domain** on the same page. Then write it after `url:` in `.pages.yml` too, so the links in Pages CMS open the right page.

## Run it on a laptop

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
npm install
npm run dev
```

The words are in `src/data`, the blog in `src/content/blog`, new pages in `src/content/pages` and the photos in `src/uploads`. `.pages.yml` describes the forms in Pages CMS.

## Thanks

- The look follows [Aditya Chauhan’s site](https://sirfaditya.in).
- Type: [EB Garamond](https://github.com/octaviopardo/EBGaramond12) and [Tiro Devanagari Sanskrit](https://github.com/TiroTypeworks/Indigo), both under the SIL Open Font License.
- Pictures from [The Metropolitan Museum of Art](https://www.metmuseum.org), all in the public domain (CC0): [Black Stork in a Landscape](https://www.metmuseum.org/art/collection/search/454011) on the ideas page, and on the board the [nilgai](https://www.metmuseum.org/art/collection/search/451261), [shamsa](https://www.metmuseum.org/art/collection/search/451286), [pen box](https://www.metmuseum.org/art/collection/search/454353), [inkpot](https://www.metmuseum.org/art/collection/search/448257), [nightjar](https://www.metmuseum.org/art/collection/search/454713), [chess elephant](https://www.metmuseum.org/art/collection/search/199989) and [Indus seal](https://www.metmuseum.org/art/collection/search/324062).
- The scissors on the board are [MediaPipe](https://github.com/google-ai-edge/mediapipe) by Google, under the Apache License 2.0. They run on the visitor’s own device, so photos are never uploaded.
- Built with [Astro](https://astro.build), and edited with [Pages CMS](https://pagescms.org).
