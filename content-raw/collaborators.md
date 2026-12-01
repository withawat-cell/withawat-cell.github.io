# People: Collaborators

<!--
The Collaborators page maps the institutions of the co-authors on our journal articles.
Most of it is automatic: scripts/fetch_collaborators.py looks up each paper's author
affiliations (saved in collaborators-cache.json), and the build turns them into the map,
the lists and the numbers. This file holds the few things that are decided by hand.
After editing, run: python scripts/build_all.py

## Lab            where the lab is (the gold marker) and which universities count as "us"
                  (their co-authors are not collaborators). Own universities: separate with ;
## Fold into parent
                  Only top-level institutions are listed, not centres or laboratories.
                  From = the name as it appears in the affiliations. Into = the organisation it
                  belongs to (leave blank to drop it). Place of = an institution whose position
                  should be used instead (leave blank to keep From's own position).
## Position        an institution whose recorded position is not where our co-authors work
   overrides       (e.g. a university with several campuses). One row: Institution, City, Latitude, Longitude.
## Add by hand    a collaborator the lookup cannot know about (a paper without a DOI, a very new
                  paper). One row per institution:
                    Institution   name as it should be shown
                    City          for a city already on the map, this is enough
                    Country       two-letter code (JP, DE, NZ ...); it needs a flag in assets/img/flags
                    Papers        how many joint papers (default 1)
                    Latitude / Longitude   only for a city that is not on the map yet
                    Note          optional text shown in the pop-up
## Zoom labels   which cities get a name written next to their dot in each zoom panel. The name goes on
                  the right unless you add (left), (above) or (below): e.g. Duisburg (left)
-->

## Lab

| Place | Latitude | Longitude | Own universities |
|---|---|---|---|
| Adelaide | -34.92866 | 138.59863 | The University of Adelaide; Adelaide University |

## Fold into parent

| From | Into | Place of |
|---|---|---|
| ARC Centre of Excellence for Transformative Meta-Optical Systems |  |  |
| Centre National de la Recherche Scientifique |  |  |
| National Electronics and Computer Technology Center | National Science and Technology Development Agency |  |
| Laboratory for Future Interdisciplinary Research of Science and Technology | Tokyo Institute of Technology | Tokyo Institute of Technology |
| Institut d'Electronique, de Microélectronique et de Nanotechnologie | Université de Lille | Université de Lille |
| Laboratoire de Physique des Lasers, Atomes et Molécules | Université de Lille | Université de Lille |
| Charles de Gaulle Université de Lille III | Université de Lille | Université de Lille |
| Department of Defence | Defence Science and Technology Group | Defence Science and Technology Group |
| Virginia Diodes (United States) | Virginia Diodes |  |

## Position overrides

| Institution | City | Latitude | Longitude |
|---|---|---|---|
| University of Duisburg-Essen | Duisburg | 51.4286 | 6.7778 |

## Add by hand

| Institution | City | Country | Papers | Latitude | Longitude | Note |
|---|---|---|---|---|---|---|
| University of Otago | Dunedin | NZ | 1 | -45.8788 | 170.5028 | Tam et al., APL Photonics (no DOI yet) |

## Zoom labels

| Panel | Cities |
|---|---|
| Australia | Melbourne, Sydney, Canberra, Brisbane |
| Europe | Madrid, Lille (left), Delft (left), Lausanne, Duisburg (below), Marburg, Braunschweig (above), Potsdam |
| Japan | Osaka, Tokyo, Kumamoto |
