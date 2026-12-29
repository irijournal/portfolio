// Turns text from Pages CMS (Markdown) into HTML: links work wherever the site is hosted, and photos are made light.
import { getImage } from 'astro:assets';
import { markdownToHtml, type HastPluginDefinition, type MdastPluginDefinition } from 'satteri';
import { picture } from './pictures';
import { at } from './site';

const WIDEST = 1330; // twice the width of the text

const links: MdastPluginDefinition = {
  name: 'links',
  link(node, ctx) {
    ctx.setField(node, 'url', at(node.url));
  },
};

const pictures: HastPluginDefinition = {
  name: 'pictures',
  element: {
    filter: ['img'],
    async visit(node, ctx) {
      const path = String(node.properties.src);
      if (!path.startsWith('/uploads/')) return;
      const file = await picture(path);
      if (!file) return ctx.removeNode(node);
      const { src, srcSet, attributes } = await getImage({
        src: file,
        width: Math.min(file.width, WIDEST),
        widths: [400, 700, 1000, WIDEST].filter((width) => width <= file.width),
        sizes: '(min-width: 760px) 665px, calc(100vw - 44px)',
      });
      const { width, height, sizes } = attributes;
      for (const [name, value] of Object.entries({ src, srcset: srcSet.attribute, sizes, width, height, loading: 'lazy' })) {
        if (value) ctx.setProperty(node, name, value);
      }
    },
  },
};

export async function prose(markdown: string) {
  const features = { gfm: true, smartPunctuation: true };
  return (await markdownToHtml(markdown, { features, mdastPlugins: [links], hastPlugins: [pictures] })).html;
}
