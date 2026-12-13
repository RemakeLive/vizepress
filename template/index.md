<% if (defaultTheme) { %>---
layout: home
hero:
  name: <%= title %>
  text: <%= description %>
  tagline: Explore the examples, then edit a page to make this site your own.
  actions:
    - theme: brand
      text: Markdown examples
      link: /markdown-examples
    - theme: alt
      text: Runtime API
      link: /api-examples
features:
  - title: Write a guide
    details: Combine headings, code samples and callouts in a Markdown file.
  - title: Add a live example
    details: Embed a Vue component and give readers a chance to try it.
  - title: Find a page
    details: Search the site locally with Ctrl K or Command K.
---
<% } else { %>---
home: true
---
<% } %>
