---
title: "My Reimagined Website"
description: "An introduction to the tech stack and tools powering my shiny new redesign."
pubDate: "2026-12-02"
tags:
  - "web-development"
  - "general"
  - "open-source"
  - "programming"
cover: "./_assets/my-reimagined-website-cover.png"
coverUrl: "/uploads/my-reimagined-website-cover.png"
coverAlt: "Astro, Netlify, and Markdown logos"
hideCover: false
---

A software developer rebuilding their website — it's a tale as old as time. We get the itch to try something new, whether it's a different design or new technologies. And the personal homepage is a perfect playground for a degree of experimentation.

This website has content going back to 2019, after a clean break from the older site I had from the early 2010s that had fallen into disrepair. In that time, this is now the fourth iteration of that site. A brief timeline:

- **2019:** Launched the site, with [WordPress](https://wordpress.org/) as the backend
- **2020:** Soft-launched a redesign, using the [Eleventy](https://www.11ty.dev/) static site generator, but the pandemic took my time and energy away from further development on it
- **2021:** Got back into working on the site and relaunched again, using the [Elder.js](https://github.com/Elderjs/elderjs) static site generator
- **2026:** You are here. Read on for more about the reasons for this redesign and my current stack

## The Why

I alluded to this just a bit in [my last post](/posts/is-this-thing-on/), but my last design had gotten way out of date, clunky, and limiting to my ability to easily create new content. I was using Elder.js, a [Svelte](https://svelte.dev/)-based static site generator, to build the site itself, while the content was coming from [Strapi](https://strapi.io/), an open-source content management system that I was hosting in my home lab. I viewed this as an experimental setup of sorts, giving me the freedom to try out a headless content management setup. Using something like Strapi decouples the content from the design, unlike a legacy content management system like the WordPress setup I employed back in 2019.

Unfortunately, my Strapi setup became a headache to maintain when I just wanted to blog. Having it running in my home lab meant it wasn't always easy to just access and blog on. From off network, I'd need VPN access to the home lab. And it was never the top priority application actually running in the home lab, so if it crashed or needed an update, it needed to take a number and line up behind things like [Home Assistant](https://www.home-assistant.io/) (smart home) and [UniFi](https://ui.com/) (Wi-Fi and networking) that people in the house actually depend on.

Meanwhile, Elder.js began to see its maintenance wane (as of this writing, it hasn't been updated in four years). I picked it because it was an interesting-looking SSG with a lot of good ideas, and I liked working with Svelte. However, in hindsight, going with a more mainstream SSG would have likely been a better choice. Thus, we arrive at present day, and my new and improved setup.

## The What

This time around, my focus was geared towards my own usability. Sure, aesthetics and end-user experience were important, but most of all, I wanted to be able to publish content quickly and effectively. To that end, I decided to build on [Astro](https://astro.build/). Their own website describes them best:

> **Astro** is a JavaScript web framework optimized for building fast, content-driven websites.

That's exactly what I was going for here. This website is content-focused, with minimal interactivity, and I want a fast and enjoyable user experience. Boxes checked. Astro is also a well-documented, well-supported framework, and I'm confident in its long-term viability. They are prepared for agentic development, with an MCP server to help agents surface the latest dev documentation and best practices.

I continue to host on [Netlify](https://www.netlify.com/), a great place for a statically generated site. Netlify helped pioneer the Jamstack architecture (JavaScript, APIs, and Markup) over a decade ago, and I've been using them for this site since switching to a statically generated approach in 2020.

Finally, I wanted to write in pure Markdown. I didn't want the overhead of any type of content management system to add maintenance challenges or other friction. So, the written content itself is fetched at build time from pure Markdown files with no trips to any databases.

## The How

So, those are the technical details. Here's the nitty-gritty on how I got the site off the ground.

### 1. Pulling out my old content

I had a mix of lower-cost agents (primarily GPT-6 Luna and Deepseek 4.1 Flash) comb through the then-live version of my old site, as well as an export of my Strapi content. With this, the agents were able to aggregate and restructure my old written content into pure Markdown, removing any Elder.js-specific customizations such as custom shortcodes. Assets were also pulled into a new project structure.

### 2. Iterating on the design

AI agents still struggle with design, so I was heavily in the loop for this portion. I leaned on heavier models such as Claude Opus 5.5 and Gemini 4 Carbon to work through an iterative design process. I leveraged the excellent [Impeccable](https://impeccable.style/) design skill and the aforementioned Astro MCP to help me along, converting the old Elder.js structure into a modernized, maintainable Astro site.

### 3. Building the writing experience

Initially, I was going to write in pure Markdown in a code editor or other text editor, but I decided I wanted to try and create something a bit more customized. One of the benefits of the AI era is the explosion of "personal software", programs that can be written quickly for a single person at low cost. This is especially true in solved problem spaces, where there's a large corpus of prior work to draw from. There are a million text editors out there, so building a new one is not exactly inventing something novel.

![Screenshot of the custom apop.tech Writing Studio editor showing formatting controls, rich text and Markdown toggles, and draft/publish buttons](/uploads/writing-studio-editor.png)

I had Gemini 4 Neon help build me an editor that would match the look and feel of my website, so it is almost a WYSIWYG (what you see is what you get) experience writing. I have buttons for the basic formatting options I personally use in a post (headers, bold/italic, lists, blockquotes, code blocks, links, and images), along with basic undo/redo functionality and the ability to choose between saving a post as a draft and marking it for publishing at next build. What I write is converted to pure Markdown, kept in source control with the rest of the project repository. Once I'm satisfied with a post, I mark it as published, and commit the main branch to [GitHub](https://github.com/). From there, Netlify runs a new build of the site with the content added.

## Writing at the Speed of My Ideas

That's about it, really. I'm now primed to be able to get my ideas out of my brain and onto the web about as quickly as I can with this new workflow, and I'm eager to continue doing so! Feel free to engage over on X with any questions or feedback about the new setup. And if you'd like to see the source code of the new design, it's available on [GitHub](https://github.com/apop880/apop-tech).
