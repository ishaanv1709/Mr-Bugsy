# Website measurements

The website and the local MCP are separate. These counters run on the public site only. They do not measure local reviews, successful installations or active MCP users.

## Reading the numbers

- In Umami Cloud, open the website overview and Events. Page views and the eight events below go directly to Umami's Cloud endpoint, with no external JavaScript. Filter event data by `source` or `page`. The verification tag identifies scripted checks. Vercel and Umami can count the same visit. Never sum the two dashboards.

- Vercel Web Analytics counts visits to the homepage, docs, demo and About page. It filters automated browsers. Use the campaign link in the launch kit to distinguish Product Hunt referrals.
- The two versioned download paths redirect to the matching GitHub release assets. The [release API](https://api.github.com/repos/ishaanv1709/Mr-Bugsy/releases/latest) reports the cumulative `download_count` for each asset. A cache hit can skip a download. Retries, CI and release checks can add downloads. Save pre-launch counts as a baseline.
- Filter Vercel runtime logs for `bugsy_activity` to see recent actions. Each line contains an action, a page and a coarse source. Hobby keeps logs for about one hour. These are anonymous action counts, so repeats can count more than once. Exclude the `verification` source when measuring launch traffic.

| Event | What happened |
| --- | --- |
| `install_copy` | The browser confirmed it copied the setup command. |
| `prompt_copy` | The browser confirmed it copied a prompt. |
| `demo_start` | The visitor started simulated checkout. |
| `demo_complete` | The repaired enrollment finished and lesson one was unlocked. |
| `demo_lesson` | The visitor opened lesson one. |
| `report_download` | The demo initiated a local report download. |
| `package_click` | The visitor clicked a package link. |
| `github_click` | The visitor clicked the repository link. |

The site respects Global Privacy Control and Do Not Track. A source label is kept in session storage for navigation within one tab. Never send customer records, prompts, clipboard values, search text, form fields or private URLs as event data.

## Verifying a release

1. Check the two GitHub asset names and SHA-256 digests against `public-demo/release.json`. Publish the assets before adding their versioned redirects to `public-demo/vercel.json`. Keep previous version links valid.
2. Run `node scripts/field-site.mjs`, `node scripts/field-check.mjs` and `node scripts/check-launch-tracking.mjs`. The last command intercepts network activity locally, including a simulated Umami collector.
3. After deployment run `node scripts/check-launch-tracking.mjs --live`. This generates test activity. Check the responses, the action labels in runtime logs and a separate ordinary browser visit in Vercel Analytics.
4. Follow both public archive links and verify the digests again. Test the published setup command in an isolated user profile before promoting the release to users.
