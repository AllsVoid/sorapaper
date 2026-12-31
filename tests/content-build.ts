import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createDecipheriv, pbkdf2Sync } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import test from "node:test";

// A new salt makes even unchanged keys produce different ciphertext. Check the actual plaintext.
function unlock(html: string, passphrase: string) {
  const payload = html.match(/data-encrypted-payload="([^"]+)"/);
  assert.ok(payload, "Missing encrypted payload");
  const decode = (value: string) => Buffer.from(value, "base64");
  const { salt, iterations, iv, aad, ciphertext } = JSON.parse(decode(payload[1]).toString());
  const key = pbkdf2Sync(passphrase, decode(salt), iterations, 32, "sha256");
  const decipher = createDecipheriv("aes-256-gcm", key, decode(iv));
  const bytes = decode(ciphertext);
  decipher.setAAD(Buffer.from(aad));
  decipher.setAuthTag(bytes.subarray(-16));
  return Buffer.concat([decipher.update(bytes.subarray(0, -16)), decipher.final()]).toString();
}

test("successive Astro builds publish only the current, valid content", (t) => {
  // Keep the cache between runs, with dependencies resolved from the parent repo.
  const root = resolve(import.meta.dirname, "..");
  mkdirSync(join(root, "tmp"), { recursive: true });
  const site = mkdtempSync(join(root, "tmp/content-build-"));
  t.after(() => rmSync(site, { recursive: true, force: true, maxRetries: 3 }));
  for (const path of ["astro.config.ts", "package.json", "tsconfig.json", "src"]) {
    cpSync(join(root, path), join(site, path), {
      recursive: true,
      filter: (file) => file !== join(root, "src/content") && !file.endsWith(".test.ts")
    });
  }
  function configure(base: string) {
    writeFileSync(join(site, "sorapaper.ts"), `export default {
      site: { base: "${base}" }, space: { projects: true, stats: ${base !== "/tags"}, photos: ${base !== "/tags"}, moments: true },
      home: { sidebar: ["profile", "tags", "moments"], momentsLimit: 1 },
      ui: { en: { pages: { taggedDescription: "Custom tag summary" } } },
      footer: { icp: {}, publicSecurity: { number: "IncompleteRecord" } },
      author: { links: [{ label: "Feed", href: "/rss.xml" }, { label: "Mail", href: "mailto:test@example.org" },
        ${base === "/tags" ? '{ label: "Photos", href: "/tags/photos/" }, { label: "About", href: "/tags/about/" }' : ""}
      ] }
    };`);
  }
  configure("/tags");
  const blog = join(site, "src/content/blog");
  const project = join(site, "src/content/projects/demo.md");
  for (const folder of ["blog", "projects", "friends", "photos", "moments"]) mkdirSync(join(site, "src/content", folder), { recursive: true });
  cpSync(join(root, "scripts/doctor.ts"), join(site, "scripts/doctor.ts"));
  cpSync(join(root, "public/covers/sky.svg"), join(site, "public/photos/sky.svg"));
  writeFileSync(join(site, "src/content/photos/sky.md"), "---\ndate: 2026-01-01\nsrc: /photos/sky.svg\nalt: Sky\n---");
  const dist = join(site, "dist");
  const output = (path: string) => readFileSync(join(dist, path), "utf8");
  function post(file: string, fields: string, body = "") {
    writeFileSync(join(blog, file), ["---", "title: BuildFixture", "description: Test", "pubDate: 2026-01-01", fields, "---", body].join("\n"));
  }
  function astro(command: "sync" | "build", passphrase?: string, error?: RegExp) {
    const result = spawnSync(process.execPath, [join(root, "node_modules/astro/bin/astro.mjs"), command], {
      cwd: site, encoding: "utf8", env: {
        ...process.env, ASTRO_TELEMETRY_DISABLED: "1", SORAPAPER_ENCRYPTION_KEYS: undefined,
        SORAPAPER_ENCRYPTION_KEY_ROTATION: passphrase
      }
    });
    if (result.error) throw result.error;
    const log = result.stdout + result.stderr;
    if (!error) return assert.equal(result.status, 0, log);
    assert.ok(result.status, log);
    assert.match(log, error);
  }

  writeFileSync(project, "---\nname: RemovedProject\ndescription: Test\n---\n");
  post("earlier.md", "slug: rain\ntags: [Design, About, Photos]", [
    "## Start", "", "[Design](/tags/design/) [About](/tags/about/) [Photos](/tags/photos/)", "",
    ':::encrypted{key="rotation"}', "PrivateMarkdown", ":::"
  ].join("\n"));
  const moment = (lang: string) => join(site, "src/content/moments", lang + ".md");
  const unfinished = ':::encrypted{key="draft-unavailable"}\nDraftContentOnly\n:::';
  post("pending.md", "draft: true", unfinished);
  post("pending-mdx.mdx", "draft: true", unfinished);
  post("invalid-body.md", "draft: true", ':::encrypted\nText[^1]\n\n[^1]: Note\n:::');
  writeFileSync(moment("pending"), "---\ndate: 2026-01-01\ndraft: true\n---\n" + unfinished);
  for (const lang of ["zh", "en"]) {
    writeFileSync(moment(lang), [
      "---", "date: 2026-01-01", "lang: " + lang,
      "references: [{ id: ok, title: Example, url: 'https://example.org' }]", "---",
      "Public **moment** " + lang, "", "[[rain#start]] Note[^1] again[^1] :cite[ok].", "",
      ':::encrypted{password="MomentKey"}', "HiddenNote[^2]", ":::", "",
      "[^1]: Test", "", "[^2]: Public definition"
    ].join("\n"));
  }
  post("empty.md", "");
  post("sample.mdx", "", [
    "[[rain]]", "", '<a href="/tags/design/">Read</a>', "", '<img src="/photos/sky.svg" alt="Demo" />', "",
    '~~~js title="Example.js" url="https://example.org"', "const sample = 1;", "~~~", "",
    ':::encrypted{password="InlineFixtureKey"}', "PrivateMdx [link](/posts/private-target/)", "",
    "~~~ts", "const hiddenMdxCode = 2;", "~~~", ":::"
  ].join("\n"));
  doctor();
  astro("sync");
  astro("build", "rotation-A");
  assert.ok(!existsSync(join(dist, "posts/pending/index.html")));
  assert.ok(!existsSync(join(dist, "posts/pending-mdx/index.html")));
  assert.match(unlock(output("posts/rain/index.html"), "rotation-A"), /PrivateMarkdown/);
  assert.match(output("projects/index.html"), /RemovedProject/);
  assert.match(output("posts/empty/index.html"), /BuildFixture/);
  assert.match(output("rss.xml"), /\/tags\/posts\/rain\//);
  assert.doesNotMatch(output("index.html"), /IncompleteRecord/);
  assert.match(output("index.html"), /href="\/tags\/rss.xml" aria-label="Feed"/);
  for (const lang of ["zh", "en"]) {
    assert.ok(output("index.html").includes(`href="/tags/moments/#moment-${lang}"`));
    assert.ok(output("index.html").includes("Public moment " + lang));
  }
  assert.doesNotMatch(output("index.html"), /#moment-pending|data-encrypted-payload|Public definition/);
  assert.match(output("index.html"), /href="mailto:test@example.org"/);
  assert.match(output("posts/rain/index.html"), /href="\/tags\/tags\/design\/">Design<\/a>/);
  const design = output("tags/design/index.html");
  assert.match(design, /<p[^>]*>1 post<\/p>\s*<p[^>]*>Custom tag summary<\/p>/);
  for (const tag of ["About", "Photos"]) {
    const path = "tags/" + tag.toLowerCase() + "/";
    assert.ok(output("index.html").includes(`href="/tags/${path}" aria-label="${tag}"`));
    assert.ok(output("posts/rain/index.html").includes(`href="/tags/${path}">${tag}</a>`));
    assert.match(output(path + "index.html"), /\/tags\/posts\/rain\//);
  }
  const mdx = output("posts/sample/index.html");
  assert.match(mdx, /href="\/tags\/posts\/rain\/"/);
  assert.match(mdx, /href="\/tags\/tags\/design\/">Read<\/a>/);
  assert.match(mdx, /src="\/tags\/photos\/sky.svg"/);
  assert.match(mdx, /class="code-window-title"[^>]*>Example\.js</);
  assert.match(mdx, /aria-label="Expand code block"/);
  assert.match(mdx, /aria-label="Copy code"/);
  assert.match(mdx, />View source<\/a>/);
  const moments = output("moments/index.html").match(/<article\b[^>]*id="moment-[^"]+"[^>]*>[\s\S]*?<\/article>/g);
  assert.equal(moments?.length, 2);
  const seen = new Set<string>();
  for (const html of moments!) {
    assert.match(html, /href="\/tags\/posts\/rain\/#start"/);
    assert.doesNotMatch(html, /sp:mention:|data-post-link/);
    const privatePart = unlock(html, "MomentKey");
    assert.match(privatePart, /HiddenNote[\s\S]*href="#sp:moment:/);
    const unlocked = html + privatePart;
    const ids = Array.from(unlocked.matchAll(/\bid="([^"]+)"/g), ([, id]) => id);
    for (const id of ids) {
      assert.ok(!seen.has(id), "Duplicate moment ID " + id);
      seen.add(id);
    }
    const targets = Array.from(unlocked.matchAll(/(?:href="#|aria-(?:describedby|labelledby)=")([^"]+)"/g), ([, id]) => id);
    assert.equal(targets.length, 12);
    for (const id of targets) assert.ok(ids.includes(id), "Missing local target " + id);
  }
  const privateMdx = unlock(mdx, "InlineFixtureKey");
  assert.match(privateMdx, /data-code="const hiddenMdxCode = 2;"/);
  assert.match(privateMdx, /aria-label="Expand code block"/);
  assert.match(privateMdx, /PrivateMdx.*\/tags\/posts\/private-target\//);
  for (const path of readdirSync(dist, { recursive: true, encoding: "utf8" })) {
    if (/\.(html|xml|js)$/.test(path)) {
      assert.doesNotMatch(output(path), /PrivateMarkdown|PrivateMdx|hiddenMdxCode|private-target|InlineFixtureKey|rotation-A|DraftContentOnly|draft-unavailable|HiddenNote|MomentKey/, path);
    }
  }

  writeFileSync(moment("newest"), "---\ndate: 2026-01-02\nlang: zh\nsummary: ExplicitSummary\n---\nUnlistedBody");
  astro("build", "rotation-B");
  assert.match(output("index.html"), /ExplicitSummary/);
  assert.doesNotMatch(output("index.html"), /UnlistedBody|#moment-zh/);
  assert.match(output("index.html"), /#moment-en/);
  unlinkSync(moment("newest"));
  const rotated = output("posts/rain/index.html");
  assert.match(unlock(rotated, "rotation-B"), /PrivateMarkdown/);
  assert.throws(() => unlock(rotated, "rotation-A"));
  astro("build", undefined, /missing passphrase/i);
  post("pending.md", "draft: false", unfinished);
  astro("build", "rotation-B", /missing passphrase.*draft-unavailable/i);
  unlinkSync(join(blog, "pending.md"));
  unlinkSync(moment("pending"));
  post("rain.md", "draft: true");
  astro("build", "rotation-B", /duplicate.*rain|same slug.*rain/i);
  unlinkSync(join(blog, "rain.md"));
  post("bad.md", "", ':::encrypted{password="test"}\nText[^1]\n\n[^1]: Note\n:::');
  astro("build", "rotation-B", /footnote and link definitions/i);
  unlinkSync(join(blog, "bad.md"));
  writeFileSync(moment("zh"), "---\ndate: 2026-01-01\n---\n[[rain#absent]] :cite[unknown]");
  astro("build", "rotation-B", /Unknown reference ID[\s\S]*missing Wiki heading: rain#absent/i);
  unlinkSync(moment("zh"));
  unlinkSync(moment("en"));

  for (const file of readdirSync(blog)) unlinkSync(join(blog, file));
  unlinkSync(project);
  astro("build");
  assert.ok(!existsSync(join(dist, "posts/rain/index.html")));
  assert.ok(!existsSync(join(dist, "posts/sample/index.html")));
  assert.doesNotMatch(output("index.html") + output("rss.xml"), /BuildFixture/);
  assert.doesNotMatch(output("projects/index.html"), /RemovedProject/);
  assert.doesNotMatch(output("index.html"), /data-module="moments"|class="moment-link"/);

  function doctor() {
    const result = spawnSync(process.execPath, ["--experimental-strip-types", "scripts/doctor.ts"], {
      cwd: site, encoding: "utf8", env: { ...process.env, SORAPAPER_ENCRYPTION_KEY_ROTATION: "rotation-A" }
    });
    assert.equal(result.status, 0, result.stdout + result.stderr);
  }
  configure("/photos");
  doctor();
  astro("build");
  assert.match(output("photos/index.html"), /src="\/photos\/photos\/sky.svg"[^>]*width="640" height="360"/);

  cpSync(join(root, "public/covers/sky.svg"), join(site, "public/posts/sky.svg"));
  post("about.md", "tags: [Design]", "AboutPostTarget");
  post("nested.md", "slug: tags/design", "NestedPostTarget");
  post("source.md", "cover: { src: /posts/sky.svg, alt: Sky }\nogImage: /posts/sky.svg",
    "[AboutPost](/posts/about/) [Nested](/posts/tags/design/) [[about]] ![Sky](/posts/sky.svg)");
  configure("/posts");
  doctor();
  astro("build");
  const source = output("posts/source/index.html");
  assert.match(source, /href="\/posts\/posts\/about\/"[^>]*data-post-link="1"[^>]*>AboutPost<\/a>/);
  assert.match(source, /href="\/posts\/posts\/tags\/design\/"[^>]*data-post-link="2"[^>]*>Nested<\/a>/);
  assert.match(source, /data-post-preview="1 3"/);
  assert.match(output("posts/about/index.html"), /AboutPostTarget[\s\S]*href="\/posts\/posts\/source\/#sp%3Amention%3A1"/);
  assert.match(output("posts/tags/design/index.html"), /NestedPostTarget[\s\S]*href="\/posts\/posts\/source\/#sp%3Amention%3A2"/);
  const image = "https://example.com/posts/posts/sky.svg";
  assert.ok(source.includes(`property="og:image" content="${image}"`));
  assert.ok(source.includes("pic=" + encodeURIComponent(image)));
  assert.ok(output("og/posts/source.svg").includes(`<image href="${image}"`));

  for (const base of ["/博客", "/with space", "/with%20space"]) {
    configure(base);
    post("local.md", "cover: { src: /posts/sky.svg, alt: Sky }",
      `[About](/about/) [Design](/tags/design/) ![Sky](/posts/sky.svg) [Prefixed](${encodeURI(decodeURI(base))}/about/)`);
    doctor();
  }
});
