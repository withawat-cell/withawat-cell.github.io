"""Regenerate the partner and patron logo rows on index.html from content-raw/home-logos.md.

The file has two tables, under "## association" and "## patrons":

    | Name | Link | Logo |                         (association)
    | Name | Link | Logo | Group |                 (patrons)
    | Australian Research Council | https://www.arc.gov.au/ | arc.svg | Funding |

Name is used for the hover title and the alt text; Logo is a file in assets/img/logos/.
Patron logos are shown in one row per Group (pubdata.PATRON_GROUPS gives the groups and their
order), each under its own small heading. Only the parts between the LOGOS markers in
index.html are replaced.
"""
import html
import os
import re

from pubdata import PATRON_GROUPS, ROOT, read_logo_groups

PAGE = os.path.join(ROOT, "index.html")


def logo_html(row, indent):
    name = html.escape(row["name"], quote=True)
    return (
        f'{indent}<a href="{html.escape(row["link"], quote=True)}" title="{name}">'
        f'<img src="/assets/img/logos/{html.escape(row["logo"], quote=True)}" alt="{name}" loading="lazy"></a>'
    )


def association_html(rows):
    return "\n".join(logo_html(r, " " * 8) for r in rows)


def patrons_html(rows):
    """One heading and one logo row for each group that has logos, in the order of PATRON_GROUPS."""
    blocks = []
    for group in PATRON_GROUPS:
        members = [r for r in rows if r["group"] == group]
        if not members:
            continue
        logos = "\n".join(logo_html(r, " " * 10) for r in members)
        blocks.append(
            '      <div class="logo-group">\n'
            f"        <h3>{html.escape(group)}</h3>\n"
            '        <div class="logo-row">\n'
            f"{logos}\n"
            "        </div>\n"
            "      </div>"
        )
    return "\n".join(blocks)


with open(PAGE, encoding="utf-8") as f:
    text = f.read()
groups = read_logo_groups()
for name, rows in groups.items():
    indent, body = ("        ", association_html(rows)) if name == "association" else ("      ", patrons_html(rows))
    pattern = re.compile(rf" *<!-- LOGOS:{name}:START -->.*?<!-- LOGOS:{name}:END -->", re.S)
    new = f"{indent}<!-- LOGOS:{name}:START -->\n" + body + f"\n{indent}<!-- LOGOS:{name}:END -->"
    text, n = pattern.subn(lambda m: new, text, count=1)
    if n != 1:
        raise SystemExit(f"index.html: <!-- LOGOS:{name}:START --> ... <!-- LOGOS:{name}:END --> markers not found")
with open(PAGE, "w", encoding="utf-8", newline="\n") as f:
    f.write(text)
print(f"Wrote index.html logos - {len(groups['association'])} associations, {len(groups['patrons'])} patrons")
