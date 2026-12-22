# Platform coverage and source protection

Research checked on 22 December 2026. Access and terms can change. The index
contains selected remote postings and cannot guarantee coverage of every site.

## Routes to coverage

| Platform | Route and limitations |
| --- | --- |
| LinkedIn | The [Job Posting API](https://learn.microsoft.com/en-us/linkedin/talent/job-postings/api/overview) is for authorized posting integrations. Partner access and an agreement are required. No general search feed was established. |
| Indeed | [Partner APIs](https://docs.indeed.com/job-update-api/job-update-api-guide) support approved employer integrations. The [developer agreement](https://docs.indeed.com/legal-terms/developer-agreement) limits copying and circumvention. Request approved access for the intended use. |
| Glassdoor | The [API terms](https://www.glassdoor.com/crs/api/glassdoor-public-api-terms.pdf) govern access and attribution. No open, unrestricted search access was verified. |
| Google Jobs | [Indexing API](https://developers.google.com/search/apis/indexing-api/v3/quickstart) notifies Google about owned pages. It does not export Google Jobs results. |
| Naukri | No official public search API was verified. Ask Naukri about an approved integration. Third-party scraping services need separate rights and may cost money. |
| Adzuna | [API terms](https://developer.adzuna.com/docs/terms_of_service) allow certain free, attributed public displays. Full descriptions, commercial analysis and some other uses require a licence. Review the intended analytics and retention before adding it. |
| USAJOBS | [Search API](https://developer.usajobs.gov/api-reference/get-api-search) offers public federal announcements. The optional connector requests remote, public-path roles. [A key and registered email are required](https://developer.usajobs.gov/guides/authentication). [Public data terms](https://developer.usajobs.gov/guides/terms-of-service) permit reuse with accuracy and non-affiliation conditions. Eligibility can still be restricted. |
| Greenhouse | [Job Board API](https://docs.greenhouse.io/job-board) can list a known organization's published jobs. Check each employer's permission before enabling its board. |
| Lever | [Postings API](https://github.com/lever/postings-api) lists jobs for a known organization. Check permission and preserve the original application link. |
| Ashby | [Public posting API](https://developers.ashbyhq.com/docs/public-job-posting-api) serves a named organization's published postings. Verify listing visibility and employer permission. |
| SmartRecruiters | [Posting documentation](https://developers.smartrecruiters.com/docs/get-job-postings) describes company-site integrations. Confirm the relevant access and redistribution rights. |
| EURES | The [European portal](https://eures.europa.eu/index_en) aggregates vacancies. No unrestricted public bulk feed was verified here. Seek an approved data-sharing route. |

The practical expansion route is a registry of employer career boards whose
reuse rights have been checked, plus approved aggregators and government feeds.
The current company-board registry remains disabled until permission is
recorded. A public endpoint alone does not grant blanket redistribution rights.
Never bypass logins, CAPTCHAs or provider quotas.

## Optional USAJOBS setup

Request credentials through the [developer portal](https://developer.usajobs.gov/apirequest/).
After accepting the terms, add GitHub Actions secrets `USAJOBS_API_KEY` and
`USAJOBS_EMAIL` for the registered email. The scheduled sync enables the source
only when both are present. The key stays in the Actions environment. The
connector has fixture tests and requires a live key for an end-to-end check.
No key is included in the repository.

## Request and application safeguards

The scheduled sync uses source request budgets, serial host pacing of at least
1.2 seconds, and a per-host request cap. It follows up to four HTTPS redirects
through the same pacing guard. Authenticated requests reject redirects. HTTP
429 and 503 responses with Retry-After stop requests to that host for the
specified interval. Failed sources have increasing cooldowns, persisted in
the index. The existing 20-hour workflow cooldown also applies.

The app keeps eligible previous observations during failures. An omitted
posting remains unconfirmed. Application kits warn about matching saved
listings and previously applied roles. Changing a duplicate to Applied asks
for confirmation. Applications are submitted by the user on the source site.

Source-specific requirements still apply. For example, [Himalayas](https://himalayas.app/docs/remote-jobs-api)
requires visible credit and its application link, and restricts onward
distribution to other job boards. [Remotive](https://github.com/remotive-com/remote-jobs-api)
requests attribution and limits frequent access. Review
[the feed register](FEED-SOURCES.md) before commercial use or adding sources.
