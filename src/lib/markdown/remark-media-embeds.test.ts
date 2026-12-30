import assert from "node:assert/strict";
import test from "node:test";
import type { Nodes, Root } from "mdast";
import { VFile } from "vfile";

import remarkMediaEmbeds, { createMediaEmbedNode, parseMediaEmbed } from "./remark-media-embeds.ts";

function mediaData(node: Nodes | ReturnType<typeof createMediaEmbedNode>, ...path: number[]) {
  for (const index of path) {
    assert.ok("children" in node);
    node = node.children[index];
  }
  assert.ok(node.data?.hProperties);
  return { hName: node.data.hName, hProperties: node.data.hProperties };
}

test("parses supported music providers", () => {
  assert.equal(parseMediaEmbed("music", "https://music.163.com/#/song?id=19723756")?.provider, "netease");
  assert.equal(parseMediaEmbed("music", "qq:0039MnYb0qxYhV")?.provider, "qq");
  assert.equal(parseMediaEmbed("music", "spotify:track:11dFghVXANMlKmJXsNCbNl")?.provider, "spotify");
  assert.deepEqual(parseMediaEmbed("music", "netease:playlist:60198")?.meting, {
    server: "netease",
    type: "playlist",
    id: "60198"
  });
});

test("preserves NetEase types across query, hash and path links", () => {
  for (const type of ["song", "album", "playlist", "artist"]) {
    for (const path of [type + "?uid=1&id=123", "#/" + type + "?id=123", type + "/123/"]) {
      const embed = parseMediaEmbed("music", "https://music.163.com/" + path);
      assert.deepEqual(embed?.meting, { server: "netease", type, id: "123" });
      assert.equal(embed?.href, "https://music.163.com/" + type + "?id=123");
    }
  }
  assert.equal(parseMediaEmbed("music", "https://music.163.com/album?id=bad"), undefined);
});

test("parses supported video providers", () => {
  assert.equal(parseMediaEmbed("video", "https://www.bilibili.com/video/BV1B7411m7LV")?.provider, "bilibili");
  assert.equal(parseMediaEmbed("video", "https://www.bilibili.com/bangumi/play/ep123456")?.src, "https://player.bilibili.com/player.html?episodeId=123456&autoplay=0&danmaku=0");
  assert.equal(parseMediaEmbed("video", "https://youtu.be/M7lc1UVf-VE")?.provider, "youtube");
});

test("rejects unknown providers and mismatched media types", () => {
  assert.equal(parseMediaEmbed("music", "https://example.com/song/1"), undefined);
  assert.equal(parseMediaEmbed("music", "https://youtu.be/M7lc1UVf-VE"), undefined);
  assert.equal(parseMediaEmbed("video", "https://open.spotify.com/track/11dFghVXANMlKmJXsNCbNl"), undefined);
});

test("creates a lazy, allowlisted iframe node", () => {
  const embed = parseMediaEmbed("video", "youtube:M7lc1UVf-VE");
  assert.ok(embed);
  const node = createMediaEmbedNode(embed);
  const iframe = mediaData(node, 0, 0);

  assert.equal(iframe.hProperties.loading, "lazy");
  assert.equal(iframe.hProperties.src, "https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?playsinline=1&rel=0");
  assert.equal(iframe.hProperties.allowFullScreen, true);
  assert.equal(node.children.length, 1);
});

test("transforms the requested single-line syntax", () => {
  const tree: Root = {
    type: "root",
    children: [
      {
        type: "paragraph",
        children: [{ type: "text", value: ":::music https://music.163.com/song?id=19723756:::" }]
      }
    ]
  };

  remarkMediaEmbeds()(tree, new VFile());

  assert.equal(mediaData(tree, 0).hName, "figure");
  assert.deepEqual(mediaData(tree, 0).hProperties.className, ["media-embed", "media-embed-music", "media-provider-netease", "media-player"]);
  assert.equal(mediaData(tree, 0, 0).hName, "meting-js");
});

test("transforms single-line URLs after Markdown autolinking", () => {
  const tree: Root = {
    type: "root",
    children: [
      {
        type: "paragraph",
        children: [
          { type: "text", value: ":::video " },
          { type: "link", url: "https://www.bilibili.com/video/BV1B7411m7LV", children: [{ type: "text", value: "https://www.bilibili.com/video/BV1B7411m7LV" }] },
          { type: "text", value: ":::" }
        ]
      }
    ]
  };

  remarkMediaEmbeds()(tree, new VFile());

  assert.equal(mediaData(tree, 0).hProperties["data-media-provider"], "bilibili");
});

test("transforms leaf directives with provider and ref", () => {
  const tree: Root = {
    type: "root",
    children: [
      { type: "leafDirective", name: "music", attributes: { provider: "netease", ref: "19723756" }, children: [] },
      { type: "leafDirective", name: "music", attributes: { provider: "spotify", ref: "track:11dFghVXANMlKmJXsNCbNl" }, children: [] },
      { type: "leafDirective", name: "video", attributes: { provider: "bilibili", ref: "ep123456" }, children: [] }
    ]
  };

  remarkMediaEmbeds()(tree, new VFile());

  assert.equal(mediaData(tree, 0).hProperties["data-media-provider"], "netease");
  assert.equal(mediaData(tree, 1).hProperties["data-media-provider"], "spotify");
  assert.equal(mediaData(tree, 2, 0, 0).hProperties.src, "https://player.bilibili.com/player.html?episodeId=123456&autoplay=0&danmaku=0");
});

test("transforms Meting playlists and local music", () => {
  const tree: Root = {
    type: "root",
    children: [
      { type: "leafDirective", name: "music", attributes: { provider: "netease", type: "playlist", ref: "60198" }, children: [] },
      {
        type: "leafDirective",
        name: "music",
        attributes: {
          provider: "local",
          src: "/media/song.mp3",
          title: "Local song",
          artist: "SoraPaper",
          cover: "/media/cover.webp"
        },
        children: []
      }
    ]
  };

  remarkMediaEmbeds()(tree, new VFile());

  assert.deepEqual(mediaData(tree, 0, 0).hProperties, {
    server: "netease",
    type: "playlist",
    id: "60198",
    preload: "none"
  });
  assert.equal(mediaData(tree, 0, 1).hProperties.href, "https://music.163.com/playlist?id=60198");
  assert.equal(mediaData(tree, 1).hProperties["data-media-provider"], "local");
  assert.equal(mediaData(tree, 1, 0).hProperties.url, "/media/song.mp3");
  assert.equal(mediaData(tree, 1, 0).hProperties.name, "Local song");
});

test("rejects unsafe or incomplete local music", () => {
  const unsafeTree: Root = {
    type: "root",
    children: [
      { type: "leafDirective", name: "music", attributes: { provider: "local", src: "javascript:alert(1)", title: "Unsafe" }, children: [] }
    ]
  };

  assert.throws(
    () => remarkMediaEmbeds()(unsafeTree, new VFile()),
    /Unsupported music media reference/
  );
});

test("rejects incomplete provider and ref pairs", () => {
  const tree: Root = {
    type: "root",
    children: [
      { type: "leafDirective", name: "music", attributes: { provider: "netease" }, children: [] }
    ]
  };

  assert.throws(
    () => remarkMediaEmbeds()(tree, new VFile()),
    /Unsupported music media reference/
  );
});

test("rejects unsupported Meting media types", () => {
  const tree: Root = {
    type: "root",
    children: [
      { type: "leafDirective", name: "music", attributes: { provider: "netease", type: "podcast", ref: "19723756" }, children: [] }
    ]
  };

  assert.throws(
    () => remarkMediaEmbeds()(tree, new VFile()),
    /Unsupported music media reference/
  );
});

test("transforms container directives with src attributes", () => {
  const tree: Root = {
    type: "root",
    children: [
      {
        type: "containerDirective",
        name: "video",
        attributes: { src: "https://www.bilibili.com/video/BV1B7411m7LV", title: "演示视频" },
        children: []
      }
    ]
  };

  remarkMediaEmbeds()(tree, new VFile());

  const iframe = mediaData(tree, 0, 0, 0);
  assert.equal(iframe.hProperties.title, "演示视频");
});
