# Interactive career views

The explorer offers a Job globe and Career terrain. The Skill simulator offers
a Skill galaxy, and Applications offers an Application board. Open each view
with its 3D button. Drag to rotate, use the camera buttons to rotate or zoom, or
select an item with the keyboard. The inspector provides the same actions
without requiring a canvas interaction.

| View | Data and action |
| --- | --- |
| Job globe | Recently observed postings with explicit support for each of the nine profile countries. Select a country to filter the explorer. Counts can overlap across countries. |
| Career terrain | The eight largest fields in the current search, sized by recent posting count. Select a field to filter the explorer. |
| Skill galaxy | Up to 14 frequent detected skills for the profile country and current simulator filters. Edges represent observed co-occurrence, with up to 24 edges shown. Add or remove a hypothetical skill from the existing scenario. |
| Application board | Local saved applications by status, including due follow-up counts. Select a status to filter Applications. |

Counts are based on the existing grouped index and freshness rules. Location
support does not establish work authorization. Skill cues may be incomplete.
The globe uses a schematic land outline and country markers for orientation.
The board uses browser-local data and never sends application details.

## Rendering and verification

The renderer uses Canvas 2D with 3D coordinates and perspective projection.
The component and stylesheet load on demand. Drawing is triggered by changes
and resizing, with animation-frame scheduling and a capped pixel ratio.
There are no new runtime dependencies, external map services or continuous
animation loops. The data selector remains available if canvas is unsupported.

Run `npm test`, `npm run build`, start `npm run preview`, then run
`node scripts/career-visualizations-check.mjs`. The browser check covers all
four views, their actions, mobile layout, accessibility rules and network
privacy. Its fixtures are synthetic.
