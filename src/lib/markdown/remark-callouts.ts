import type { Image, Link, List, Nodes, Paragraph, Root, RootContent } from "mdast";
import type { ContainerDirective } from "mdast-util-directive";
import { textContent } from "./remark-inline-text.ts";

const calloutLabels: Record<string, string> = {
  note: "Note",
  info: "Info",
  tips: "Tips",
  tip: "Tips",
  warning: "Warning",
  success: "Success",
  error: "Error"
};

const calloutTypes = new Set(Object.keys(calloutLabels));
const loadingValues = new Set(["lazy", "eager"]);
const decodingValues = new Set(["async", "sync", "auto"]);
const booleanAttributeValues = new Map([
  ["true", "true"],
  ["false", "false"]
]);

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function visit(node: Nodes, callback: (node: Nodes) => void) {
  callback(node);

  if (!("children" in node) || !Array.isArray(node.children)) return;

  for (const child of node.children) {
    visit(child, callback);
  }
}

function getDirectiveLabel(node: ContainerDirective, fallback: string) {
  const firstChild = node.children?.[0];

  if (
    firstChild?.type === "paragraph" &&
    firstChild.data?.directiveLabel &&
    firstChild.children?.length > 0
  ) {
    const title = firstChild.children
      .filter((child) => child.type === "text")
      .map((child) => child.value)
      .join("")
      .trim();

    node.children.shift();

    if (title) return title;
  }

  return fallback;
}

function isOpenDetails(node: ContainerDirective) {
  const open: unknown = node.attributes?.open;
  return open === "" || open === true || open === "true";
}

function getStringAttribute(node: ContainerDirective, key: string) {
  const value = node.attributes?.[key];
  if (typeof value !== "string") return undefined;

  const trimmed = value.trim();
  return trimmed || undefined;
}

function getImageScale(node: ContainerDirective) {
  const rawScale = getStringAttribute(node, "scale");
  const scale = Number(rawScale ?? 100);

  if (!Number.isFinite(scale)) return 100;
  return Math.min(100, Math.max(1, scale));
}

function getImageRatio(node: ContainerDirective) {
  const rawRatio = getStringAttribute(node, "ratio");
  if (!rawRatio) return "16 / 9";

  const ratio = rawRatio.replace(/\s+/g, "");
  if (/^\d+(?:\.\d+)?\/\d+(?:\.\d+)?$/.test(ratio)) {
    return ratio.replace("/", " / ");
  }

  return "16 / 9";
}

function getAllowedValue(node: ContainerDirective, key: string, allowedValues: Set<string>, fallback: string) {
  const value = getStringAttribute(node, key);
  return value && allowedValues.has(value) ? value : fallback;
}

function getBooleanAttribute(node: ContainerDirective, key: string) {
  const value: unknown = node.attributes?.[key];
  if (value === "" || value === true) return "true";
  if (value === false) return "false";
  if (typeof value !== "string") return undefined;

  return booleanAttributeValues.get(value.trim().toLowerCase());
}

// The generated figure uses hName to nest a player and fallback image inside a link.
type LiveFrame = Omit<Paragraph, "children"> & { children: [Paragraph, Image] };
type ImageLink = Omit<Link, "children"> & { children: [LiveFrame | Image] };
type GalleryImage = ContainerDirective & { _soraPaperGalleryItem?: boolean };

function transformImage(node: GalleryImage) {
  const src = getStringAttribute(node, "src");
  if (!src) return;

  const alt = getStringAttribute(node, "alt") ?? "";
  const caption = getStringAttribute(node, "caption");
  const credit = getStringAttribute(node, "credit");
  const href = getStringAttribute(node, "href");
  const live = getStringAttribute(node, "live");
  const liveControls = getBooleanAttribute(node, "liveControls");
  const livePreload = getBooleanAttribute(node, "livePreload");
  const photoTime = getStringAttribute(node, "photoTime");
  const title = getStringAttribute(node, "title");
  const rounded = getBooleanAttribute(node, "rounded") !== "false";
  const scale = getImageScale(node);
  const ratio = getImageRatio(node);
  const loading = getAllowedValue(node, "loading", loadingValues, "lazy");
  const decoding = getAllowedValue(node, "decoding", decodingValues, "async");
  const imageNode = {
    type: "image",
    url: src,
    alt,
    title,
    data: {
      hProperties: {
        className: ["image-block-media"],
        loading,
        decoding
      }
    }
  } satisfies Image;
  const livePlayerNode: LiveFrame | undefined = live
    ? {
        type: "paragraph",
        data: {
          hName: "div",
          hProperties: {
            className: ["live-photo-frame"],
            ...(alt ? { role: "img", "aria-label": alt } : {}),
            "data-live-photo-frame": "true"
          }
        },
        children: [
          {
            type: "paragraph",
            data: {
              hName: "div",
              hProperties: {
                className: ["live-photo-player"],
                "data-live-photo": "true",
                "data-live-photo-target": "true",
                "data-photo-src": src,
                "data-video-src": live,
                ...(photoTime ? { "data-photo-time": photoTime } : {}),
                ...(liveControls ? { "data-shows-native-controls": liveControls } : {}),
                ...(livePreload ? { "data-proactively-loads-video": livePreload } : {})
              }
            },
            children: []
          },
          {
            ...imageNode,
            data: {
              hProperties: {
                ...imageNode.data.hProperties,
                className: ["image-block-media", "live-photo-fallback"]
              }
            }
          }
        ]
      }
    : undefined;
  const baseMediaNode = livePlayerNode ?? imageNode;
  const mediaNode: ImageLink | LiveFrame | Image = href
    ? {
        type: "link",
        url: href,
        children: [baseMediaNode],
        data: {
          hProperties: {
            className: ["image-block-link"]
          }
        }
      }
    : baseMediaNode;

  node.data = {
    hName: "figure",
    hProperties: {
      className: [
        "image-block",
        rounded ? "image-block-rounded" : "image-block-square",
        ...(node._soraPaperGalleryItem === true ? ["gallery-item"] : []),
        ...(live ? ["image-block-live"] : [])
      ],
      style: `--image-scale: ${scale}%; --image-ratio: ${ratio};`,
      "data-scale": String(scale),
      ...(node._soraPaperGalleryItem === true ? { "data-gallery-item": "true" } : {}),
      ...(live ? { "data-live": "true", "data-live-src": live, "data-live-photo-src": src } : {})
    }
  };

  const figure: { children: (RootContent | LiveFrame | ImageLink)[] } = node;
  figure.children = [mediaNode];

  if (caption || credit) {
    node.children.push({
      type: "paragraph",
      data: {
        hName: "figcaption",
        hProperties: {
          className: ["image-block-caption"]
        }
      },
      children: [caption, caption && credit ? " · " : undefined, credit]
        .filter((value) => value !== undefined)
        .map((value) => ({ type: "text", value }))
    });
  }
}

function transformGallery(node: ContainerDirective) {
  const images = node.children?.filter(
    (child): child is GalleryImage => child.type === "containerDirective" && child.name === "img"
  ) ?? [];

  if (images.length === 0) return;

  const layout = getAllowedValue(node, "layout", new Set(["carousel", "stack"]), "carousel");
  const title = getDirectiveLabel(node, "");
  const rounded = getBooleanAttribute(node, "rounded") !== "false";

  for (const image of images) {
    image._soraPaperGalleryItem = true;
  }

  node.data = {
    hName: "figure",
    hProperties: {
      className: ["gallery-block", `gallery-${layout}`, rounded ? "gallery-rounded" : "gallery-square"],
      "data-gallery": "true",
      "data-gallery-layout": layout,
      "data-gallery-rounded": String(rounded),
      tabindex: 0,
      role: "group",
      "aria-roledescription": "carousel",
      "aria-label": title || "Image gallery"
    }
  };

  const contentOpen = layout === "stack"
    ? '<div class="gallery-stage">'
    : '<div class="gallery-viewport"><div class="gallery-track">';
  const contentClose = layout === "stack" ? "</div>" : "</div></div>";

  node.children = [
    {
      type: "html",
      value: `<button class="gallery-control gallery-previous" type="button" data-gallery-previous aria-label="Previous image">‹</button>${contentOpen}`
    },
    ...images,
    {
      type: "html",
      value: `${contentClose}<button class="gallery-control gallery-next" type="button" data-gallery-next aria-label="Next image">›</button><div class="gallery-meta"><div class="gallery-dots" data-gallery-dots></div><span class="gallery-counter" data-gallery-counter aria-live="polite">1 / ${images.length}</span></div>${title ? `<figcaption class="gallery-caption">${escapeHtml(title)}</figcaption>` : ""}`
    }
  ];
}

function transformCallout(node: ContainerDirective) {
  const type = node.name === "tip" ? "tips" : node.name;
  const title = getDirectiveLabel(node, calloutLabels[node.name]);

  node.data = {
    hName: "aside",
    hProperties: {
      className: ["callout", `callout-${type}`],
      "data-callout": type
    }
  };

  node.children.unshift({
    type: "paragraph",
    data: {
      hName: "p",
      hProperties: {
        className: ["callout-title"]
      }
    },
    children: [{ type: "text", value: title }]
  });
}

function transformDetails(node: ContainerDirective) {
  const title = getDirectiveLabel(node, "Details");

  node.data = {
    hName: "details",
    hProperties: {
      className: ["details-block"],
      ...(isOpenDetails(node) ? { open: true } : {})
    }
  };

  node.children.unshift({
    type: "paragraph",
    data: {
      hName: "summary",
      hProperties: {
        className: ["details-summary"]
      }
    },
    children: [{ type: "text", value: title }]
  });
}

function markList(list: List, name: string) {
  list.data = { hProperties: { className: [`${name}-list`], role: "list" } };
  if (name !== "filetree") return;

  for (const item of list.children) {
    const nested = item.children.filter((child): child is List => child.type === "list" && !child.ordered);
    const label = item.children[0];
    const directory = nested.length > 0 || (label?.type === "paragraph" && textContent(label).endsWith("/"));
    item.data = { hProperties: { "data-filetree-kind": directory ? "directory" : "file" } };
    for (const child of nested) markList(child, name);
  }
}

function transformListBlock(node: ContainerDirective) {
  const lists = node.children.filter((child): child is List => child.type === "list" && child.ordered === (node.name === "steps"));
  if (!lists.length) return;

  const [label] = node.children;
  const caption = label.type === "paragraph" && label.data?.directiveLabel;
  if (caption && label.data) label.data.hName = "figcaption";
  node.data = {
    hName: caption ? "figure" : "div",
    hProperties: { className: [`${node.name}-block`] }
  };
  for (const list of lists) markList(list, node.name);
}

function transformTabs(node: ContainerDirective, tabSetId: string) {
  const tabs = node.children?.filter((child): child is ContainerDirective => child.type === "containerDirective" && child.name === "tab") ?? [];

  if (tabs.length === 0) return;

  node.data = {
    hName: "div",
    hProperties: {
      className: ["tabs-block"]
    }
  };

  node.children = tabs.flatMap((tab, index) => {
    const tabId = `${tabSetId}-${index + 1}`;
    const title = escapeHtml(getDirectiveLabel(tab, `Tab ${index + 1}`));
    const checked = index === 0 ? " checked" : "";

    return [
      {
        type: "html",
        value: `<input class="tabs-input" type="radio" id="${tabId}" name="${tabSetId}"${checked}>`
      },
      {
        type: "html",
        value: `<label class="tabs-label" for="${tabId}">${title}</label><div class="tabs-panel">`
      },
      ...tab.children,
      {
        type: "html",
        value: "</div>"
      }
    ];
  });
}

export default function remarkCallouts() {
  let tabSetIndex = 0;

  return (tree: Root) => {
    visit(tree, (node) => {
      if (node.type !== "containerDirective") return;

      if (calloutTypes.has(node.name)) {
        transformCallout(node);
        return;
      }

      if (node.name === "details") {
        transformDetails(node);
        return;
      }

      if (node.name === "steps" || node.name === "filetree") {
        transformListBlock(node);
        return;
      }

      if (node.name === "gallery") {
        transformGallery(node);
        return;
      }

      if (node.name === "img") {
        transformImage(node);
        return;
      }

      if (node.name === "tabs") {
        tabSetIndex += 1;
        transformTabs(node, `sorapaper-tabs-${tabSetIndex}`);
      }
    });
  };
}
