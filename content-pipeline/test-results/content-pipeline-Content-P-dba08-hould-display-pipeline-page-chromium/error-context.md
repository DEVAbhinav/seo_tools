# Page snapshot

```yaml
- dialog "Unhandled Runtime Error" [ref=e3]:
  - generic [ref=e4]:
    - generic [ref=e5]:
      - generic [ref=e6]:
        - navigation [ref=e7]:
          - button "previous" [disabled] [ref=e8]:
            - img "previous" [ref=e9]
          - button "next" [disabled] [ref=e11]:
            - img "next" [ref=e12]
          - generic [ref=e14]: 1 of 1 error
          - generic [ref=e15]:
            - text: Next.js (14.2.33) is outdated
            - link "(learn more)" [ref=e17] [cursor=pointer]:
              - /url: https://nextjs.org/docs/messages/version-staleness
        - button "Close" [ref=e18] [cursor=pointer]:
          - img [ref=e20]
      - heading "Unhandled Runtime Error" [level=1] [ref=e23]
      - paragraph [ref=e24]: "TypeError: blogs.filter is not a function"
    - generic [ref=e25]:
      - heading "Source" [level=2] [ref=e26]
      - generic [ref=e27]:
        - link "app/content/page.tsx (216:32) @ filter" [ref=e29] [cursor=pointer]:
          - generic [ref=e30]: app/content/page.tsx (216:32) @ filter
          - img [ref=e31]
        - generic [ref=e35]: "214 | }); 215 | > 216 | const filteredBlogs = blogs?.filter(blog => { | ^ 217 | const matchesFilter = filter === 'all' || blog.status === filter; 218 | const matchesSearch = !search || 219 | blog.title?.toLowerCase().includes(search.toLowerCase()) ||"
      - heading "Call Stack" [level=2] [ref=e36]
      - button "Show collapsed frames" [ref=e37] [cursor=pointer]
```