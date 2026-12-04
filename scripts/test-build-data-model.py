#!/usr/bin/env python3
"""Tests scripts/build-data-model.py, which draws the data model diagrams in
docs/architecture from the database and fails a branch when they are out of
date (docs/specs/docs-and-pdfs.md, DOC-9).

Uses a small made-up model in place of a real database (the "Tests" workflow
runs the real thing with --check), draws it into a temporary folder, then
breaks it one way at a time and checks each break is caught: a table in no
area, an area naming a table that is gone, a table with no line on what it
holds, an id column with no enforced link that isn't declared, a declared one
that is now enforced, a diagram that is out of date or left behind, and a
system design page that misses a workflow, an edge function, or the count of
storage buckets and timed jobs. Run by the "Tests" workflow."""

import copy
import importlib.util
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('build_data_model', HERE / 'build-data-model.py')
build = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build)

failures = []


def check(ok, message):
    print(('PASS ' if ok else 'FAIL ') + message)
    if not ok:
        failures.append(message)


def column(name, kind='uuid', required=True):
    return {'name': name, 'type': kind, 'required': required}


def link(table, col, to, on_delete='c', required=True, one=False):
    return {
        'table': table, 'columns': [col], 'to_schema': 'public', 'to': to,
        'on_delete': on_delete, 'required': required, 'one': one,
    }


MODEL = {
    'tables': [
        {'name': 'injuries', 'read_rule': True, 'write_rule': False, 'key': ['id'], 'columns': [
            column('id'), column('athlete_id'), column('cleared_by', required=False), column('notes', 'text'),
        ]},
        {'name': 'profiles', 'read_rule': True, 'write_rule': False, 'key': ['id'], 'columns': [
            column('id'), column('full_name', 'text'),
        ]},
        {'name': 'team_members', 'read_rule': True, 'write_rule': True, 'key': ['team_id', 'profile_id'],
         'columns': [column('team_id'), column('profile_id')]},
        {'name': 'teams', 'read_rule': False, 'write_rule': False, 'key': ['id'], 'columns': [
            column('id'), column('created_at', 'timestamp with time zone'),
        ]},
    ],
    'links': [
        link('injuries', 'cleared_by', 'profiles', on_delete='n', required=False),
        {'table': 'profiles', 'columns': ['id'], 'to_schema': 'auth', 'to': 'users',
         'on_delete': 'c', 'required': True, 'one': True},
        link('team_members', 'profile_id', 'profiles'),
        link('team_members', 'team_id', 'teams'),
    ],
    'buckets': [{'id': 'injury-documents', 'public': False}],
}
MAPPING = {
    'areas': [
        {'key': 'members', 'title': 'Members', 'group': 'People', 'spec': 'roles-and-access.md',
         'about': 'People.', 'tables': {'profiles': 'One row per person.'}},
        {'key': 'teams', 'title': 'Teams', 'group': 'The season', 'spec': 'squads-teams-seasons.md',
         'about': 'Teams.', 'tables': {'teams': 'A team.', 'team_members': 'Who is in it.'}},
        {'key': 'injuries', 'title': 'Injuries', 'group': 'The athlete', 'spec': 'injuries-and-medical.md',
         'about': 'Injuries.', 'tables': {'injuries': 'An injury.'}},
    ],
    'unenforced_links': {'injuries.athlete_id': 'profiles'},
}
REPO = {
    'jobs': [{'name': 'send-pushes', 'schedule': '* * * * *', 'migration': '1_pushes.sql'}],
    'workflows': [
        {'file': 'tests.yml', 'name': 'Tests', 'starts': ['push'], 'crons': [], 'deploys': [], 'open': []},
        {'file': 'feed.yml', 'name': 'Deploy feed function', 'starts': ['workflow_dispatch'], 'crons': [],
         'deploys': ['calendar-feed'], 'open': ['calendar-feed']},
    ],
    'functions': ['calendar-feed'],
}
SYSTEM = """# System design
<!-- drawn-from: 1 storage buckets, 1 scheduled jobs -->
Tests runs on every push. Deploy feed function deploys `calendar-feed`.
"""


def has(problems, text):
    return any(text in problem for problem in problems)


# The map and the database agree.
check(build.map_problems(MODEL, MAPPING) == [], 'a map that places every table passes')
check(build.loose_columns(MODEL) == ['injuries.athlete_id'], 'an id with no enforced link is found, and `id` itself is not')

bad = copy.deepcopy(MODEL)
bad['tables'].append({'name': 'new_table', 'read_rule': False, 'write_rule': False, 'key': ['id'],
                      'columns': [column('id')]})
check(has(build.map_problems(bad, MAPPING), 'the table new_table is in no area'), 'a new table in no area is caught')

bad = copy.deepcopy(MAPPING)
bad['areas'][1]['tables']['old_table'] = 'Gone.'
check(has(build.map_problems(MODEL, bad), 'old_table is in area teams but no migration makes'),
      'an area naming a table that is gone is caught')

bad = copy.deepcopy(MAPPING)
bad['areas'][1]['tables']['teams'] = ' '
check(has(build.map_problems(MODEL, bad), 'teams has no line saying what it holds'),
      'a table with no line on what it holds is caught')

bad = copy.deepcopy(MAPPING)
bad['areas'][2]['tables']['teams'] = 'Twice.'
check(has(build.map_problems(MODEL, bad), 'teams is in two areas'), 'a table in two areas is caught')

bad = copy.deepcopy(MAPPING)
del bad['areas'][0]['group']
check(has(build.map_problems(MODEL, bad), 'has no group'), 'an area with no group is caught')

bad = copy.deepcopy(MAPPING)
bad['unenforced_links'] = {}
check(has(build.map_problems(MODEL, bad), 'injuries.athlete_id is an id the database does not enforce'),
      'an undeclared id with no enforced link is caught')

bad = copy.deepcopy(MAPPING)
bad['unenforced_links']['injuries.cleared_by'] = 'profiles'
check(has(build.map_problems(MODEL, bad), 'injuries.cleared_by, which is now an enforced link or is gone'),
      'a declared id that is now an enforced link is caught')

bad = copy.deepcopy(MAPPING)
bad['unenforced_links']['injuries.athlete_id'] = 'people'
check(has(build.map_problems(MODEL, bad), 'at people, which is not a table'),
      'a declared id pointing at a table that does not exist is caught')

# What is drawn.
files = build.render(MODEL, MAPPING, REPO)
check(sorted(files) == [
    'docs/architecture/data-model/README.md', 'docs/architecture/data-model/injuries.md',
    'docs/architecture/data-model/members.md', 'docs/architecture/data-model/teams.md',
    'docs/architecture/inventory.md',
], 'one page per area, the overview and What runs where are drawn')
check(files == build.render(copy.deepcopy(MODEL), copy.deepcopy(MAPPING), copy.deepcopy(REPO)),
      'drawing twice gives the same files')
teams = files['docs/architecture/data-model/teams.md']
check('teams ||--o{ team_members : "team_id"' in teams, 'an enforced link is drawn as a solid line')
check('profiles' not in teams.split('```')[1], 'links to a person are not drawn outside the members area')
check('| `team_members` | `profile_id` |  |  |' in teams, 'a row removed with the person is listed as removed')
check('| `team_members` | Who is in it. | Read and write rules, and functions |' in teams,
      'a table the app may change directly says so')
check('| `teams` | A team. | Functions only |' in teams, 'a table with no read rule is functions only')
check('| `created_at` | timestamptz | yes |  |' in teams, 'every column is listed with a short type')
injuries = files['docs/architecture/data-model/injuries.md']
check('uuid athlete_id "id kept, not enforced"' in injuries, 'an id with no enforced link is marked in the diagram')
check('| `injuries` |  | `cleared_by` | `athlete_id` |' in injuries,
      'a link that is emptied and an id that is kept are listed apart')
members = files['docs/architecture/data-model/members.md']
check('users' not in members.split('```')[1], 'a link to the sign-in table outside public is not drawn')
overview = files['docs/architecture/data-model/README.md']
check('subgraph g0["People"]' in overview and 'members["Members<br/>1 table"]' in overview,
      'the overview draws each area in its group with its table count')
check('| The season | [Teams](teams.md) | 2 | 1 | 1 |' in overview,
      'the overview counts each area\'s links to people and to squads and teams')
inventory = files['docs/architecture/inventory.md']
check('| `calendar-feed` | Deploy feed function | Anyone with its address: it checks a key itself |' in inventory,
      'an edge function deployed without a sign-in check says so')
check('| `send-pushes` | `* * * * *` | `1_pushes.sql` |' in inventory, 'timed jobs are listed')

changed = copy.deepcopy(MODEL)
changed['tables'][3]['columns'].append(column('pilot', 'boolean'))
check(build.render(changed, MAPPING, REPO)['docs/architecture/data-model/teams.md'] != teams,
      'a new column changes its area\'s page')

# Out of date on disk.
with tempfile.TemporaryDirectory() as folder:
    root = Path(folder)
    check(has(build.out_of_date(root, files), 'teams.md is missing'), 'a page that was never drawn is caught')
    for path, text in files.items():
        (root / path).parent.mkdir(parents=True, exist_ok=True)
        (root / path).write_text(text)
    check(build.out_of_date(root, files) == [], 'pages that match pass')
    stale = build.render(changed, MAPPING, REPO)
    check(build.out_of_date(root, stale) == ['docs/architecture/data-model/teams.md is out of date'],
          'a table that changed without its page is caught, and only that page')
    (root / 'docs/architecture/data-model/old-area.md').write_text('old')
    check(has(build.out_of_date(root, files), 'old-area.md belongs to no area any more'),
          'a page left behind by a removed area is caught')

    # Reading the repository.
    (root / '.github/workflows').mkdir(parents=True)
    (root / '.github/workflows/feed.yml').write_text(
        "name: Deploy feed function\non:\n  workflow_dispatch:\n  schedule:\n    - cron: '5 4 * * *'\njobs:\n"
        "  deploy:\n    steps:\n      - run: >\n          supabase functions deploy calendar-feed\n"
        "          --project-ref x --no-verify-jwt\n      - run: supabase functions deploy game-stats --use-api\n"
    )
    (root / 'supabase/functions/calendar-feed').mkdir(parents=True)
    (root / 'supabase/functions/calendar-feed/index.ts').write_text('')
    (root / 'supabase/functions/_shared').mkdir()
    (root / 'supabase/migrations').mkdir()
    (root / 'supabase/migrations/1_a.sql').write_text("perform cron.schedule('send-pushes', '*/5 * * * *', 'x');")
    (root / 'supabase/migrations/2_b.sql').write_text("perform cron.schedule(\n  'send-pushes', '* * * * *',\n 'x');")
    read = build.read_repository(root)
    check(read['workflows'] == [{
        'file': 'feed.yml', 'name': 'Deploy feed function', 'starts': ['workflow_dispatch', 'schedule'],
        'crons': ['5 4 * * *'], 'deploys': ['calendar-feed', 'game-stats'], 'open': ['calendar-feed'],
    }], 'a workflow\'s name, how it starts, and which functions it deploys without a sign-in check are read')
    check(read['functions'] == ['calendar-feed'], 'only folders with an index.ts are edge functions')
    check(read['jobs'] == [{'name': 'send-pushes', 'schedule': '* * * * *', 'migration': '2_b.sql'}],
          'a timed job takes its latest schedule')

# The hand-drawn system page.
check(build.system_problems(SYSTEM, MODEL, REPO) == [], 'a system page naming everything passes')
check(has(build.system_problems(None, MODEL, REPO), 'system.md is missing'), 'a missing system page is caught')
check(has(build.system_problems(SYSTEM.replace('Deploy feed function', 'A workflow'), MODEL, REPO),
          'doesn\'t name the workflow "Deploy feed function"'), 'a workflow missing from the system page is caught')
check(has(build.system_problems(SYSTEM.replace('calendar-feed', 'a function'), MODEL, REPO),
          'doesn\'t name the edge function calendar-feed'), 'an edge function missing from the system page is caught')
more = copy.deepcopy(MODEL)
more['buckets'].append({'id': 'new-bucket', 'public': True})
check(has(build.system_problems(SYSTEM, more, REPO), 'there are now 2 and 1'),
      'a new storage bucket is caught until the system page is looked at')
jobs = copy.deepcopy(REPO)
jobs['jobs'].append({'name': 'another', 'schedule': '0 * * * *', 'migration': '2.sql'})
check(has(build.system_problems(SYSTEM, MODEL, jobs), 'there are now 1 and 2'),
      'a new timed job is caught until the system page is looked at')
check(has(build.system_problems(SYSTEM.replace('<!-- drawn-from', '<!-- from'), MODEL, REPO), 'has no "<!-- drawn-from'),
      'a system page without its drawn-from line is caught')

print()
if failures:
    print(f'{len(failures)} failed')
    sys.exit(1)
print('All passed')
